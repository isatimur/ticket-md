// Dates, times and prices in the event's language and time zone.
// The event file gives the wall-clock date and time at the venue, plus an IANA
// time zone such as "Europe/London". We print that wall time with the zone's
// short name for that date (BST in summer, GMT in winter).

/** True when Intl knows this IANA time zone. */
export function isTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Offset of a time zone from UTC at an instant, in minutes. */
function offsetAt(tz, ms) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return Math.round((asUtc - ms) / 60000);
}

/** The instant for a wall-clock date and time in a time zone. */
export function wallToInstant(date, time, tz) {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = (time || '00:00').split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ms = guess - offsetAt(tz, guess) * 60000;
  ms = guess - offsetAt(tz, ms) * 60000;
  return new Date(ms);
}

/** "Fri 14 May 2027" in the event language. */
export function formatDate(date, lang) {
  const [y, mo, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, mo - 1, d, 12)));
}

/** Short date for a stub: "14 May". */
export function formatShortDate(date, lang) {
  const [y, mo, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, mo - 1, d, 12)));
}

/** "20:00 BST" in the event language, at the venue. */
export function formatTime(date, time, tz, lang, withZone = true) {
  const at = wallToInstant(date, time, tz);
  const clock = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(at);
  if (!withZone) return clock;
  return `${clock} ${zoneName(at, tz, lang)}`;
}

/** The zone's short name, such as BST or EDT. Falls back to "GMT+1" style. */
export function zoneName(at, tz, lang) {
  const name = (locale) =>
    new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'short' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value || '';
  const own = name(lang);
  if (!/^(GMT|UTC)[+-]/.test(own)) return own;
  for (const locale of ['en-GB', 'en-US']) {
    const n = name(locale);
    if (!/^(GMT|UTC)[+-]/.test(n)) return n;
  }
  return own;
}

/** "£25.00", "¥3,000", or the "free" label for 0. */
export function formatPrice(amount, currency, lang, freeLabel) {
  if (amount === 0) return freeLabel;
  if (amount === undefined || amount === null) return '';
  return new Intl.NumberFormat(lang, { style: 'currency', currency }).format(amount);
}

/** "001" style ticket numbers, wide enough for the whole run. */
export function padNumber(n, total) {
  return String(n).padStart(Math.max(3, String(total).length), '0');
}
