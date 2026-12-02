// Conference pass: a lanyard badge laid on its side. A colour band carries the
// ticket type, the holder's name is the biggest thing on the pass, and the facts
// sit in a ruled grid. Schibsted Grotesk + JetBrains Mono.
import { SANS_FALLBACK } from '../lib/text.mjs';

const SANS = `"Schibsted Grotesk","Helvetica Neue",Arial,${SANS_FALLBACK},sans-serif`;
const MONO = `"JetBrains Mono",ui-monospace,Menlo,Consolas,${SANS_FALLBACK},monospace`;
const INK = '#14161a';

export default {
  id: 'conference',
  label: 'Conference pass',
  mood: 'Badge on its side: colour band with the pass type, big holder name, ruled fact grid.',
  fonts: ['Schibsted+Grotesk:wght@400;500;700;900', 'JetBrains+Mono:wght@400;600'],
  stub: 46,
  qr: 30,
  css: `
.theme-conference{background:#fff;color:${INK};font-family:${SANS};box-shadow:inset 0 0 0 calc(var(--k)*.25mm) #c9ccd1}
.theme-conference .tk-main{padding:calc(var(--k)*4.4mm) calc(var(--k)*6mm) calc(var(--k)*3.8mm);padding-inline-start:calc(var(--k)*17mm);gap:calc(var(--k)*1.2mm)}
.theme-conference .tk-deco-a{inset-block:0;inset-inline-start:0;width:calc(var(--k)*11mm);background:var(--tc)}
.theme-conference .tk-deco-b{inset-block:0;inset-inline-start:calc(var(--k)*11mm);width:calc(var(--k)*1.2mm);background:repeating-linear-gradient(to bottom,var(--tc) 0 calc(var(--k)*1.2mm),transparent calc(var(--k)*1.2mm) calc(var(--k)*2.4mm))}
.theme-conference .tk-head{order:1;display:flex;gap:1em;align-items:baseline;font-family:${MONO};font-size:.74em;letter-spacing:.06em;text-transform:uppercase;color:#5b6068}
.theme-conference .tk-type{position:absolute;inset-block:0;inset-inline-start:0;width:calc(var(--k)*11mm);display:flex;align-items:center;justify-content:center;overflow:hidden}
.theme-conference .tk-type span{writing-mode:vertical-rl;transform:rotate(180deg);color:var(--tc-ink);font-family:${SANS};font-weight:900;font-size:1.25em;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;max-height:100%;overflow:hidden;text-overflow:ellipsis}
.theme-conference .tk-name{order:2;font-weight:700;font-size:1.1em;letter-spacing:.01em;text-transform:uppercase}
.theme-conference .tk-sub{order:3;font-size:.86em;color:#5b6068}
.theme-conference .tk-holder{order:4;margin-top:auto}
.theme-conference .tk-holder-l{display:block;font-family:${MONO};font-size:.66em;letter-spacing:.12em;text-transform:uppercase;color:#5b6068}
.theme-conference .tk-holder b{display:block;font-weight:900;font-size:2.75em;line-height:.98;letter-spacing:-.025em}
.theme-conference .tk-admit b{font-size:2.3em}
.theme-conference .tk-facts{order:5;margin-top:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(18%,1fr));border-top:calc(var(--k)*.5mm) solid ${INK}}
.theme-conference .f{padding:.35em .6em 0 0;border-inline-end:calc(var(--k)*.2mm) solid #d5d8dc;margin-inline-end:.6em}
.theme-conference .f:last-child{border:0}
.theme-conference .f dt{font-family:${MONO};font-size:.62em;letter-spacing:.1em;text-transform:uppercase;color:#5b6068}
.theme-conference .f dd{font-weight:500;font-size:.9em;line-height:1.2}
.theme-conference .f dd small{color:#5b6068;font-size:.84em}
.theme-conference .tk-terms{order:6;font-size:.62em;color:#5b6068;line-height:1.3}
.theme-conference .tk-stub{background:#f2f3f1;border-inline-start:calc(var(--k)*.4mm) dashed #8d9299;padding:calc(var(--k)*3mm);gap:calc(var(--k)*1.2mm)}
.theme-conference .tk-deco-c{top:0;inset-inline:0;height:calc(var(--k)*1.6mm);background:var(--tc)}
.theme-conference .tk-no{font-family:${MONO};font-size:.72em;letter-spacing:.08em;text-transform:uppercase;color:#5b6068}
.theme-conference .tk-no b{color:${INK};font-weight:600}
.theme-conference .tk-code{font-family:${MONO};font-weight:600;font-size:.84em}
.theme-conference .tk-stubinfo{display:flex;flex-direction:column;font-size:.74em;color:#5b6068}
`,
};
