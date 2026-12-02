// Text helpers: HTML escaping, text direction, and fonts for non-Latin scripts.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/** JSON that is safe inside a <script> element. */
export function scriptJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const SCRIPTS = [
  [/[\p{Script=Arabic}]/u, ['Noto+Kufi+Arabic:wght@400;600;800', 'Noto+Naskh+Arabic:wght@400;700']],
  [/[\p{Script=Hebrew}]/u, ['Noto+Sans+Hebrew:wght@400;700']],
  [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, ['Noto+Sans+JP:wght@400;700;900', 'Noto+Serif+JP:wght@400;700;900']],
  [/[\p{Script=Hangul}]/u, ['Noto+Sans+KR:wght@400;700;900']],
  [/[\p{Script=Devanagari}]/u, ['Noto+Sans+Devanagari:wght@400;700']],
  [/[\p{Script=Thai}]/u, ['Noto+Sans+Thai:wght@400;700']],
];

/** Google Fonts families needed for the scripts that appear in the text. */
export function scriptFonts(text) {
  const s = String(text ?? '');
  return SCRIPTS.filter(([re]) => re.test(s)).flatMap(([, f]) => f);
}

/** Font stacks for non-Latin scripts, appended to every theme's stacks. */
export const SANS_FALLBACK = '"Noto Kufi Arabic","Noto Sans Hebrew","Noto Sans JP","Noto Sans KR","Hiragino Sans","Yu Gothic","Noto Sans Devanagari","Noto Sans Thai"';
export const SERIF_FALLBACK = '"Noto Naskh Arabic","Noto Sans Hebrew","Noto Serif JP","Hiragino Mincho ProN","Yu Mincho","Noto Sans KR","Noto Sans Devanagari","Noto Sans Thai"';
