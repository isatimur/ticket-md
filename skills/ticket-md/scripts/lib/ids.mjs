// Ticket codes.
//
// A ticket code looks like  PRE-4F9Q-2MXH-8RTA
//   PRE        optional prefix from the event file (letters and digits)
//   4F9Q-2MXH  the ticket ID: 8 characters from SHA-256(seed, ticket number)
//   8RTA       the check code: 4 characters of HMAC-SHA256(secret, PRE4F9Q2MXH)
//
// The same seed gives the same IDs, so you can reprint a lost ticket.
// The check code lets a door app that knows the secret tell an issued code
// from a made-up one. It does NOT stop anyone from copying a ticket: a copy
// carries a valid code too. Only the check-in list (each code used once) does that.
//
// All parts use Crockford base 32 (no I, L, O or U), so codes are easy to read
// aloud and type. Typed codes are normalised: O reads as 0, I and L as 1.

import { createHash, createHmac, randomBytes } from 'node:crypto';

export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ID_LEN = 8;
const CHECK_LEN = 4;

/** Encode bytes as Crockford base 32 and keep the first `len` characters. */
export function base32(bytes, len) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5 && out.length < len) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
    if (out.length >= len) break;
  }
  return out;
}

/** Uppercase, drop spaces and dashes, read O as 0 and I or L as 1. */
export function normalise(code) {
  return String(code ?? '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
}

/** A fresh random seed for users who did not give one. */
export function newSeed() {
  return base32(randomBytes(10), 16).toLowerCase();
}

/** The 8-character ID of ticket number n (1-based) for this seed. */
export function ticketId(seed, n) {
  return base32(createHash('sha256').update(`ticket-md:${seed}:${n}`).digest(), ID_LEN);
}

/** The 4-character check code for a prefix and ID. */
export function checkCode(secret, prefix, id) {
  return base32(createHmac('sha256', String(secret)).update(normalise(`${prefix || ''}${id}`)).digest(), CHECK_LEN);
}

/** Join the parts into the printed code: PRE-XXXX-XXXX-CCCC. */
export function formatCode(prefix, id, check) {
  return [prefix, id.slice(0, 4), id.slice(4), check].filter(Boolean).join('-');
}

/**
 * Check a typed or scanned code against the secret.
 * Returns { ok, reason, prefix, id } without needing the ticket list.
 */
export function verifyCode(code, secret, prefix = '') {
  const flat = normalise(code);
  // Without a prefix, whatever comes before the last 12 characters is the prefix.
  const pre = prefix ? normalise(prefix) : flat.slice(0, Math.max(0, flat.length - ID_LEN - CHECK_LEN));
  if (pre && !flat.startsWith(pre)) return { ok: false, reason: `the code does not start with the event prefix ${pre}` };
  const rest = flat.slice(pre.length);
  if (rest.length !== ID_LEN + CHECK_LEN) {
    return { ok: false, reason: `expected ${ID_LEN + CHECK_LEN} characters after the prefix, found ${rest.length}` };
  }
  const id = rest.slice(0, ID_LEN);
  const want = checkCode(secret, pre, id);
  return want === rest.slice(ID_LEN) ? { ok: true, prefix: pre, id } : { ok: false, reason: 'the check code does not match this secret', prefix: pre, id };
}
