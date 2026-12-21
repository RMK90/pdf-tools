import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { measurePages } from './measure.ts';

let dist: string;
beforeEach(() => {
  dist = mkdtempSync(path.join(tmpdir(), 'budget-'));
});
afterEach(() => {
  rmSync(dist, { recursive: true });
});

const write = (file: string, text: string) => {
  mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
  writeFileSync(path.join(dist, file), text);
};
const filler = (bytes: number) => `/*${randomBytes(bytes).toString('hex')}*/`;
const gz = (text: string) => gzipSync(text).length;

test('a page without scripts costs nothing, and JSON-LD is not JavaScript', () => {
  write('ar/أداة/index.html', '<script type="application/ld+json">{"a":1}</script>');
  expect(measurePages(dist)).toEqual([{ page: 'ar/أداة/index.html', bytes: 0 }]);
});

test('adds up inline scripts, script files, preloads and imports, each file once', () => {
  const shared = filler(300);
  const main = `import"./shared.js";import{x}from'/a/other.js';${filler(200)}`;
  const other = `import "./shared.js";${filler(100)}`;
  const inline = 'console.log("inline")';
  write('a/main.js', main);
  write('a/other.js', other);
  write('a/shared.js', shared);
  write(
    'index.html',
    `<script type="module" src="/a/main.js"></script><script src='a/main.js?v=1'></script>
     <link rel="modulepreload" href="/a/shared.js"><script>${inline}</script>`,
  );
  const bytes = gz(main) + gz(other) + gz(shared) + gz(inline);
  expect(measurePages(dist)).toEqual([{ page: 'index.html', bytes }]);
});

test('counts island components and their renderer', () => {
  write('c.js', 'c()');
  write('r.js', 'r()');
  write('index.html', '<astro-island component-url="/c.js" renderer-url="/r.js"></astro-island>');
  expect(measurePages(dist)[0]?.bytes).toBe(gz('c()') + gz('r()'));
});

test('rejects scripts from another origin', () => {
  write('index.html', '<script src="https://cdn.example.com/x.js"></script>');
  expect(() => measurePages(dist)).toThrow(/cdn\.example\.com/);
});

test('rejects a build without pages', () => {
  expect(() => measurePages(dist)).toThrow(/no pages/i);
});
