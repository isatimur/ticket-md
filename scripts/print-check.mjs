// Prove the print layout. For every example in every theme:
//   sheets      A4 and US Letter, 3, 4 and 5 per page: exactly ceil(tickets / perPage) pages,
//               every ticket's text fits at a readable size
//   single      the first ticket: exactly 1 page, text fits
// and for every example on both papers:
//   check-in list  prints, and nothing runs off the side of the page
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderSheets, renderSingle } from '../skills/ticket-md/scripts/lib/render.mjs';
import { renderCheckinList } from '../skills/ticket-md/scripts/lib/checkin.mjs';
import { validate } from '../skills/ticket-md/scripts/lib/validate.mjs';
import { loadPeople, checkPeople, buildTickets } from '../skills/ticket-md/scripts/lib/build.mjs';
import { PAPER_IDS, PER_PAGE } from '../skills/ticket-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/ticket-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the text too far to read.
const MIN_SCALE = 0.7;

const examples = readdirSync(exDir).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;

async function check(name, html, expected, { fit = true } = {}) {
  const file = path.join(outDir, `${name}.html`);
  writeFileSync(file, html);
  if (fit) await openCard(page, file);
  else await page.goto(`file://${file}`, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  const info = await page.evaluate(() => ({
    fit: document.documentElement.dataset.fit || 'n/a',
    scale: Math.min(...[...document.querySelectorAll('.tk')].map((t) => Number(t.dataset.scale || 0)), 1),
    wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const pagesOk = typeof expected === 'number' ? pages === expected : pages >= 1;
  const ok = pagesOk && (!fit || (info.fit === 'ok' && info.scale >= MIN_SCALE)) && info.wide <= 0;
  total++;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'}${typeof expected === 'number' ? ` (want ${expected})` : ''}, fit=${info.fit}, scale=${info.scale}${info.wide > 0 ? `, ${info.wide}px too wide` : ''}`);
}

for (const file of examples) {
  const doc = JSON.parse(readFileSync(path.join(exDir, file), 'utf8'));
  const { errors } = validate(doc);
  const loaded = loadPeople(doc, { baseDir: exDir });
  const people = checkPeople(loaded, doc.types);
  if (errors.length || people.errors.length) throw new Error(`${file}: ${[...errors, ...people.errors].join('; ')}`);
  const { tickets } = buildTickets(doc, loaded, { secret: 'print-check' });
  const stem = path.basename(file, '.json');
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      for (const perPage of PER_PAGE) {
        await check(`${stem}-${theme}-${paper}-${perPage}up`, renderSheets(doc, tickets, { theme, paper, perPage }), Math.ceil(tickets.length / perPage));
      }
    }
    await check(`${stem}-${theme}-single`, renderSingle(doc, tickets[0], { theme }), 1);
  }
  for (const paper of PAPER_IDS) await check(`${stem}-list-${paper}`, renderCheckinList(doc, tickets, { paper }), null, { fit: false });
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print to the expected pages at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
