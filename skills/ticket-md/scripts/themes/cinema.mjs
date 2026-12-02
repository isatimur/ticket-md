// Cinema: a picture-house ticket. Dark film stock with sprocket holes along both
// edges, an art deco marquee title, and a bright roll-ticket stub in the type
// colour. Limelight + Barlow Condensed. Uses more ink than the other themes.
import { SANS_FALLBACK } from '../lib/text.mjs';

const DECO = `"Limelight","Broadway","Copperplate",${SANS_FALLBACK},serif`;
const COND = `"Barlow Condensed","Arial Narrow","Roboto Condensed",${SANS_FALLBACK},sans-serif`;
const FILM = '#191614';
const LIGHT = '#f4ede1';

export default {
  id: 'cinema',
  label: 'Cinema',
  mood: 'Picture-house ticket: dark film stock, sprocket holes, deco marquee title, bright roll stub.',
  fonts: ['Limelight', 'Barlow+Condensed:wght@400;500;600;700'],
  stub: 47,
  qr: 28,
  css: `
.theme-cinema{background:${FILM};color:${LIGHT};font-family:${COND}}
.theme-cinema .tk-main{padding:calc(var(--k)*7.2mm) calc(var(--k)*6.4mm) calc(var(--k)*6.6mm);gap:calc(var(--k)*1.1mm)}
.theme-cinema .tk-deco-a,.theme-cinema .tk-deco-b{inset-inline:calc(var(--k)*1.2mm);height:calc(var(--k)*2.2mm);
  background:linear-gradient(90deg,transparent 0 calc(var(--k)*1mm),rgba(244,237,225,.88) calc(var(--k)*1mm) calc(var(--k)*3.2mm),transparent calc(var(--k)*3.2mm)) 0 0/calc(var(--k)*4.4mm) 100% repeat-x;border-radius:calc(var(--k)*.4mm)}
.theme-cinema .tk-deco-a{top:calc(var(--k)*2.2mm)}
.theme-cinema .tk-deco-b{bottom:calc(var(--k)*2.2mm)}
.theme-cinema .tk-head{display:flex;align-items:baseline;justify-content:space-between;gap:1em;font-size:.9em;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:rgba(244,237,225,.72)}
.theme-cinema .tk-type{flex:none;margin-inline-start:auto;color:var(--tc);font-weight:700}
.theme-cinema .tk-type span::before{content:"★ "}
.theme-cinema .tk-name{font-family:${DECO};font-weight:400;font-size:2.7em;line-height:1;letter-spacing:.01em;color:${LIGHT};text-shadow:0 0 .35em color-mix(in srgb,var(--tc) 45%,transparent)}
.theme-cinema .tk-sub{font-size:1.08em;font-weight:500;letter-spacing:.06em;color:rgba(244,237,225,.82)}
.theme-cinema .tk-facts{margin-top:auto;column-gap:0;row-gap:.3em;border-block:calc(var(--k)*.3mm) solid rgba(244,237,225,.35);padding-block:.35em}
.theme-cinema .f{padding-inline:0 .9em;margin-inline-end:.9em;border-inline-end:calc(var(--k)*.3mm) solid rgba(244,237,225,.25)}
.theme-cinema .f:last-child{border:0}
.theme-cinema .f dt{font-size:.72em;letter-spacing:.2em;text-transform:uppercase;color:var(--tc)}
.theme-cinema .f dd{font-size:1.12em;font-weight:600;letter-spacing:.03em;text-transform:uppercase}
.theme-cinema .f dd small{display:none}
.theme-cinema .f-seat dd,.theme-cinema .f-row dd{font-family:${DECO};font-weight:400;font-size:1.35em;line-height:1}
.theme-cinema .tk-holder{font-size:.98em;letter-spacing:.08em;text-transform:uppercase}
.theme-cinema .tk-holder-l{color:rgba(244,237,225,.6)}
.theme-cinema .tk-holder b{font-weight:600}
.theme-cinema .tk-admit b{font-family:${DECO};font-weight:400;letter-spacing:.14em}
.theme-cinema .tk-terms{font-size:.72em;line-height:1.25;color:rgba(244,237,225,.6);letter-spacing:.02em}
.theme-cinema .tk-stub{background:var(--tc);color:var(--tc-ink);border-inline-start:calc(var(--k)*.55mm) dashed ${FILM};padding:calc(var(--k)*3.2mm);gap:calc(var(--k)*1.1mm)}
.theme-cinema .tk-deco-c{inset:calc(var(--k)*1.6mm);border:calc(var(--k)*.3mm) solid currentColor;border-radius:calc(var(--k)*1.2mm);opacity:.5}
.theme-cinema .tk-no{font-size:.86em;letter-spacing:.2em;text-transform:uppercase;font-weight:600}
.theme-cinema .tk-no b{font-family:${DECO};font-weight:400;font-size:1.45em;letter-spacing:.04em}
.theme-cinema .tk-qr{padding:calc(var(--k)*.9mm);background:#fff;border-radius:calc(var(--k)*.8mm)}
.theme-cinema .tk-code{font-weight:700;font-size:.98em;letter-spacing:.08em}
.theme-cinema .tk-stubinfo{display:flex;flex-direction:column;font-size:.86em;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
`,
};
