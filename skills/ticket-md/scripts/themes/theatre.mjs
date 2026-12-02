// Theatre classic: a box-office card. Pale card tinted by the ticket type,
// an engraved double frame, a centred high-contrast Didone title, and small
// capitals for the facts. Bodoni Moda + EB Garamond.
import { SERIF_FALLBACK } from '../lib/text.mjs';

const DIDONE = `"Bodoni Moda","Didot","Bodoni 72",${SERIF_FALLBACK},serif`;
const BOOK = `"EB Garamond","Garamond","Iowan Old Style",Georgia,${SERIF_FALLBACK},serif`;
const INK = '#1d1b2e';

export default {
  id: 'theatre',
  label: 'Theatre classic',
  mood: 'Box-office card: tinted stock, double engraved frame, Didone title, small capitals.',
  fonts: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..700', 'EB+Garamond:ital,wght@0,400..700;1,400..700'],
  stub: 47,
  qr: 27,
  css: `
.theme-theatre{background:color-mix(in srgb,var(--tc) 13%,#fff);color:${INK};font-family:${BOOK}}
.theme-theatre .tk-main{align-items:center;justify-content:center;text-align:center;padding:calc(var(--k)*5.6mm) calc(var(--k)*8mm) calc(var(--k)*4.6mm);gap:calc(var(--k)*1.1mm)}
.theme-theatre .tk-deco-a{inset:calc(var(--k)*2.2mm);inset-inline-end:calc(var(--k)*1.4mm);border:calc(var(--k)*.55mm) solid var(--tc);outline:calc(var(--k)*.2mm) solid var(--tc);outline-offset:calc(var(--k)*-1.3mm)}
.theme-theatre .tk-deco-b{width:calc(var(--k)*3mm);height:calc(var(--k)*3mm);top:calc(var(--k)*1.4mm);inset-inline-start:calc(var(--k)*1.4mm);background:var(--tc);transform:rotate(45deg);box-shadow:calc((var(--th) - var(--k)*5.8mm) * .7071) calc((var(--th) - var(--k)*5.8mm) * .7071) 0 var(--tc)}
.theme-theatre .tk-head{display:flex;flex-direction:column;align-items:center;gap:.25em}
.theme-theatre .tk-org{font-style:italic;font-size:1em}
.theme-theatre .tk-type{order:3;font-variant-caps:all-small-caps;letter-spacing:.22em;font-size:1.05em;font-weight:600;color:color-mix(in srgb,var(--tc) 70%,${INK})}
.theme-theatre .tk-type span::before,.theme-theatre .tk-type span::after{content:"";display:inline-block;width:2.2em;height:.08em;background:currentColor;vertical-align:.32em;margin:0 .6em}
.theme-theatre .tk-name{font-family:${DIDONE};font-weight:700;font-size:2.55em;line-height:1;letter-spacing:-.005em;font-optical-sizing:auto;text-wrap:balance}
.theme-theatre .tk-sub{font-family:${DIDONE};font-style:italic;font-size:1.12em}
.theme-theatre .tk-facts{justify-content:center;margin-top:calc(var(--k)*2.4mm);column-gap:1.4em;row-gap:.2em;font-size:.98em}
.theme-theatre .f{display:flex;align-items:baseline;gap:.35em}
.theme-theatre .f dt{font-variant-caps:all-small-caps;letter-spacing:.12em;color:color-mix(in srgb,var(--tc) 60%,${INK})}
.theme-theatre .f dd{font-weight:500}
.theme-theatre .f dd small{display:none}
.theme-theatre .tk-holder{font-style:italic;font-size:1.02em}
.theme-theatre .tk-holder-l{font-style:normal;font-variant-caps:all-small-caps;letter-spacing:.12em}
.theme-theatre .tk-holder b{font-weight:600}
.theme-theatre .tk-admit b{font-style:normal;font-variant-caps:all-small-caps;letter-spacing:.3em;font-size:1.1em}
.theme-theatre .tk-terms{font-size:.7em;line-height:1.3;max-width:62ch;opacity:.78}
.theme-theatre .tk-stub{border-inline-start:calc(var(--k)*.35mm) dashed color-mix(in srgb,var(--tc) 70%,${INK});padding:calc(var(--k)*4.4mm) calc(var(--k)*4mm) calc(var(--k)*4mm);gap:calc(var(--k)*1mm)}
.theme-theatre .tk-deco-c{inset:calc(var(--k)*2.2mm);inset-inline-start:calc(var(--k)*1.6mm);border:calc(var(--k)*.2mm) solid var(--tc)}
.theme-theatre .tk-no{font-style:italic;font-size:.94em}
.theme-theatre .tk-no b{font-family:${DIDONE};font-style:normal;font-weight:700;font-size:1.3em}
.theme-theatre .tk-qr{padding:calc(var(--k)*.8mm);background:#fff}
.theme-theatre .tk-code{font-size:.84em;letter-spacing:.1em;font-weight:600}
.theme-theatre .tk-stubinfo{display:flex;flex-direction:column;font-size:.86em}
.theme-theatre .tk-stubinfo span+span{font-family:${DIDONE};font-weight:700;font-size:1.25em}
`,
};
