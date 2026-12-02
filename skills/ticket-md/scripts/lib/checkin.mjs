// The door side of an event.
//   renderCheckinList  a printable list, sorted by name, with a tick box per ticket
//   renderDoorPage     one offline HTML file: type, paste or scan a code, and it is
//                      marked used in this browser's localStorage
// User text reaches the list through esc() and the door page through
// scriptJson() + textContent, never through innerHTML.

import { createHash } from 'node:crypto';
import { esc, scriptJson } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { eventContext, inkOn } from './render.mjs';

function seatText(t, L, lang) {
  const ja = lang.startsWith('ja');
  return [[L.section, t.section], [L.row, t.row], [L.seat, t.seat]]
    .filter(([, v]) => v)
    .map(([l, v]) => (ja ? `${v}${l}` : `${l} ${v}`))
    .join(' · ');
}

/** Tickets sorted for the door: by name in the event language, then by number. */
export function sortForDoor(tickets, lang) {
  const coll = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
  return [...tickets].sort((a, b) => (a.name && b.name ? coll.compare(a.name, b.name) : 0) || a.n - b.n);
}

const LIST_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{background:#d6d3cc;padding:40px 16px;font:9.5pt/1.35 "Inter Tight","Helvetica Neue",Arial,"Noto Sans JP","Noto Kufi Arabic",sans-serif;color:#16181c}
.paper{width:var(--pw);min-height:var(--ph);margin:0 auto;background:#fff;padding:14mm 14mm 16mm;box-shadow:0 16px 40px rgba(0,0,0,.16)}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:8mm;border-bottom:.6mm solid #16181c;padding-bottom:4mm}
.kicker{font:600 7.5pt/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.14em;text-transform:uppercase;color:#6a6e76}
h1{font-size:19pt;line-height:1.1;margin-top:2mm;letter-spacing:-.01em}
.when{margin-top:1.5mm;color:#454a52}
.totals{list-style:none;display:flex;flex-wrap:wrap;gap:2mm 5mm;justify-content:flex-end;font-size:8.5pt;max-width:45%}
.totals li{display:flex;align-items:center;gap:1.6mm;white-space:nowrap}
.totals i{width:3mm;height:3mm;border-radius:50%;background:var(--c)}
.totals b{font-variant-numeric:tabular-nums}
table{width:100%;border-collapse:collapse;margin-top:5mm;table-layout:fixed}
thead th{font:600 7pt/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:#6a6e76;text-align:start;padding:0 2mm 2mm;border-bottom:.3mm solid #16181c}
td{padding:2.1mm 2mm;border-bottom:.2mm solid #d9dbde;vertical-align:middle;overflow-wrap:anywhere}
tr{break-inside:avoid}
tbody tr:nth-child(even) td{background:#f6f6f4}
.c-box{width:9mm}
.box{display:block;width:4.6mm;height:4.6mm;border:.35mm solid #16181c;border-radius:.6mm}
.c-no{width:13mm;font-variant-numeric:tabular-nums;color:#6a6e76}
.c-name{font-weight:600}
.c-type{width:34mm}
.c-type i{display:inline-block;width:2.4mm;height:2.4mm;border-radius:50%;background:var(--c);margin-inline-end:1.5mm;vertical-align:.05em}
.c-seat{width:30mm}
.c-code{width:40mm;font:500 8pt/1.2 ui-monospace,"SF Mono",Menlo,Consolas,monospace;direction:ltr;unicode-bidi:isolate;text-align:start}
.foot{margin-top:4mm;font-size:8pt;color:#6a6e76;display:flex;justify-content:space-between;gap:6mm}
[dir=rtl] .kicker,[dir=rtl] thead th{letter-spacing:0}
@media print{
  body{background:none;padding:0}
  .paper{width:auto;min-height:0;box-shadow:none;padding:0}
}`;

/** A printable check-in list with a tick box per ticket. */
export function renderCheckinList(doc, tickets, { paper } = {}) {
  const p = PAPERS[paper || doc.paper || DEFAULT_PAPER];
  const ctx = eventContext(doc);
  const { L, lang } = ctx;
  const sorted = sortForDoor(tickets, lang);
  const counts = new Map();
  for (const t of tickets) counts.set(t.type.id, { type: t.type, n: (counts.get(t.type.id)?.n || 0) + 1 });
  const totals = [...counts.values()].map(({ type, n }) => `<li style="--c:${type.colour}"><i></i><span dir="auto">${esc(type.name)}</span> <b>${n}</b></li>`).join('');
  const rows = sorted
    .map((t) => `<tr><td class="c-box"><span class="box"></span></td><td class="c-no">${esc(t.number)}</td><td class="c-name" dir="auto">${esc(t.name || L.admit)}</td><td class="c-type" style="--c:${t.type.colour}"><i></i><span dir="auto">${esc(t.type.name)}</span></td><td class="c-seat">${esc(seatText(t, L, lang))}</td><td class="c-code">${esc(t.code)}</td></tr>`)
    .join('\n');
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${ctx.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="ticket-md">
<title>${esc(doc.name)} · ${esc(L.checkin)}</title>
<style>
@page{size:${p.w}mm ${p.h}mm;margin:12mm 12mm 14mm}
:root{--pw:${p.w}mm;--ph:${p.h}mm}
${LIST_CSS}
</style>
</head>
<body>
<main class="paper">
<header class="head">
<div><p class="kicker">${esc(L.checkin)}</p><h1 dir="auto">${esc(doc.name)}</h1><p class="when" dir="auto">${esc(ctx.date)} · ${esc(ctx.time)} · ${esc(doc.venue)}</p></div>
<ul class="totals">${totals}<li>${esc(L.total)} <b>${tickets.length}</b></li></ul>
</header>
<table>
<thead><tr><th class="c-box"><span class="box" aria-label="✓"></span></th><th class="c-no">${esc(L.no)}</th><th class="c-name">${esc(L.holder)}</th><th class="c-type">${esc(L.type)}</th><th class="c-seat">${esc(L.seat)}</th><th class="c-code">${esc(L.code)}</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<p class="foot"><span>${tickets.length} ${esc(L.tickets)}</span><span>ticket-md</span></p>
</main>
</body>
</html>
`;
}

// The door page script. Plain ES2017, no libraries. Every string from the event
// goes into the page with textContent.
const DOOR_SCRIPT = String.raw`(function(){
var D=JSON.parse(document.getElementById('data').textContent);var L=D.labels;
var KEY='ticket-md:'+D.key;var used={};var undo=[];
try{used=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){used={};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(used));}catch(e){}}
function norm(s){return String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');}
var byCode={},byId={};D.tickets.forEach(function(t){byCode[t.c]=t;byId[t.i]=t;});
function $(id){return document.getElementById(id);}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function clock(iso){var d=new Date(iso);return d.toLocaleTimeString(D.lang,{hour:'2-digit',minute:'2-digit'});}
function find(raw){var f=norm(raw);if(!f)return null;return byCode[f]||byId[f]||byId[f.slice(D.prefix.length,D.prefix.length+8)]||null;}
function count(){var n=0;for(var k in used)if(byCode[k])n++;$('n-in').textContent=n;$('bar').style.width=(D.tickets.length?n*100/D.tickets.length:0)+'%';}
function describe(t){var b=[];b.push(D.types[t.t].name);if(t.s)b.push(t.s);b.push(L.no+' '+t.n);return b.join(' · ');}
function show(state,title,t,extra){var r=$('result');r.className='result is-'+state;$('r-title').textContent=title;
 $('r-name').textContent=t?(t.p||L.admit):'';$('r-meta').textContent=t?describe(t):'';$('r-code').textContent=extra||'';
 if(t){r.style.setProperty('--tc',D.types[t.t].colour);}else{r.style.removeProperty('--tc');}
 if(state!=='ok'&&navigator.vibrate)navigator.vibrate([90,60,90]);}
function checkIn(raw,quiet){var t=find(raw);
 if(!t){if(!quiet)show('unknown',L.unknown,null,String(raw).trim().slice(0,40));return 'unknown';}
 if(used[t.c]){if(!quiet)show('used',L.used,t,(L.at?L.at+' ':'')+clock(used[t.c]));return 'used';}
 used[t.c]=new Date().toISOString();undo.push(t.c);save();count();recent();
 if(!quiet)show('ok',L.valid,t,t.d);return 'ok';}
function recent(){var list=$('recent');list.textContent='';
 Object.keys(used).filter(function(k){return byCode[k];}).sort(function(a,b){return used[b]<used[a]?-1:1;}).slice(0,8).forEach(function(k){var t=byCode[k];
  var li=el('li');li.appendChild(el('span','t-time',clock(used[k])));var who=el('div');who.appendChild(el('b',null,t.p||L.admit));who.appendChild(el('span','t-meta',describe(t)));li.appendChild(who);list.appendChild(li);});
 search();}
function search(){var q=$('q').value.trim().toLowerCase();var out=$('found');out.textContent='';if(!q)return;var nq=norm(q);
 D.tickets.filter(function(t){return (t.p&&t.p.toLowerCase().indexOf(q)>-1)||(nq&&t.c.indexOf(nq)>-1);}).slice(0,30).forEach(function(t){
  var li=el('li',used[t.c]?'is-used':'');var who=el('div');who.appendChild(el('b',null,t.p||L.admit));who.appendChild(el('span','t-meta',describe(t)+' · '+t.d));li.appendChild(who);
  if(used[t.c]){li.appendChild(el('span','t-time',clock(used[t.c])));}else{var b=el('button','mini',L.check);b.type='button';b.addEventListener('click',function(){checkIn(t.c);});li.appendChild(b);}
  out.appendChild(li);});}
$('form').addEventListener('submit',function(e){e.preventDefault();var v=$('code').value;if(!v.trim())return;checkIn(v);$('code').value='';$('code').focus();});
$('code').addEventListener('paste',function(e){var text=(e.clipboardData||window.clipboardData).getData('text');var parts=text.split(/[\s,;]+/).filter(function(p){return norm(p).length>=8;});
 if(parts.length<2)return;e.preventDefault();var tally={ok:0,used:0,unknown:0};parts.forEach(function(p){tally[checkIn(p,true)]++;});
 show(tally.unknown||tally.used?'used':'ok',L.valid+': '+tally.ok,null,L.used+': '+tally.used+' · '+L.unknown+': '+tally.unknown);});
$('q').addEventListener('input',search);
$('undo').addEventListener('click',function(){var c=undo.pop();if(c){delete used[c];save();count();recent();show('used',L.undo,byCode[c],byCode[c].d);}});
$('reset').addEventListener('click',function(){if(confirm(L.confirmReset)){used={};undo=[];save();count();recent();$('result').className='result';}});
$('export').addEventListener('click',function(){var rows=[['number','code','name','type','seat','checked_in_at']];
 D.tickets.forEach(function(t){if(used[t.c])rows.push([t.n,t.d,t.p,D.types[t.t].name,t.s,used[t.c]]);});
 var csv=rows.map(function(r){return r.map(function(v){v=String(v==null?'':v);if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(',');}).join('\n')+'\n';
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='checkins-'+D.key+'.csv';document.body.appendChild(a);a.click();a.remove();});
if('BarcodeDetector' in window&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){var cam=$('cam');cam.hidden=false;var stream=null,timer=null,last='',lastAt=0;
 cam.addEventListener('click',function(){if(stream){stop();return;}var det=new window.BarcodeDetector({formats:['qr_code']});
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(function(s){stream=s;var v=$('video');v.srcObject=s;v.hidden=false;v.play();cam.textContent=L.stop;
   timer=setInterval(function(){det.detect(v).then(function(codes){if(!codes.length)return;var raw=codes[0].rawValue;var now=Date.now();if(raw===last&&now-lastAt<3000)return;last=raw;lastAt=now;checkIn(raw);}).catch(function(){});},250);
  }).catch(function(err){show('unknown',L.scan,null,String(err&&err.message||err));});});
 function stop(){clearInterval(timer);stream.getTracks().forEach(function(t){t.stop();});stream=null;$('video').hidden=true;cam.textContent=L.scan;}}
count();recent();
})();`;

const DOOR_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#101214;--panel:#191c20;--line:#2b3036;--ink:#f2f1ee;--muted:#9aa0a8;--ok:#1f9d61;--used:#e08a1e;--bad:#d9443f;--accent:ACCENT;color-scheme:dark}
body{background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans JP","Noto Kufi Arabic",sans-serif;min-height:100vh}
button,input{font:inherit;color:inherit}
[hidden]{display:none!important}
[dir=rtl] .kicker,[dir=rtl] h2{letter-spacing:0}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.wrap{max-width:760px;margin:0 auto;padding:20px 18px 48px}
header{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:16px}
.kicker{font:600 12px/1 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
h1{font-size:clamp(22px,5vw,32px);line-height:1.1;margin-top:8px;letter-spacing:-.01em}
.when{color:var(--muted);margin-top:4px}
.tally{text-align:end;font-variant-numeric:tabular-nums}
.tally b{font-size:34px;line-height:1}
.tally span{color:var(--muted)}
.bar{height:6px;background:var(--line);border-radius:3px;margin-top:14px;overflow:hidden}
.bar i{display:block;height:100%;width:0;background:var(--accent);transition:width .25s}
form{display:flex;gap:10px;margin-top:22px;flex-wrap:wrap}
label{display:block;width:100%;color:var(--muted);font-size:14px}
#code{flex:1 1 260px;min-width:0;background:var(--panel);border:2px solid var(--line);border-radius:12px;padding:16px 18px;font:600 22px/1.2 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.06em;direction:ltr;text-transform:uppercase}
#code:focus{border-color:var(--accent);outline:none}
.btn{background:var(--accent);color:ACCENT_INK;border:0;border-radius:12px;padding:0 24px;min-height:58px;font-weight:700;font-size:18px;cursor:pointer}
.ghost{background:transparent;border:1px solid var(--line);color:var(--ink);border-radius:10px;padding:10px 14px;cursor:pointer;font-size:14px}
.ghost:hover{border-color:var(--muted)}
#cam{margin-top:10px}
video{display:block;width:100%;max-height:320px;object-fit:cover;border-radius:12px;margin-top:12px;background:#000}
.result{margin-top:20px;border-radius:16px;padding:22px;background:var(--panel);border:2px solid var(--line);min-height:120px;position:relative;overflow:hidden}
.result::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:10px;background:var(--tc,transparent)}
.result.is-ok{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 16%,var(--panel))}
.result.is-used{border-color:var(--used);background:color-mix(in srgb,var(--used) 16%,var(--panel))}
.result.is-unknown{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 18%,var(--panel))}
#r-title{font-size:clamp(26px,6vw,40px);font-weight:800;line-height:1.05;letter-spacing:-.01em}
.is-ok #r-title{color:#7ee2a8}.is-used #r-title{color:#ffc272}.is-unknown #r-title{color:#ff8f8a}
#r-name{font-size:22px;font-weight:700;margin-top:8px}
#r-meta{color:var(--muted)}
#r-code{font:500 14px/1.4 ui-monospace,"SF Mono",Menlo,monospace;color:var(--muted);margin-top:4px;direction:ltr;unicode-bidi:isolate}
.result:not([class*=is-]) #r-title{color:var(--muted);font-size:18px;font-weight:500}
h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:28px 0 10px;font-weight:600}
ul{list-style:none}
#recent li,#found li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)}
#recent li{justify-content:flex-start}
.t-time{font:500 13px ui-monospace,"SF Mono",Menlo,monospace;color:var(--muted);flex:none}
.t-meta{display:block;color:var(--muted);font-size:13px}
#found li.is-used b{text-decoration:line-through;color:var(--muted)}
.mini{background:transparent;border:1px solid var(--accent);color:var(--ink);border-radius:8px;padding:6px 12px;cursor:pointer;flex:none}
#q{width:100%;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px 14px}
.tools{display:flex;flex-wrap:wrap;gap:10px;margin-top:28px}
.note{color:var(--muted);font-size:13px;margin-top:14px}
`;

/** One offline HTML page for the door. */
export function renderDoorPage(doc, tickets) {
  const ctx = eventContext(doc);
  const { L, lang } = ctx;
  const typeIds = [...new Set(tickets.map((t) => t.type.id))];
  const types = typeIds.map((id) => tickets.find((t) => t.type.id === id).type);
  const prefix = (doc.prefix || '').toUpperCase();
  const key = createHash('sha256').update(tickets.map((t) => t.flat).join(',')).digest('hex').slice(0, 12);
  const data = {
    key,
    lang,
    prefix,
    labels: L,
    types: types.map((t) => ({ name: t.name, colour: t.colour })),
    tickets: sortForDoor(tickets, lang).map((t) => ({ c: t.flat, i: t.id, d: t.code, n: t.number, p: t.name, t: typeIds.indexOf(t.type.id), s: seatText(t, L, lang) })),
  };
  const accent = types[0]?.colour || '#d7263d';
  const css = DOOR_CSS.replace('ACCENT_INK', inkOn(accent)).replace('ACCENT', accent);
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${ctx.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="ticket-md">
<meta name="robots" content="noindex">
<title>${esc(L.door)} · ${esc(doc.name)}</title>
<style>${css}</style>
</head>
<body>
<div class="wrap">
<header>
<div><p class="kicker">${esc(L.door)}</p><h1 dir="auto">${esc(doc.name)}</h1><p class="when" dir="auto">${esc(ctx.date)} · ${esc(ctx.time)} · ${esc(doc.venue)}</p></div>
<p class="tally"><b id="n-in">0</b> <span>${esc(L.of)} ${tickets.length} ${esc(L.inside)}</span></p>
</header>
<div class="bar" aria-hidden="true"><i id="bar"></i></div>
<form id="form" autocomplete="off">
<label for="code">${esc(L.enter)}</label>
<input id="code" name="code" autofocus autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(tickets[0]?.code || '')}">
<button class="btn" type="submit">${esc(L.check)}</button>
</form>
<button class="ghost" id="cam" type="button" hidden>${esc(L.scan)}</button>
<video id="video" hidden playsinline muted></video>
<section class="result" id="result" aria-live="assertive"><p id="r-title">${esc(L.enter)}</p><p id="r-name"></p><p id="r-meta"></p><p id="r-code"></p></section>
<h2>${esc(L.recent)}</h2>
<ul id="recent"></ul>
<h2><label for="q">${esc(L.search)}</label></h2>
<input id="q" type="search" autocomplete="off">
<ul id="found"></ul>
<div class="tools"><button class="ghost" id="undo" type="button">${esc(L.undo)}</button><button class="ghost" id="export" type="button">${esc(L.exportCsv)}</button><button class="ghost" id="reset" type="button">${esc(L.reset)}</button></div>
<p class="note">${esc(L.storage)}</p>
</div>
<script type="application/json" id="data">${scriptJson(data)}</script>
<script>${DOOR_SCRIPT}</script>
</body>
</html>
`;
}
