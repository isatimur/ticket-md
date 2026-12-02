// The QR encoder (from menu-md) is checked against an independent decoder,
// jsQR (a dev dependency), on real ticket codes and on the rendered tickets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrMatrix, qrSvg } from '../skills/ticket-md/scripts/lib/qr.mjs';
import { buildTickets } from '../skills/ticket-md/scripts/lib/build.mjs';

let jsQR = null;
try {
  jsQR = (await import('jsqr')).default;
} catch {
  /* jsqr not installed: the decode tests skip */
}

function decode(matrix, scale = 4) {
  const quiet = 4;
  const n = (matrix.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }));
  return jsQR(px, n, n);
}

const SAMPLES = [
  'https://x.co',
  'NTQ-GETW-DTPY-7WS4',
  'GETW-DTPY',
  'Café · ticket · 日本語',
  `https://tickets.example/${'a'.repeat(120)}`,
  `https://tickets.example/${'b'.repeat(187)}`,
];

for (const text of SAMPLES) {
  test(`QR decodes back to the same text (${text.length} chars)`, { skip: !jsQR && 'jsqr not installed' }, () => {
    const result = decode(qrMatrix(text));
    assert.ok(result, 'decoder found no QR code');
    assert.equal(result.data, text);
  });
}

test('every ticket code in a run of 200 decodes back to itself', { skip: !jsQR && 'jsqr not installed' }, () => {
  const doc = { types: [{ id: 'ga', name: 'GA' }], prefix: 'TST' };
  const { tickets } = buildTickets(doc, { people: null, count: 200 }, { seed: 'qr-run', secret: 'qr-secret' });
  for (const t of tickets) assert.equal(decode(qrMatrix(t.code), 3)?.data, t.code, t.code);
});

test('QR picks the smallest version that fits', () => {
  assert.equal(qrMatrix('https://x.co').length, 21); // version 1
  assert.equal(qrMatrix('NTQ-GETW-DTPY-7WS4').length, 25); // a full ticket code fits version 2
  assert.equal(qrMatrix(`https://tickets.example/${'b'.repeat(187)}`).length, 57); // version 10
});

test('QR rejects text longer than version 10 holds', () => {
  assert.throws(() => qrMatrix('x'.repeat(214)), /too long/);
});

test('QR SVG has a quiet zone and a white tile', () => {
  const svg = qrSvg('https://x.co');
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('fill="#fff"'));
});
