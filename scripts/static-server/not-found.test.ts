import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { nearestNotFound } from './not-found.ts';

const root = mkdtempSync(path.join(tmpdir(), 'not-found-'));
mkdirSync(path.join(root, 'ar'));
mkdirSync(path.join(root, 'plain'));
writeFileSync(path.join(root, '404.html'), '');
writeFileSync(path.join(root, 'ar', '404.html'), '');
afterAll(() => {
  rmSync(root, { recursive: true });
});

test.each([
  ['/nothing/', '404.html'],
  ['/ar/nothing/at/all', 'ar/404.html'],
  ['/ar/', 'ar/404.html'],
  ['/plain/nothing/', '404.html'],
  ['/../outside', '404.html'],
])('%s shows the nearest page, as the host does', (address, expected) => {
  expect(nearestNotFound(root, address)).toBe(path.join(root, expected));
});

test('a site without one shows none', () => {
  expect(nearestNotFound(path.join(root, 'plain'), '/x/')).toBeUndefined();
});
