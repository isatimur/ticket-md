// Validate an event document and its attendee list. Zero dependencies: this
// mirrors schema/ticket-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, PER_PAGE } from './papers.mjs';
import { charCount } from './text.mjs';
import { isTimeZone } from './format.mjs';
import { LABEL_KEYS } from './labels.mjs';

export const LIMITS = { name: 90, subtitle: 90, organiser: 60, venue: 80, address: 120, terms: 240, seed: 64 };
export const ATTENDEE_LIMITS = { name: 60, section: 16, row: 8, seat: 8 };
export const TYPE_LIMITS = { id: 24, name: 32 };
export const MAX_TICKETS = 5000;
export const MAX_TYPES = 8;
export const REQUIRED = ['name', 'date', 'time', 'timezone', 'venue', 'types'];
const FIELDS = ['$schema', 'name', 'subtitle', 'organiser', 'date', 'time', 'doors', 'timezone', 'venue', 'address', 'currency', 'types', 'terms', 'attendees', 'count', 'seed', 'prefix', 'theme', 'paper', 'perPage', 'lang', 'labels'];
const TYPE_FIELDS = ['id', 'name', 'price', 'colour'];
const ATTENDEE_FIELDS = ['name', 'type', 'section', 'row', 'seat'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOUR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const TYPE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PREFIX = /^[A-Za-z0-9]{1,6}$/;
const CURRENCY = /^[A-Z]{3}$/;

const isText = (v) => typeof v === 'string' && v.trim() !== '';

function realDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Check an event document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  if ('secret' in doc) errors.push('"secret" must not live in the event file, which you may share. Pass it with --secret or the TICKET_MD_SECRET environment variable.');
  for (const key of Object.keys(doc)) {
    if (key !== 'secret' && !FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of REQUIRED.filter((k) => k !== 'types')) {
    if (!isText(doc[key])) errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of ['$schema', 'subtitle', 'organiser', 'doors', 'address', 'currency', 'terms', 'seed', 'prefix', 'theme', 'paper', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  if (isText(doc.date) && (!DATE.test(doc.date) || !realDate(doc.date))) errors.push(`"date" is "${doc.date}"; write it as YYYY-MM-DD, for example "2027-05-14"`);
  for (const key of ['time', 'doors']) {
    if (typeof doc[key] === 'string' && !TIME.test(doc[key])) errors.push(`"${key}" is "${doc[key]}"; write it as 24-hour HH:MM, for example "19:30"`);
  }
  if (isText(doc.timezone) && !isTimeZone(doc.timezone)) errors.push(`"timezone" is "${doc.timezone}"; use an IANA name such as "Europe/London", "Asia/Tokyo" or "America/New_York"`);
  if (typeof doc.currency === 'string' && !CURRENCY.test(doc.currency)) errors.push(`"currency" is "${doc.currency}"; use a three-letter ISO 4217 code such as "GBP", "EUR" or "JPY"`);
  if (typeof doc.prefix === 'string' && !PREFIX.test(doc.prefix)) errors.push(`"prefix" is "${doc.prefix}"; use 1 to 6 letters or digits, such as "NTQ"`);
  if (typeof doc.seed === 'string' && charCount(doc.seed) < 6) errors.push('"seed" is too short; use at least 6 characters, or leave it out and the CLI makes one');
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (doc.perPage !== undefined && !PER_PAGE.includes(doc.perPage)) errors.push(`"perPage" is ${JSON.stringify(doc.perPage)}; use 3, 4 or 5`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "ja" or "ar"`);

  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must be an object such as { "admit": "Entry for one" }');
    else {
      for (const [k, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(k)) errors.push(`labels: unknown label "${k}" (known: ${LABEL_KEYS.join(', ')})`);
        else if (typeof v !== 'string' || charCount(v) > 80) errors.push(`labels.${k} must be text of at most 80 characters`);
      }
    }
  }

  // Ticket types.
  const types = doc.types;
  if (!Array.isArray(types) || types.length === 0) errors.push('"types" is required: a list such as [{ "id": "ga", "name": "General admission", "price": 25 }]');
  else {
    if (types.length > MAX_TYPES) errors.push(`"types" has ${types.length} entries; the limit is ${MAX_TYPES}`);
    const seen = new Set();
    types.forEach((t, i) => {
      const at = `types[${i}]`;
      if (!t || typeof t !== 'object' || Array.isArray(t)) return void errors.push(`${at} must be an object`);
      for (const key of Object.keys(t)) if (!TYPE_FIELDS.includes(key)) errors.push(`${at}: unknown field "${key}" (allowed: ${TYPE_FIELDS.join(', ')})`);
      if (!isText(t.id) || !TYPE_ID.test(t.id)) errors.push(`${at}.id must be short lowercase text such as "ga" or "front-row"`);
      else if (seen.has(t.id)) errors.push(`${at}.id "${t.id}" is used twice`);
      else seen.add(t.id);
      if (!isText(t.name)) errors.push(`${at}.name is required, such as "General admission"`);
      for (const [key, max] of Object.entries(TYPE_LIMITS)) if (typeof t[key] === 'string' && charCount(t[key]) > max) errors.push(`${at}.${key} has ${charCount(t[key])} characters; the limit is ${max}`);
      if (t.price !== undefined && (typeof t.price !== 'number' || !Number.isFinite(t.price) || t.price < 0)) errors.push(`${at}.price must be a number of 0 or more (0 prints as free)`);
      if (typeof t.price === 'number' && t.price > 0 && !doc.currency) errors.push(`${at} has a price but the event has no "currency"; add one such as "GBP"`);
      if (t.colour !== undefined && (typeof t.colour !== 'string' || !COLOUR.test(t.colour))) errors.push(`${at}.colour is ${JSON.stringify(t.colour)}; use a hex colour such as "#d7263d"`);
    });
  }

  // Who gets a ticket.
  const hasList = doc.attendees !== undefined;
  const hasCount = doc.count !== undefined;
  if (hasList && hasCount) errors.push('use "attendees" or "count", not both');
  if (hasList && typeof doc.attendees !== 'string' && !Array.isArray(doc.attendees)) errors.push('"attendees" must be a list of people or the path of a CSV file');
  if (hasCount) {
    const c = doc.count;
    const ids = Array.isArray(types) ? types.map((t) => t && t.id) : [];
    if (Number.isInteger(c)) {
      if (c < 1 || c > MAX_TICKETS) errors.push(`"count" is ${c}; use 1 to ${MAX_TICKETS}`);
    } else if (c && typeof c === 'object' && !Array.isArray(c)) {
      let sum = 0;
      for (const [k, v] of Object.entries(c)) {
        if (!ids.includes(k)) errors.push(`count: "${k}" is not a ticket type id (types: ${ids.join(', ')})`);
        if (!Number.isInteger(v) || v < 0) errors.push(`count.${k} must be a whole number of 0 or more`);
        else sum += v;
      }
      if (sum < 1 || sum > MAX_TICKETS) errors.push(`"count" adds up to ${sum}; use 1 to ${MAX_TICKETS} tickets`);
    } else errors.push('"count" must be a whole number, or an object such as { "ga": 100, "vip": 20 }');
  }
  return { errors, warnings };
}

/** Find a ticket type by id or by name, ignoring case. */
export function findType(types, key) {
  const k = String(key ?? '').trim().toLowerCase();
  return types.find((t) => t.id === k) || types.find((t) => t.name.trim().toLowerCase() === k);
}

/** Check the people who get a named ticket. Returns { errors, warnings }. */
export function validateAttendees(list, types, { source = 'attendees', strict = true } = {}) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(list) || list.length === 0) return { errors: [`${source}: the list is empty; add at least one person`], warnings };
  if (list.length > MAX_TICKETS) errors.push(`${source}: ${list.length} people; the limit is ${MAX_TICKETS}`);
  list.forEach((p, i) => {
    const at = `${source} row ${i + 1}`;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return void errors.push(`${at} must be an object with a "name"`);
    if (!isText(p.name)) errors.push(`${at}: "name" is empty`);
    for (const key of Object.keys(p)) if (strict && !ATTENDEE_FIELDS.includes(key)) errors.push(`${at}: unknown field "${key}" (allowed: ${ATTENDEE_FIELDS.join(", ")})`);
    for (const [key, max] of Object.entries(ATTENDEE_LIMITS)) {
      if (p[key] !== undefined && typeof p[key] !== 'string' && typeof p[key] !== 'number') errors.push(`${at}: "${key}" must be text`);
      else if (p[key] !== undefined && charCount(p[key]) > max) errors.push(`${at}: "${key}" has ${charCount(p[key])} characters; the limit is ${max}`);
    }
    if (Array.isArray(types) && types.length) {
      if (p.type !== undefined && String(p.type).trim() !== '') {
        if (!findType(types, p.type)) errors.push(`${at}: type "${p.type}" is not one of: ${types.map((t) => t.id).join(', ')}`);
      } else if (types.length > 1) warnings.push(`${at}: no type; using "${types[0].id}"`);
    }
  });
  return { errors, warnings };
}
