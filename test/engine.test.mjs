// Engine tests: validation, codes, rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, validateAttendees, LIMITS, REQUIRED } from '../skills/ticket-md/scripts/lib/validate.mjs';
import { loadPeople, checkPeople, buildTickets } from '../skills/ticket-md/scripts/lib/build.mjs';
import { renderSheets, renderSingle, renderPreview, inkOn } from '../skills/ticket-md/scripts/lib/render.mjs';
import { renderCheckinList, renderDoorPage, sortForDoor } from '../skills/ticket-md/scripts/lib/checkin.mjs';
import { ticketId, checkCode, verifyCode, normalise, base32, ALPHABET } from '../skills/ticket-md/scripts/lib/ids.mjs';
import { formatTime, formatPrice, wallToInstant } from '../skills/ticket-md/scripts/lib/format.mjs';
import { langDir, esc, scriptJson } from '../skills/ticket-md/scripts/lib/text.mjs';
import { PAPER_IDS } from '../skills/ticket-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/ticket-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
const base = {
  name: 'Show',
  date: '2027-05-14',
  time: '20:00',
  timezone: 'Europe/London',
  venue: 'Hall',
  currency: 'GBP',
  types: [{ id: 'ga', name: 'GA', price: 10, colour: '#336699' }, { id: 'vip', name: 'VIP', price: 30 }],
  count: 3,
};
const make = (doc = base, opts = { seed: 'test-seed', secret: 'test-secret' }) => buildTickets(doc, loadPeople(doc, { baseDir: exDir }), opts);

test('at least five examples, all valid, with Japanese and Arabic among them', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) {
    const doc = load(f);
    assert.deepEqual(validate(doc).errors, [], f);
    const loaded = loadPeople(doc, { baseDir: exDir });
    assert.deepEqual(checkPeople(loaded, doc.types).errors, [], f);
  }
  const langs = examples.map((f) => load(f).lang || 'en');
  assert.ok(langs.includes('ja') && langs.includes('ar'));
  assert.deepEqual([...new Set(examples.map((f) => load(f).theme))].sort(), [...THEME_IDS].filter((t) => examples.some((f) => load(f).theme === t)).sort());
});

test('validate: required fields, unknown fields, formats, enums', () => {
  assert.deepEqual(validate(base).errors, []);
  const { name, ...noName } = base;
  assert.match(validate(noName).errors.join(), /"name" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, secret: 'x' }).errors.join(), /must not live in the event file/);
  assert.match(validate({ ...base, date: '2027-02-30' }).errors.join(), /YYYY-MM-DD/);
  assert.match(validate({ ...base, time: '8pm' }).errors.join(), /24-hour HH:MM/);
  assert.match(validate({ ...base, timezone: 'Mars/Olympus' }).errors.join(), /IANA/);
  assert.match(validate({ ...base, currency: 'pounds' }).errors.join(), /ISO 4217/);
  assert.match(validate({ ...base, currency: undefined }).errors.join(), /no "currency"/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ ...base, perPage: 6 }).errors.join(), /use 3, 4 or 5/);
  assert.match(validate({ ...base, prefix: 'TOO-LONG' }).errors.join(), /"prefix"/);
  assert.match(validate({ ...base, types: [] }).errors.join(), /"types" is required/);
  assert.match(validate({ ...base, types: [{ id: 'A B', name: 'x' }] }).errors.join(), /lowercase/);
  assert.match(validate({ ...base, types: [{ id: 'a', name: 'x' }, { id: 'a', name: 'y' }] }).errors.join(), /used twice/);
  assert.match(validate({ ...base, types: [{ id: 'a', name: 'x', colour: 'red' }] }).errors.join(), /hex colour/);
  assert.match(validate({ ...base, attendees: [{ name: 'A' }] }).errors.join(), /not both/);
  assert.match(validate({ ...base, count: { nope: 2 } }).errors.join(), /not a ticket type id/);
  assert.match(validate({ ...base, count: 0 }).errors.join(), /use 1 to/);
  assert.match(validate({ ...base, labels: { shout: 'x' } }).errors.join(), /unknown label/);
  assert.match(validate([]).errors.join(), /one JSON object/);
});

test('attendees: names, types by id or name, limits, CSV extras ignored', () => {
  const types = base.types;
  assert.deepEqual(validateAttendees([{ name: 'A', type: 'vip' }, { name: 'B', type: 'VIP' }], types).errors, []);
  assert.match(validateAttendees([{ name: '' }], types).errors.join(), /"name" is empty/);
  assert.match(validateAttendees([{ name: 'A', type: 'gold' }], types).errors.join(), /type "gold"/);
  assert.match(validateAttendees([{ name: 'A', row: '123456789' }], types).errors.join(), /limit is 8/);
  assert.match(validateAttendees([{ name: 'A', email: 'a@example.com' }], types).errors.join(), /unknown field "email"/);
  assert.deepEqual(validateAttendees([{ name: 'A', type: 'ga', email: 'a@example.com' }], types, { strict: false }).errors, []);
  assert.equal(validateAttendees([{ name: 'A' }], types).warnings.length, 1);
  assert.match(validateAttendees([], types).errors.join(), /empty/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, organiser: '🎟'.repeat(60) }).errors, []);
  assert.equal(validate({ ...base, organiser: '🎟'.repeat(61) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/ticket-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/ticket-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/ticket-md.schema.json to skills/ticket-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('codes: the same seed gives the same IDs; the check code needs the secret', () => {
  const a = make();
  const b = make();
  assert.deepEqual(a.tickets.map((t) => t.code), b.tickets.map((t) => t.code));
  assert.notDeepEqual(make(base, { seed: 'other-seed' }).tickets.map((t) => t.id), a.tickets.map((t) => t.id));
  assert.equal(new Set(a.tickets.map((t) => t.id)).size, a.tickets.length);
  for (const t of a.tickets) {
    assert.match(t.code, /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    assert.ok(verifyCode(t.code, 'test-secret').ok);
    assert.equal(verifyCode(t.code, 'wrong-secret').ok, false);
  }
  const noSecret = make(base, { seed: 'test-seed' });
  assert.match(noSecret.tickets[0].code, /^\w{4}-\w{4}$/);
  assert.equal(noSecret.tickets[0].id, a.tickets[0].id);
  assert.equal(make(base, {}).seeded, false);
});

test('codes: prefix, Crockford reading, tampering', () => {
  const doc = { ...base, prefix: 'ntq' };
  const t = make(doc).tickets[0];
  assert.ok(t.code.startsWith('NTQ-'));
  assert.ok(verifyCode(t.code.toLowerCase().replace(/-/g, ' '), 'test-secret', 'NTQ').ok);
  const typo = t.code.slice(0, -1) + (t.code.endsWith('0') ? '1' : '0');
  assert.equal(verifyCode(typo, 'test-secret', 'NTQ').ok, false);
  assert.match(verifyCode('XYZ-1234-5678-ABCD', 'test-secret', 'NTQ').reason, /prefix/);
  assert.equal(normalise('o1-il'), '0111');
  assert.equal(ticketId('s', 1), ticketId('s', 1));
  assert.equal(checkCode('k', 'P', 'ABCDEFGH').length, 4);
  assert.equal(base32([0xff, 0xff], 3), 'ZZZ');
  assert.equal(ALPHABET.length, 32);
  assert.doesNotMatch(ALPHABET, /[ILOU]/);
});

test('count mode: tickets per type in type order, "Admit one"', () => {
  const { tickets } = make({ ...base, count: { ga: 2, vip: 1 } });
  assert.deepEqual(tickets.map((t) => t.type.id), ['ga', 'ga', 'vip']);
  assert.deepEqual(tickets.map((t) => t.number), ['001', '002', '003']);
  assert.match(renderSingle(base, tickets[0]), /Admit one/);
});

test('times print at the venue with the zone, prices in the currency', () => {
  assert.equal(wallToInstant('2027-05-14', '20:30', 'Europe/London').toISOString(), '2027-05-14T19:30:00.000Z');
  assert.equal(wallToInstant('2027-01-14', '20:30', 'Europe/London').toISOString(), '2027-01-14T20:30:00.000Z');
  assert.equal(wallToInstant('2027-11-20', '19:00', 'Asia/Tokyo').toISOString(), '2027-11-20T10:00:00.000Z');
  assert.match(formatTime('2027-05-14', '20:30', 'Europe/London', 'en-GB'), /^20:30 BST$/);
  assert.match(formatTime('2027-10-07', '09:00', 'America/New_York', 'en-US'), /^09:00 AM EDT$/);
  assert.match(formatPrice(18, 'GBP', 'en-GB', 'Free'), /£18\.00/);
  assert.equal(formatPrice(0, 'GBP', 'en', 'Free'), 'Free');
  assert.equal(formatPrice(undefined, 'GBP', 'en', 'Free'), '');
});

test('sheets: page count, page size, cut marks, fit script', () => {
  const doc = { ...base, count: 9 };
  const { tickets } = make(doc);
  for (const [perPage, pages] of [[3, 3], [4, 3], [5, 2]]) {
    const html = renderSheets(doc, tickets, { perPage });
    assert.equal((html.match(/<section class="sheet"/g) || []).length, pages, `perPage ${perPage}`);
    assert.equal((html.match(/<article class="tk /g) || []).length, 9);
  }
  const html = renderSheets(doc, tickets, { paper: 'letter' });
  assert.match(html, /@page\{size:215\.9mm 279\.4mm;margin:0\}/);
  assert.match(html, /<svg class="marks"/);
  assert.match(html, /data-fit="pending"/);
  assert.match(html, /theme-concert/);
  assert.equal((html.match(/class="qr-svg"/g) || []).length, 9);
  assert.throws(() => renderSheets(doc, tickets, { theme: 'neon' }), /unknown theme "neon"/);
});

test('single and preview: one ticket per page; one figure per theme', () => {
  const { tickets } = make();
  const single = renderSingle(base, tickets[1], { theme: 'cinema' });
  assert.match(single, /@page\{size:188mm 70mm;margin:0\}/);
  assert.equal((single.match(/<article class="tk /g) || []).length, 1);
  const prev = renderPreview(base, tickets[0], { themes: ['concert', 'theatre', 'festival'] });
  assert.equal((prev.match(/<figure class="preview">/g) || []).length, 3);
  assert.match(prev, /festival <span>· Festival wristband<\/span>/);
});

test('check-in list and door page: sorted by name, every ticket, no secret', () => {
  const doc = { ...base, count: undefined, attendees: [{ name: 'Zoë' }, { name: 'adam' }, { name: 'Émile' }] };
  const { tickets } = make(doc);
  assert.deepEqual(sortForDoor(tickets, 'en').map((t) => t.name), ['adam', 'Émile', 'Zoë']);
  const list = renderCheckinList(doc, tickets);
  assert.ok(list.indexOf('adam') < list.indexOf('Émile') && list.indexOf('Émile') < list.indexOf('Zoë'));
  assert.equal((list.match(/<span class="box"><\/span>/g) || []).length, 3);
  const door = renderDoorPage(doc, tickets);
  assert.doesNotMatch(door, /test-secret/);
  assert.doesNotMatch(door, /test-seed/);
  assert.match(door, /BarcodeDetector/);
  assert.match(door, /localStorage/);
  for (const t of tickets) assert.ok(door.includes(t.flat));
});

test('right-to-left and non-Latin text', () => {
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(langDir('ja'), 'ltr');
  const ar = load('oud-rooftop-evening.json');
  const arT = make(ar, { seed: ar.seed });
  const html = renderSheets(ar, arT.tickets);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /أمسية العود على السطح/);
  assert.match(html, /Noto\+Kufi\+Arabic/);
  assert.match(renderDoorPage(ar, arT.tickets), /dir="rtl"/);
  const ja = load('kumoma-cinema.json');
  const jaHtml = renderSheets(ja, make(ja, { seed: ja.seed }).tickets);
  assert.match(jaHtml, /<html lang="ja" dir="ltr"/);
  assert.match(jaHtml, /海辺の時計屋/);
  assert.match(jaHtml, /F列/);
  assert.match(jaHtml, /Noto\+Sans\+JP/);
});

test('helpers: escaping, script JSON, ink contrast', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
  assert.equal(scriptJson({ a: '</script>' }), '{"a":"\\u003c/script\\u003e"}');
  assert.equal(inkOn('#ffffff'), '#141414');
  assert.equal(inkOn('#111'), '#ffffff');
});

test('every theme has an id, label, mood, fonts and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const id of THEME_IDS) {
    const t = THEMES[id];
    assert.equal(t.id, id);
    assert.ok(t.label && t.mood && t.fonts.length >= 2, id);
    for (const rule of t.css.split('\n').filter((l) => l.startsWith('.'))) assert.ok(rule.startsWith(`.theme-${id}`), `${id}: ${rule.slice(0, 50)}`);
  }
  const families = THEME_IDS.map((id) => THEMES[id].fonts[0]);
  assert.equal(new Set(families).size, 5, 'each theme leads with its own display face');
});
