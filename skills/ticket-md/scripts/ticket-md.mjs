#!/usr/bin/env node
// ticket-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { loadPeople, checkPeople, buildTickets, ticketsCsv } from './lib/build.mjs';
import { renderSheets, renderSingle, renderPreview } from './lib/render.mjs';
import { renderCheckinList, renderDoorPage } from './lib/checkin.mjs';
import { verifyCode } from './lib/ids.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER, PER_PAGE, DEFAULT_PER_PAGE } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `ticket-md ${VERSION}: numbered tickets with a QR code each, and a check-in list for the door

Usage:
  ticket-md validate <event.json> [--attendees people.csv | --count 100]
  ticket-md render   <event.json> [--attendees people.csv | --count 100] [--out folder]
                     [--theme <id>] [--paper a4|letter] [--per-page 3|4|5]
                     [--seed <text>] [--secret <text>] [--no-singles]
  ticket-md preview  <event.json> [--themes a,b,c] [--out previews.html]
  ticket-md verify   <code> --secret <text> [--prefix ABC]
  ticket-md pdf      <file.html | folder> [--out file.pdf]   (needs Playwright)
  ticket-md themes   [--json]
  ticket-md help | --version

render writes a folder (default: <event>-tickets/ next to the event file):
  sheets.html        printable sheets, ${PER_PAGE.join(' to ')} tickets per page, with cut marks
  tickets/*.html     one ticket per page, one file per ticket, ready for PDF
  checkin-list.html  the door list, sorted by name, with tick boxes
  door.html          offline check-in page: type, paste or scan codes
  tickets.csv        every code, for a spreadsheet or another door app

Codes: the seed fixes the ticket IDs, so the same seed reprints the same codes.
The secret adds a check code (HMAC-SHA256), so a door app with the secret can
tell an issued code from a made-up one. It does not stop copies: the door list
does, because each code checks in once. Pass the secret with --secret or the
TICKET_MD_SECRET environment variable; never put it in the event file.

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:  ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER}); per page: ${PER_PAGE.join(', ')} (default ${DEFAULT_PER_PAGE})
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'no-singles']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the event JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

function fail(file, errors) {
  return new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
}

/** Read, validate, and load the people. Throws with every error listed. */
function checked(file, args) {
  const doc = readDoc(file);
  if (args.count !== undefined) {
    const n = Number(args.count);
    if (!Number.isInteger(n) || n < 1) throw new UsageError('--count needs a whole number of 1 or more, such as --count 120');
    delete doc.attendees;
    doc.count = n;
  }
  if (typeof args.attendees === 'string') delete doc.count;
  const { errors, warnings } = validate(doc);
  if (errors.length) throw fail(file, errors);
  const loaded = loadPeople(doc, { baseDir: path.dirname(file), csvFile: typeof args.attendees === 'string' ? args.attendees : undefined });
  const people = checkPeople(loaded, doc.types);
  for (const w of [...warnings, ...people.warnings]) process.stderr.write(`warning: ${w}\n`);
  if (people.errors.length) throw fail(file, people.errors);
  return { doc, loaded };
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

const stem = (file) => path.basename(file).replace(/\.json$/i, '');

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function secretFrom(args) {
  if (args.secret === true) throw new UsageError('--secret needs a value, such as --secret "long random text"');
  return typeof args.secret === 'string' ? args.secret : process.env.TICKET_MD_SECRET || '';
}

/** A file name for one ticket: 001-ada-okafor.html. */
function singleName(t) {
  const slug = t.name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${t.number}${slug ? `-${slug}` : ''}.html`;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const { loaded } = checked(file, args);
      const n = loaded.people ? loaded.people.length : Number.isInteger(loaded.count) ? loaded.count : Object.values(loaded.count).reduce((a, b) => a + b, 0);
      process.stdout.write(`ok: ${file} is valid (${n} ticket${n === 1 ? '' : 's'})\n`);
      return;
    }
    case 'render': {
      const { doc, loaded } = checked(file, args);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const paper = option(args.paper, PAPER_IDS, 'paper') || doc.paper || DEFAULT_PAPER;
      const perPage = args['per-page'] === undefined ? doc.perPage || DEFAULT_PER_PAGE : Number(option(String(args['per-page']), PER_PAGE.map(String), 'per-page'));
      if (args.seed === true) throw new UsageError('--seed needs a value');
      const secret = secretFrom(args);
      const { tickets, seed, seeded } = buildTickets(doc, loaded, { seed: typeof args.seed === 'string' ? args.seed : undefined, secret });
      const out = typeof args.out === 'string' ? args.out : path.join(path.dirname(file), `${stem(file)}-tickets`);
      const opts = { theme, paper, perPage, webfonts };
      write(path.join(out, 'sheets.html'), renderSheets(doc, tickets, opts));
      if (!args['no-singles']) for (const t of tickets) write(path.join(out, 'tickets', singleName(t)), renderSingle(doc, t, opts));
      write(path.join(out, 'checkin-list.html'), renderCheckinList(doc, tickets, { paper }));
      write(path.join(out, 'door.html'), renderDoorPage(doc, tickets));
      write(path.join(out, 'tickets.csv'), ticketsCsv(tickets));
      const pages = Math.ceil(tickets.length / perPage);
      process.stdout.write(`wrote ${out}/: ${tickets.length} ticket${tickets.length === 1 ? '' : 's'} on ${pages} ${PAPERS[paper].label} sheet${pages === 1 ? '' : 's'} (theme ${theme}, ${perPage} per page)\n`);
      process.stdout.write(`  sheets.html${args['no-singles'] ? '' : ', tickets/*.html'}, checkin-list.html, door.html, tickets.csv\n`);
      if (!seeded) process.stderr.write(`note: made a new seed "${seed}". Add "seed": "${seed}" to ${path.basename(file)} to reprint the same codes later. Keep it private.\n`);
      if (!secret) process.stderr.write('note: no secret, so codes carry no check code. Pass --secret or set TICKET_MD_SECRET to add one.\n');
      return;
    }
    case 'preview': {
      const { doc, loaded } = checked(file, args);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : [...new Set([doc.theme || DEFAULT_THEME, ...THEME_IDS])].slice(0, 3);
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const { tickets } = buildTickets(doc, loaded, { secret: secretFrom(args), seed: doc.seed || 'preview' });
      const out = typeof args.out === 'string' ? args.out : path.join(path.dirname(file), `${stem(file)}-previews.html`);
      write(out, renderPreview(doc, tickets[0], { themes, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'verify': {
      if (!file) throw new UsageError('Missing the ticket code to check.');
      const secret = secretFrom(args);
      if (!secret) throw new UsageError('verify needs the secret the tickets were made with: --secret or TICKET_MD_SECRET.');
      const r = verifyCode(file, secret, typeof args.prefix === 'string' ? args.prefix : '');
      if (!r.ok) throw new Error(`not issued with this secret: ${r.reason}`);
      process.stdout.write(`ok: ${file} was issued with this secret (ID ${r.id}). The door list still decides if it was used.\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file or folder.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file or folder`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const files = fs.statSync(file).isDirectory()
        ? fs.readdirSync(file).filter((f) => /\.html?$/i.test(f) && f !== 'door.html').map((f) => path.join(file, f))
        : [file];
      if (files.length === 0) throw new Error(`no .html files in ${file}`);
      if (files.length > 1 && typeof args.out === 'string') throw new UsageError('--out works with one HTML file; for a folder, each PDF goes next to its HTML file.');
      for (const f of files) {
        const out = typeof args.out === 'string' ? args.out : f.replace(/\.html?$/i, '') + '.pdf';
        const { pages } = await htmlToPdf(f, out);
        process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      }
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(11)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
