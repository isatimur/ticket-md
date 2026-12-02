// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/ticket-md/scripts/ticket-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'ticket-md.mjs');
const ENGINE = path.join(root, 'skills', 'ticket-md', 'scripts', 'ticket-md.mjs');
const example = path.join(root, 'examples', 'night-tram-quartet.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-md-cli-'));
const env = { ...process.env, TICKET_MD_SECRET: '' };
const run = (args, bin = CLI, extra = {}) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp, env: { ...env, ...extra } });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const event = {
  name: 'Quiz night',
  date: '2027-02-05',
  time: '19:30',
  timezone: 'Europe/Dublin',
  venue: 'The Back Room',
  types: [{ id: 'team', name: 'Team seat' }],
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /does not stop copies/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(10 tickets\)/);
  const bad = run(['validate', write('bad.json', { ...event, name: '', theme: 'neon', extra: 1, count: 2 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(run(['validate', write('broken.json', '{ "name": ')]).stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  assert.match(run(['validate', write('nobody.json', event)]).stderr, /no attendees/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify({ ...event, count: 1 }))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate: attendee CSV problems name the row', () => {
  write('people.csv', 'name,type\nAnn,team\n,team\nBo,gold\n');
  const r = run(['validate', write('csv.json', event), '--attendees', path.join(tmp, 'people.csv')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /people\.csv row 2: "name" is empty/);
  assert.match(r.stderr, /people\.csv row 3: type "gold"/);
});

test('render writes the whole folder; flags apply; the seed reprints the same codes', () => {
  const out = path.join(tmp, 'ntq');
  const r = run(['render', example, '--theme', 'cinema', '--paper', 'letter', '--per-page', '5', '--secret', 'k1', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10 tickets on 2 US Letter sheets \(theme cinema, 5 per page\)/);
  for (const f of ['sheets.html', 'checkin-list.html', 'door.html', 'tickets.csv']) assert.ok(fs.existsSync(path.join(out, f)), f);
  const singles = fs.readdirSync(path.join(out, 'tickets'));
  assert.equal(singles.length, 10);
  assert.ok(singles.includes('005-elif-sahin.html'));
  assert.match(fs.readFileSync(path.join(out, 'sheets.html'), 'utf8'), /theme-cinema/);
  const csv1 = fs.readFileSync(path.join(out, 'tickets.csv'), 'utf8');
  assert.equal(run(['render', example, '--secret', 'k1', '--out', out, '--no-singles']).status, 0);
  assert.equal(fs.readFileSync(path.join(out, 'tickets.csv'), 'utf8'), csv1, 'same seed and secret, same codes');
  const code = csv1.split('\n')[1].split(',')[1];
  assert.equal(run(['verify', code, '--secret', 'k1']).status, 0);
  assert.equal(run(['verify', code], CLI, { TICKET_MD_SECRET: 'k1' }).status, 0);
  const wrong = run(['verify', code, '--secret', 'k2']);
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /check code does not match/);
});

test('render with --count and no seed makes a seed and says so', () => {
  const input = write('quiz.json', event);
  const r = run(['render', input, '--count', '3']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /made a new seed "[0-9a-z]{16}"/);
  assert.match(r.stderr, /no secret/);
  assert.equal(fs.readdirSync(path.join(tmp, 'quiz-tickets', 'tickets')).length, 3);
});

test('a secret in the event file is refused', () => {
  const r = run(['render', write('leak.json', { ...event, count: 1, secret: 'oops' })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /TICKET_MD_SECRET/);
});

test('preview renders three themes by default, or the chosen ones', () => {
  const out = path.join(tmp, 'prev.html');
  assert.equal(run(['preview', example, '--out', out]).status, 0);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
  const r = run(['preview', example, '--themes', 'festival,conference', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--per-page', '7']).status, 2);
  assert.equal(run(['render', example, '--count', 'lots']).status, 2);
  assert.equal(run(['verify', 'ABCD-EFGH-JKMN']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
