// Turn an event document and its people into numbered tickets with codes.

import fs from 'node:fs';
import path from 'node:path';
import { csvToRecipients } from './csv.mjs';
import { findType, validateAttendees } from './validate.mjs';
import { ticketId, checkCode, formatCode, normalise, newSeed } from './ids.mjs';
import { padNumber } from './format.mjs';

const DEFAULT_COLOUR = '#d7263d';

/**
 * Read the people for an event: --attendees CSV first, then "attendees" in the
 * file (a list, or a CSV path relative to the event file), then "count".
 * Returns { people, count, source, strict } where people is null in count mode.
 */
export function loadPeople(doc, { baseDir = '.', csvFile } = {}) {
  const fromCsv = (file) => {
    let text;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch (e) {
      throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
    }
    return { people: csvToRecipients(text), source: path.basename(file), strict: false };
  };
  if (csvFile) return fromCsv(csvFile);
  if (typeof doc.attendees === 'string') return fromCsv(path.resolve(baseDir, doc.attendees));
  if (Array.isArray(doc.attendees)) return { people: doc.attendees, source: 'attendees', strict: true };
  if (doc.count !== undefined) return { people: null, count: doc.count, source: 'count', strict: true };
  throw new Error('no attendees: add "attendees" (a list or a CSV path), add "count", or pass --attendees list.csv or --count 100');
}

/** Check the people against the ticket types. Returns { errors, warnings }. */
export function checkPeople(loaded, types) {
  if (!loaded.people) return { errors: [], warnings: [] };
  return validateAttendees(loaded.people, types, { source: loaded.source, strict: loaded.strict });
}

function typeOf(t) {
  return { id: t.id, name: t.name, price: t.price, colour: t.colour || DEFAULT_COLOUR };
}

/**
 * Number every ticket and give it a code.
 * seed: keeps the IDs the same across runs. secret: adds the check code.
 * Returns { tickets, seed, seeded } where seeded is false when we made the seed.
 */
export function buildTickets(doc, loaded, { seed, secret } = {}) {
  const types = doc.types.map(typeOf);
  const rows = [];
  if (loaded.people) {
    for (const p of loaded.people) {
      const t = p.type !== undefined && String(p.type).trim() !== '' ? findType(doc.types, p.type) : doc.types[0];
      rows.push({
        name: String(p.name).trim(),
        type: typeOf(t),
        section: p.section === undefined ? '' : String(p.section).trim(),
        row: p.row === undefined ? '' : String(p.row).trim(),
        seat: p.seat === undefined ? '' : String(p.seat).trim(),
      });
    }
  } else {
    const plan = Number.isInteger(loaded.count) ? { [types[0].id]: loaded.count } : loaded.count;
    for (const t of types) for (let i = 0; i < (plan[t.id] || 0); i++) rows.push({ name: '', type: t, section: '', row: '', seat: '' });
  }
  const useSeed = seed || doc.seed || newSeed();
  const prefix = (doc.prefix || '').toUpperCase();
  const seen = new Map();
  const tickets = rows.map((r, i) => {
    const n = i + 1;
    const id = ticketId(useSeed, n);
    const check = secret ? checkCode(secret, prefix, id) : '';
    const code = formatCode(prefix, id, check);
    const flat = normalise(code);
    if (seen.has(id)) throw new Error(`tickets ${seen.get(id)} and ${n} got the same ID; change the seed and render again`);
    seen.set(id, n);
    return { n, number: padNumber(n, rows.length), id, check, code, flat, ...r };
  });
  return { tickets, seed: useSeed, seeded: Boolean(seed || doc.seed), types };
}

/** CSV of every ticket, for a spreadsheet or another door app. */
export function ticketsCsv(tickets) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['number', 'code', 'name', 'type', 'section', 'row', 'seat'];
  const lines = tickets.map((t) => [t.number, t.code, t.name, t.type.name, t.section, t.row, t.seat].map(cell).join(','));
  return `${head.join(',')}\n${lines.join('\n')}\n`;
}
