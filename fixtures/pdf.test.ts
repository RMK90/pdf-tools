import { expect, test } from 'vitest';
import { collect, generatePdf } from './pdf.ts';

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');

test('the same input gives the same file', () => {
  const options = { kind: 'mixed', pages: 3, bytes: 50_000 } as const;
  expect(collect(generatePdf(options))).toEqual(collect(generatePdf(options)));
});

test.each([
  { kind: 'images', pages: 2, bytes: 1_000_000 },
  { kind: 'mixed', pages: 40, bytes: 3_000_000 },
] as const)('reaches the target size: %j', (options) => {
  const { length } = collect(generatePdf(options));
  expect(Math.abs(length - options.bytes) / options.bytes).toBeLessThan(0.02);
});

test('every cross-reference entry points at its object', () => {
  const file = text(collect(generatePdf({ kind: 'mixed', pages: 3, bytes: 20_000 })));
  const start = Number(/startxref\n(\d+)\n%%EOF/.exec(file)?.[1]);
  const [, count = '', entries = ''] =
    /^xref\n0 (\d+)\n([\s\S]*?)trailer/.exec(file.slice(start)) ?? [];
  const offsets = entries.match(/\d{10} \d{5} n/g) ?? [];
  expect(offsets).toHaveLength(Number(count) - 1);
  for (const [index, entry] of offsets.entries()) {
    expect(file.slice(parseInt(entry, 10)).startsWith(`${String(index + 1)} 0 obj\n`)).toBe(true);
  }
});
