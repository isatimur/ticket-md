// Every piece of user text must reach every output escaped. Two layers:
//   1. known attack strings in every field, in every theme and every output;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderSheets, renderSingle, renderPreview } from '../skills/ticket-md/scripts/lib/render.mjs';
import { renderCheckinList, renderDoorPage } from '../skills/ticket-md/scripts/lib/checkin.mjs';
import { buildTickets, ticketsCsv } from '../skills/ticket-md/scripts/lib/build.mjs';
import { THEME_IDS } from '../skills/ticket-md/scripts/themes/index.mjs';
import { validate } from '../skills/ticket-md/scripts/lib/validate.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</script><b onmouseover=alert(1)>x</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const EVENT_FIELDS = ['name', 'subtitle', 'organiser', 'venue', 'address', 'terms'];
const PERSON_FIELDS = ['name', 'section', 'row', 'seat'];

const base = () => ({
  name: 'Show',
  date: '2027-05-14',
  time: '20:00',
  timezone: 'Europe/London',
  venue: 'Hall',
  currency: 'GBP',
  types: [{ id: 'ga', name: 'GA', price: 10, colour: '#336699' }],
});

/** Scripts: only ours. No tag carries an on* handler. No raw attack markup. */
function assertSafe(html, label, scripts) {
  assert.equal((html.match(/<script\b/gi) || []).length, scripts, `${label}: ${scripts} script tag(s) only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<img src=x|<iframe|<b onmouseover|<svg onload|<script>alert/i, `${label}: injected tag`);
}

function everyOutput(doc, people, label) {
  const loaded = people ? { people, source: 'attendees', strict: true } : { people: null, count: 2 };
  const { tickets } = buildTickets(doc, loaded, { seed: 'xss-seed', secret: 's' });
  for (const theme of THEME_IDS) {
    assertSafe(renderSheets(doc, tickets, { theme }), `${label}/sheets/${theme}`, 1);
    assertSafe(renderSingle(doc, tickets[0], { theme }), `${label}/single/${theme}`, 1);
  }
  assertSafe(renderPreview(doc, tickets[0]), `${label}/preview`, 1);
  assertSafe(renderCheckinList(doc, tickets), `${label}/list`, 0);
  const door = renderDoorPage(doc, tickets);
  assertSafe(door, `${label}/door`, 2);
  const data = door.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(data, /[<>]/, `${label}/door: raw < or > inside the data block`);
  assert.ok(JSON.parse(data).tickets.length === tickets.length, `${label}/door: data parses`);
}

test('attack strings in every event field reach every output escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of EVENT_FIELDS) everyOutput({ ...base(), [field]: attack }, null, `${field}: ${attack}`);
    everyOutput({ ...base(), types: [{ id: 'ga', name: attack, price: 0 }] }, null, `type name: ${attack}`);
    everyOutput({ ...base(), labels: { admit: attack, ticket: attack, holder: attack, valid: attack } }, null, `labels: ${attack}`);
  }
});

test('attack strings in every attendee field reach every output escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of PERSON_FIELDS) everyOutput(base(), [{ name: 'Ann', [field]: attack }], `attendee ${field}: ${attack}`);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const doc = { ...base(), lang: 'en" onload="alert(1)' };
  const { tickets } = buildTickets(doc, { people: null, count: 1 }, { seed: 'xss-seed' });
  const html = renderSingle(doc, tickets[0]);
  assert.match(html, /<html lang="en" dir="ltr"/);
  assert.doesNotMatch(html, /onload="alert/);
  assert.match(validate(doc).errors.join(), /"lang"/);
});

test('tickets.csv neutralises spreadsheet formulas', () => {
  const { tickets } = buildTickets(base(), { people: [{ name: '=HYPERLINK("http://x.example")' }, { name: '+1, "two"' }] }, { seed: 'xss-seed' });
  const csv = ticketsCsv(tickets);
  assert.match(csv, /,"'=HYPERLINK\(""http:\/\/x\.example""\)",/);
  assert.match(csv, /,"'\+1, ""two""",/);
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '</', 'مرحبا', 'שלום', '種', '🎟', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0x2028)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 60;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { ...base(), name: text(12), subtitle: text(10), venue: text(8), terms: text(20) };
    const people = [{ name: text(10), row: text(4), seat: text(3) }];
    try {
      everyOutput(doc, people, `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
