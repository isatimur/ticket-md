// Concert stub: a gig ticket from a print shop. The ticket type colour floods
// the main part, a halftone sun sits behind a huge condensed headline, and the
// stub is plain white with the number set big. Anton + IBM Plex Mono.
import { SANS_FALLBACK } from '../lib/text.mjs';

const MONO = `"IBM Plex Mono",ui-monospace,Menlo,Consolas,${SANS_FALLBACK},monospace`;
const DISPLAY = `"Anton","Impact","Haettenschweiler","Arial Narrow",${SANS_FALLBACK},sans-serif`;

export default {
  id: 'concert',
  label: 'Concert stub',
  mood: 'Gig ticket: colour-flooded stock, halftone sun, huge condensed headline, mono details.',
  fonts: ['Anton', 'IBM+Plex+Mono:wght@400;500;700'],
  stub: 46,
  qr: 29,
  css: `
.theme-concert{background:var(--tc);color:var(--tc-ink);font-family:${MONO}}
.theme-concert .tk-main{padding:calc(var(--k)*4.6mm) calc(var(--k)*6mm) calc(var(--k)*4mm);gap:calc(var(--k)*1.6mm)}
.theme-concert .tk-deco-a{width:calc(var(--k)*74mm);height:calc(var(--k)*74mm);border-radius:50%;inset-inline-end:calc(var(--k)*-16mm);top:calc(var(--k)*-22mm);
  background-image:radial-gradient(circle,currentColor 30%,transparent 33%);background-size:calc(var(--k)*2.1mm) calc(var(--k)*2.1mm);opacity:.16}
.theme-concert .tk-deco-b{inset-inline-start:0;inset-block:0;width:calc(var(--k)*1.6mm);background:repeating-linear-gradient(to bottom,currentColor 0 calc(var(--k)*2.2mm),transparent calc(var(--k)*2.2mm) calc(var(--k)*3.4mm));opacity:.85}
.theme-concert .tk-head{position:relative;display:flex;justify-content:space-between;align-items:center;gap:1em;font-size:.86em;font-weight:500;letter-spacing:.12em;text-transform:uppercase}
.theme-concert .tk-type{flex:none;margin-inline-start:auto}
.theme-concert .tk-type span{display:inline-block;background:var(--tc-ink);color:var(--tc);padding:.32em .7em .28em;font-weight:700;letter-spacing:.1em}
.theme-concert .tk-name{position:relative;font-family:${DISPLAY};font-weight:400;font-size:3.9em;line-height:.9;text-transform:uppercase;letter-spacing:.005em;margin-top:calc(var(--k)*.6mm)}
.theme-concert .tk-sub{position:relative;font-size:.98em;font-weight:500;letter-spacing:.06em;text-transform:uppercase}
.theme-concert .tk-facts{position:relative;margin-top:auto;border-top:calc(var(--k)*.45mm) solid currentColor;padding-top:calc(var(--k)*1.5mm);column-gap:1.5em;row-gap:.35em}
.theme-concert .f dt{font-size:.72em;letter-spacing:.14em;text-transform:uppercase;opacity:.78}
.theme-concert .f dd{font-weight:700;font-size:.98em}
.theme-concert .f dd small{font-weight:400;font-size:.82em}
.theme-concert .f-section dd,.theme-concert .f-row dd,.theme-concert .f-seat dd{font-family:${DISPLAY};font-weight:400;font-size:1.5em;line-height:1}
.theme-concert .tk-holder{position:relative;font-size:.92em;text-transform:uppercase;letter-spacing:.08em}
.theme-concert .tk-holder-l{opacity:.75}
.theme-concert .tk-holder b{font-weight:700}
.theme-concert .tk-terms{position:relative;font-size:.66em;line-height:1.3;opacity:.82}
.theme-concert .tk-stub{background:#fff;color:#141414;border-inline-start:calc(var(--k)*.5mm) dashed #141414;padding:calc(var(--k)*3mm) calc(var(--k)*3mm);gap:calc(var(--k)*1.3mm)}
.theme-concert .tk-no{display:flex;align-items:baseline;gap:.4em;font-size:.78em;letter-spacing:.14em;text-transform:uppercase}
.theme-concert .tk-no b{font-family:${DISPLAY};font-weight:400;font-size:2.1em;letter-spacing:.02em;line-height:1}
.theme-concert .tk-code{font-weight:700;font-size:.88em;letter-spacing:.06em}
.theme-concert .tk-stubinfo{display:flex;flex-direction:column;font-size:.74em;letter-spacing:.06em;text-transform:uppercase}
.theme-concert .tk-stubinfo span+span{font-weight:700}
`,
};
