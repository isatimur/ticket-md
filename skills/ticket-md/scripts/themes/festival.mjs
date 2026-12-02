// Festival wristband: a woven band in the ticket type colour, fading to sun
// yellow, with a row of size holes and a white snap tab that carries the code.
// Unbounded + Red Hat Mono.
import { SANS_FALLBACK } from '../lib/text.mjs';

const WIDE = `"Unbounded","Arial Black",${SANS_FALLBACK},sans-serif`;
const MONO = `"Red Hat Mono",ui-monospace,Menlo,Consolas,${SANS_FALLBACK},monospace`;

export default {
  id: 'festival',
  label: 'Festival wristband',
  mood: 'Woven wristband: colour fade, size holes, wide rounded display type, white snap tab.',
  fonts: ['Unbounded:wght@400;600;800', 'Red+Hat+Mono:wght@400;500;700'],
  stub: 46,
  qr: 29,
  css: `
.theme-festival{border-radius:calc(var(--k)*5mm);color:var(--tc-ink);font-family:${MONO};
  background:repeating-linear-gradient(45deg,rgba(255,255,255,.08) 0 calc(var(--k)*.5mm),transparent calc(var(--k)*.5mm) calc(var(--k)*1.1mm)),
    repeating-linear-gradient(-45deg,rgba(0,0,0,.07) 0 calc(var(--k)*.5mm),transparent calc(var(--k)*.5mm) calc(var(--k)*1.1mm)),
    linear-gradient(100deg,var(--tc) 30%,color-mix(in oklab,var(--tc) 55%,#ffc93c) 100%)}
.theme-festival .tk-main{padding:calc(var(--k)*4.4mm) calc(var(--k)*5.6mm) calc(var(--k)*4mm);padding-inline-start:calc(var(--k)*11mm);gap:calc(var(--k)*1.4mm)}
.theme-festival .tk-deco-a{inset-inline-start:calc(var(--k)*3.6mm);inset-block:calc(var(--k)*5mm);width:calc(var(--k)*3mm);
  background:radial-gradient(circle,#fff 0 46%,rgba(0,0,0,.28) 50% 58%,transparent 62%) center top/calc(var(--k)*3mm) calc(var(--k)*6.2mm);background-repeat:no-repeat round}
.theme-festival .tk-deco-b{inset-inline:calc(var(--k)*11mm) 0;bottom:calc(var(--k)*1.6mm);height:calc(var(--k)*.35mm);background:repeating-linear-gradient(90deg,currentColor 0 calc(var(--k)*1.2mm),transparent calc(var(--k)*1.2mm) calc(var(--k)*2.4mm));opacity:.45}
.theme-festival .tk-head{display:flex;align-items:center;justify-content:space-between;gap:1em;font-size:.8em;font-weight:500;letter-spacing:.1em;text-transform:uppercase}
.theme-festival .tk-type{flex:none;margin-inline-start:auto}
.theme-festival .tk-type span{display:inline-block;border:calc(var(--k)*.4mm) solid currentColor;border-radius:99em;padding:.3em .9em .25em;font-family:${WIDE};font-weight:600;letter-spacing:.06em}
.theme-festival .tk-name{font-family:${WIDE};font-weight:800;font-size:3em;line-height:.98;letter-spacing:-.02em;text-transform:uppercase}
.theme-festival .tk-sub{font-size:.94em;font-weight:500}
.theme-festival .tk-facts{margin-top:auto;column-gap:.5em;row-gap:.4em}
.theme-festival .f{background:rgba(255,255,255,.2);border-radius:calc(var(--k)*1.6mm);padding:.3em .65em .35em}
.theme-festival .f dt{font-size:.68em;letter-spacing:.12em;text-transform:uppercase;opacity:.85}
.theme-festival .f dd{font-weight:700;font-size:.92em}
.theme-festival .f dd small{display:none}
.theme-festival .tk-holder{font-family:${WIDE};font-size:.95em;font-weight:600}
.theme-festival .tk-holder-l{font-family:${MONO};font-weight:400;font-size:.8em;text-transform:uppercase;letter-spacing:.1em;opacity:.85}
.theme-festival .tk-terms{font-size:.64em;line-height:1.3;opacity:.85}
.theme-festival .tk-stub{background:color-mix(in srgb,var(--tc) 9%,#fff);color:#151515;border-start-end-radius:calc(var(--k)*5mm);border-end-end-radius:calc(var(--k)*5mm);border:calc(var(--k)*.5mm) solid var(--tc);border-inline-start:calc(var(--k)*.5mm) dashed rgba(0,0,0,.55);padding:calc(var(--k)*3mm);gap:calc(var(--k)*1.2mm)}
.theme-festival .tk-deco-c{width:calc(var(--k)*3.6mm);height:calc(var(--k)*3.6mm);border-radius:50%;top:50%;inset-inline-end:calc(var(--k)*1.8mm);margin-top:calc(var(--k)*-1.8mm);background:radial-gradient(circle,#fff 0 30%,var(--tc) 34% 100%);box-shadow:inset 0 0 0 calc(var(--k)*.3mm) rgba(0,0,0,.25)}
.theme-festival .tk-no{font-size:.76em;letter-spacing:.1em;text-transform:uppercase}
.theme-festival .tk-no b{font-family:${WIDE};font-weight:800;font-size:1.5em;letter-spacing:0}
.theme-festival .tk-code{font-weight:700;font-size:.86em;letter-spacing:.05em}
.theme-festival .tk-stubinfo{display:flex;flex-direction:column;font-size:.72em;text-transform:uppercase;letter-spacing:.06em}
`,
};
