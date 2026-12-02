// Render tickets to self-contained HTML files.
//   renderSheets   printable sheets: 3, 4 or 5 tickets per A4 or Letter page, with cut marks
//   renderSingle   one ticket on its own small page, ready to print to PDF and send
//   renderPreview  the same ticket in several themes, for the user to pick one
// A small inline script shrinks the ticket text until it fits (data-fit="ok" on <html>).

import { esc, langDir, scriptFonts } from './text.mjs';
import { PAPERS, DEFAULT_PAPER, TICKET_W, TICKET_H, DEFAULT_PER_PAGE, GAP, SINGLE } from './papers.mjs';
import { labelsFor } from './labels.mjs';
import { formatDate, formatShortDate, formatTime, formatPrice } from './format.mjs';
import { qrSvg } from './qr.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d6d3cc;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:36px;padding:40px 16px}
.sheet{position:relative;flex:none;width:var(--pw);height:var(--ph);background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.08),0 16px 40px rgba(0,0,0,.16)}
.sheet .marks{position:absolute;inset:0;width:100%;height:100%}
.slot{position:absolute}
.sheet-foot{position:absolute;left:0;right:0;font:6.5pt/1.2 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#8a8780;text-align:center;letter-spacing:.04em}
.single{flex:none;width:var(--pw);height:var(--ph);background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(0,0,0,.08),0 16px 40px rgba(0,0,0,.16)}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:100%}
.preview .single{max-width:100%}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
.tk{position:relative;display:flex;width:var(--tw);height:var(--th);overflow:hidden;font-size:calc(var(--k) * var(--scale, 1) * 8.6pt);line-height:1.25;overflow-wrap:anywhere;text-align:start}
.tk-main{position:relative;flex:1 1 auto;min-width:0;overflow:hidden;display:flex;flex-direction:column}
.tk-stub{position:relative;flex:none;width:var(--sw);overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.tk-qr{flex:none;width:var(--qr);height:var(--qr)}
.tk-qr svg{display:block;width:100%;height:100%}
.tk-code{direction:ltr;unicode-bidi:isolate;white-space:nowrap;font-variant-numeric:tabular-nums}
.tk-notch{position:absolute;z-index:3;width:calc(var(--k)*5mm);height:calc(var(--k)*5mm);border-radius:50%;background:var(--notch,#fff);inset-inline-end:calc(var(--sw) - var(--k)*2.5mm)}
.tk-notch-t{top:calc(var(--k)*-2.5mm)}
.tk-notch-b{bottom:calc(var(--k)*-2.5mm)}
.tk-facts{display:flex;flex-wrap:wrap}
.tk-facts dd small{display:block}
.tk-art{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.tk-deco{position:absolute}
[dir=rtl] .tk :not(.tk-code){letter-spacing:0!important}
@media print{
  html,body{width:var(--page-w)}
  body{background:none;padding:0;display:block;min-height:0}
  .sheet,.single{box-shadow:none;break-after:page;height:calc(var(--ph) - .4mm)}
  .sheet:last-child,.single:last-child{break-after:auto}
}`;

// Shrink each ticket's text in small steps until nothing overflows. Runs again
// after web fonts load and before printing. Sets data-fit on <html> for the checks.
const FIT_SCRIPT = `(function(){function over(e){return e&&(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1);}
function fit(){var bad=0;document.querySelectorAll('.tk').forEach(function(t){var m=t.querySelector('.tk-main'),s=t.querySelector('.tk-stub'),k=1;t.style.setProperty('--scale','1');while((over(m)||over(s))&&k>0.6){k=Math.round((k-0.03)*100)/100;t.style.setProperty('--scale',String(k));}t.setAttribute('data-scale',String(k));if(over(m)||over(s))bad++;});document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

/** Black or white text on a ticket-type colour. */
export function inkOn(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.32 ? '#141414' : '#ffffff';
}

/** Everything about the event that every ticket shares, formatted once. */
export function eventContext(doc) {
  let lang = doc.lang || 'en';
  try {
    Intl.getCanonicalLocales(lang);
  } catch {
    lang = 'en'; // validate() rejects bad tags; this keeps a direct render safe
  }
  const L = labelsFor(lang, doc.labels);
  const tz = doc.timezone;
  return {
    doc,
    lang,
    dir: langDir(lang),
    L,
    date: formatDate(doc.date, lang),
    shortDate: formatShortDate(doc.date, lang),
    time: formatTime(doc.date, doc.time, tz, lang),
    timeShort: formatTime(doc.date, doc.time, tz, lang, false),
    doors: doc.doors ? formatTime(doc.date, doc.doors, tz, lang, false) : '',
  };
}

function fontLink(themes, text) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []).concat(scriptFonts(text)))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** "Row F" in most languages, "F列" in Japanese. */
function seatPart(ctx, label, value) {
  return ctx.lang.startsWith('ja') ? `${value}${label}` : `${label} ${value}`;
}

/** The seat parts that this ticket has, as [label, value] pairs. */
function seating(t, ctx) {
  const L = ctx.L;
  return [['section', L.section, t.section], ['row', L.row, t.row], ['seat', L.seat, t.seat]].filter(([, , v]) => v);
}

const fact = (cls, label, value, extra = '') =>
  `<div class="f f-${cls}"><dt>${esc(label)}</dt><dd>${esc(value)}${extra}</dd></div>`;

/** One ticket. Every user string is escaped here. */
export function ticketHtml(t, ctx, theme, h = TICKET_H[DEFAULT_PER_PAGE]) {
  const { doc, L } = ctx;
  const k = (h / TICKET_H[DEFAULT_PER_PAGE]).toFixed(4);
  const price = formatPrice(t.type.price, doc.currency, ctx.lang, L.free);
  const seats = seating(t, ctx);
  const facts = [
    fact('date', L.date, ctx.date),
    fact('time', L.starts, ctx.time),
    ctx.doors ? fact('doors', L.doors, ctx.doors) : '',
    fact('venue', L.venue, doc.venue, doc.address ? `<small>${esc(doc.address)}</small>` : ''),
    ...seats.map(([cls, label, value]) => fact(cls, label, value)),
    price ? fact('price', L.price, price) : '',
  ].join('');
  const holder = t.name
    ? `<p class="tk-holder"><span class="tk-holder-l">${esc(L.holder)}</span> <b dir="auto">${esc(t.name)}</b></p>`
    : `<p class="tk-holder tk-admit"><b>${esc(L.admit)}</b></p>`;
  const stubSeat = seats.map(([, label, value]) => esc(seatPart(ctx, label, value))).join(' · ');
  const qrTitle = esc(`${L.ticket} ${t.number}: ${t.code}`);
  const style = `--tc:${t.type.colour};--tc-ink:${inkOn(t.type.colour)};--tw:${TICKET_W}mm;--th:${h}mm;--k:${k};--sw:calc(var(--k) * ${theme.stub || 47}mm);--qr:calc(var(--k) * ${theme.qr || 31}mm)`;
  return `<article class="tk theme-${theme.id}" style="${style}" data-n="${t.n}" aria-label="${esc(`${L.ticket} ${t.number}`)}">
<div class="tk-main"><div class="tk-art" aria-hidden="true"><i class="tk-deco tk-deco-a"></i><i class="tk-deco tk-deco-b"></i></div>
<header class="tk-head">${doc.organiser ? `<p class="tk-org" dir="auto">${esc(doc.organiser)}</p>` : ''}<p class="tk-type"><span dir="auto">${esc(t.type.name)}</span></p></header>
<h2 class="tk-name" dir="auto">${esc(doc.name)}</h2>
${doc.subtitle ? `<p class="tk-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}
<dl class="tk-facts">${facts}</dl>
${holder}
${doc.terms ? `<p class="tk-terms" dir="auto">${esc(doc.terms)}</p>` : ''}
</div>
<div class="tk-stub"><div class="tk-art" aria-hidden="true"><i class="tk-deco tk-deco-c"></i></div>
<p class="tk-no"><span>${esc(L.no)}</span> <b>${esc(t.number)}</b></p>
<div class="tk-qr">${qrSvg(t.code, { title: qrTitle })}</div>
<p class="tk-code">${esc(t.code)}</p>
<p class="tk-stubinfo"><span>${esc(ctx.shortDate)} · ${esc(ctx.timeShort)}</span>${stubSeat ? `<span>${stubSeat}</span>` : ''}</p>
</div>
<i class="tk-notch tk-notch-t" aria-hidden="true"></i><i class="tk-notch tk-notch-b" aria-hidden="true"></i>
</article>`;
}

function page({ ctx, themes, title, size, body, webfonts }) {
  const { doc } = ctx;
  const text = [doc.name, doc.subtitle, doc.venue, doc.organiser, doc.terms, ...Object.values(ctx.L)].join(' ');
  return `<!doctype html>
<html lang="${esc(ctx.lang)}" dir="${ctx.dir}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="ticket-md">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, text) : ''}
<style>
@page{size:${size.w}mm ${size.h}mm;margin:0}
:root{--page-w:${size.w}mm;--page-h:${size.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** Cut marks for a column of tickets: short lines in the margins, along every cut. */
function cutMarks(paper, left, tops, h) {
  const right = left + TICKET_W;
  const top = tops[0];
  const bottom = tops[tops.length - 1] + h;
  const len = (m) => Math.max(2, Math.min(7, m - 2));
  const lines = [];
  const hl = len(left);
  for (const y of tops.flatMap((t) => [t, t + h])) {
    lines.push([left - 1.5 - hl, y, left - 1.5, y], [right + 1.5, y, right + 1.5 + hl, y]);
  }
  const vt = len(top);
  const vb = len(paper.h - bottom);
  for (const x of [left, right]) lines.push([x, top - 1.5 - vt, x, top - 1.5], [x, bottom + 1.5, x, bottom + 1.5 + vb]);
  const d = lines.map(([x1, y1, x2, y2]) => `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`).join('');
  return `<svg class="marks" viewBox="0 0 ${paper.w} ${paper.h}" aria-hidden="true"><path d="${d}" stroke="#222" stroke-width=".2" fill="none"/></svg>`;
}

/**
 * Printable sheets: tickets in a column, 3 to 5 per page, with cut marks.
 * Options override the document's theme, paper and perPage.
 */
export function renderSheets(doc, tickets, { theme, paper, perPage, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER);
  const n = perPage || doc.perPage || DEFAULT_PER_PAGE;
  const h = TICKET_H[n];
  if (!h) throw new Error(`perPage must be 3, 4 or 5, not ${n}`);
  const ctx = eventContext(doc);
  const block = n * h + (n - 1) * GAP;
  const top0 = (p.h - block) / 2;
  const left = (p.w - TICKET_W) / 2;
  const sheets = [];
  const total = Math.ceil(tickets.length / n);
  for (let s = 0; s < total; s++) {
    const group = tickets.slice(s * n, s * n + n);
    const tops = group.map((_, i) => top0 + i * (h + GAP));
    const slots = group.map((tk, i) => `<div class="slot" style="left:${left}mm;top:${tops[i].toFixed(2)}mm">${ticketHtml(tk, ctx, t, h)}</div>`).join('\n');
    const footY = Math.max(1.5, (p.h - (top0 + block)) / 2 - 1.5);
    const range = `${group[0].number}–${group[group.length - 1].number}`;
    sheets.push(`<section class="sheet" style="--pw:${p.w}mm;--ph:${p.h}mm">
${cutMarks(p, left, tops, h)}
${slots}
<p class="sheet-foot" style="bottom:${footY.toFixed(2)}mm"><span dir="auto">${esc(doc.name)}</span> · ${esc(ctx.L.ticket)} <bdi dir="ltr">${esc(range)} · ${s + 1}/${total}</bdi></p>
</section>`);
  }
  return page({ ctx, themes: [t], title: `${doc.name} · ${ctx.L.ticket}`, size: p, body: sheets.join('\n'), webfonts });
}

/** One ticket on its own page, for a PDF per attendee. */
export function renderSingle(doc, ticket, { theme, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const ctx = eventContext(doc);
  const body = `<section class="single" style="--pw:${SINGLE.w}mm;--ph:${SINGLE.h}mm">${ticketHtml(ticket, ctx, t)}</section>`;
  const who = ticket.name ? ` · ${ticket.name}` : '';
  return page({ ctx, themes: [t], title: `${doc.name} · ${ctx.L.ticket} ${ticket.number}${who}`, size: SINGLE, body, webfonts });
}

/** The same ticket in several themes side by side, for the user to pick one. */
export function renderPreview(doc, ticket, { themes = THEME_IDS, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const ctx = eventContext(doc);
  const body = list
    .map((t) => `<figure class="preview"><section class="single" style="--pw:${SINGLE.w}mm;--ph:${SINGLE.h}mm">${ticketHtml(ticket, ctx, t)}</section><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ ctx, themes: list, title: `${doc.name} · themes`, size: SINGLE, body, webfonts });
}
