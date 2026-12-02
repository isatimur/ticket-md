// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>/   sheets.html, checkin-list.html, door.html for every example
//   site/shots/<theme>.jpg     one ticket per theme, from the example that uses it
//   site/shots/arabic.jpg      the Arabic example, right to left
//   site/shots/sheet.jpg       a printable sheet with cut marks
//   site/shots/list.jpg        the check-in list
//   site/shots/door.jpg        the door page after one check-in
//   site/sitemap.xml           the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheets, renderSingle } from '../skills/ticket-md/scripts/lib/render.mjs';
import { renderCheckinList, renderDoorPage } from '../skills/ticket-md/scripts/lib/checkin.mjs';
import { validate } from '../skills/ticket-md/scripts/lib/validate.mjs';
import { loadPeople, checkPeople, buildTickets } from '../skills/ticket-md/scripts/lib/build.mjs';

const SITE_URL = 'https://isatimur.github.io/ticket-md/';
// The site shows check codes made with this public demo secret. Never use it for a real event.
const DEMO_SECRET = 'ticket-md-public-demo';
// The site background, so ticket notches and margins blend into the page.
const SITE_BG = '#16130f';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(root, 'examples');
const outEx = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(outEx, { recursive: true, force: true });
for (const d of [outEx, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(exDir).filter((f) => f.endsWith('.json')).sort();
const built = {};
const pages = [];
for (const file of examples) {
  const stem = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(exDir, file), 'utf8'));
  const loaded = loadPeople(doc, { baseDir: exDir });
  const errs = [...validate(doc).errors, ...checkPeople(loaded, doc.types).errors];
  if (errs.length) throw new Error(`${file}: ${errs.join('; ')}`);
  const { tickets } = buildTickets(doc, loaded, { secret: DEMO_SECRET });
  const dir = path.join(outEx, stem);
  mkdirSync(dir, { recursive: true });
  const files = {
    'sheets.html': renderSheets(doc, tickets),
    'checkin-list.html': renderCheckinList(doc, tickets),
    'door.html': renderDoorPage(doc, tickets),
  };
  for (const [name, html] of Object.entries(files)) {
    writeFileSync(path.join(dir, name), html);
    pages.push(`examples/${stem}/${name}`);
  }
  built[stem] = { doc, tickets };
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const tmp = path.join(root, '.cache', 'site-build');
  mkdirSync(tmp, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
  const blend = `body{background:${SITE_BG}!important;padding:0!important}.single{background:${SITE_BG}!important;box-shadow:none!important}.tk{--notch:${SITE_BG}}`;
  const ticketShot = async (name, doc, ticket, theme) => {
    const f = path.join(tmp, `${name}.html`);
    writeFileSync(f, renderSingle(doc, ticket, { theme }).replace('</style>', `${blend}</style>`));
    await openCard(page, f);
    if ((await page.evaluate(() => document.documentElement.dataset.fit)) !== 'ok') throw new Error(`${name}: the ticket text does not fit`);
    await (await page.$('.single')).screenshot({ path: path.join(shotDir, `${name}.jpg`), type: 'jpeg', quality: 88 });
    console.log(`shot site/shots/${name}.jpg`);
  };
  const PICKS = [
    ['concert', 'night-tram-quartet', 2],
    ['theatre', 'lamplighter-play', 0],
    ['festival', 'fieldsong-weekend', 9],
    ['conference', 'tidewater-systems', 0],
    ['cinema', 'kumoma-cinema', 0],
  ];
  for (const [theme, stem, i] of PICKS) await ticketShot(theme, built[stem].doc, built[stem].tickets[i], theme);
  await ticketShot('arabic', built['oud-rooftop-evening'].doc, built['oud-rooftop-evening'].tickets[0], 'theatre');

  await openCard(page, path.join(outEx, 'night-tram-quartet', 'sheets.html'));
  await (await page.$('.sheet')).screenshot({ path: path.join(shotDir, 'sheet.jpg'), type: 'jpeg', quality: 84 });
  console.log('shot site/shots/sheet.jpg');

  await page.goto(`file://${path.join(outEx, 'tidewater-systems', 'checkin-list.html')}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(shotDir, 'list.jpg'), type: 'jpeg', quality: 84, clip: await (await page.$('.paper')).boundingBox() });
  console.log('shot site/shots/list.jpg');

  const door = await browser.newPage({ viewport: { width: 420, height: 760 }, deviceScaleFactor: 2 });
  await door.goto(`file://${path.join(outEx, 'night-tram-quartet', 'door.html')}`);
  await door.evaluate(() => localStorage.clear());
  await door.reload();
  for (const t of built['night-tram-quartet'].tickets.slice(0, 3)) {
    await door.fill('#code', t.code);
    await door.press('#code', 'Enter');
  }
  await door.evaluate(() => { document.getElementById('cam').hidden = true; document.activeElement.blur(); });
  await door.screenshot({ path: path.join(shotDir, 'door.jpg'), type: 'jpeg', quality: 86 });
  await door.evaluate(() => localStorage.clear());
  console.log('shot site/shots/door.jpg');
  await browser.close();
}
