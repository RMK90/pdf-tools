import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { KEPT_LIST } from './kept-files.ts';
import { addNewFiles } from './new-files.ts';

const now = new Date('2027-01-10T12:00:00Z');
const digest = (text: string) => createHash('sha256').update(text).digest('hex');

function folderWith(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'new-files-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  }
  return root;
}
const read = (root: string, name: string) => readFileSync(path.join(root, name), 'utf8');

const before = {
  _headers: 'old rules',
  'en/index.html': 'old page',
  'assets/old.js': 'old',
  'assets/same.js': 'same',
};
const after = {
  _headers: 'new rules',
  'en/index.html': 'new page',
  'de/index.html': 'page of a new language',
  'assets/new.js': 'new',
  'assets/same.js': 'same',
  'assets/old.js': 'old',
};
const live = [
  { path: 'assets/old.js', sha256: digest('old') },
  { path: 'assets/same.js', sha256: digest('same') },
];

test('the new scripts lie beside the old version, whose pages and rules stay', () => {
  const [old, next] = [folderWith(before), folderWith(after)];
  expect(addNewFiles({ site: 'shell', old, next, live, now })).toEqual(['assets/new.js']);
  expect(read(old, 'assets/new.js')).toBe('new');
  expect(read(old, 'en/index.html')).toBe('old page');
  expect(read(old, '_headers')).toBe('old rules');
  // No page of the new shell may appear before its scripts answer.
  expect(existsSync(path.join(old, 'de/index.html'))).toBe(false);
});

test('the tool origin also gets the pages that only the new shell embeds', () => {
  const [old, next] = [folderWith(before), folderWith(after)];
  expect(addNewFiles({ site: 'tool', old, next, live, now })).toEqual([
    'assets/new.js',
    'de/index.html',
  ]);
  expect(read(old, 'en/index.html')).toBe('old page');
});

test('its list still names the files of the old version as its own, so it can be done again', () => {
  const [old, next] = [folderWith(before), folderWith(after)];
  addNewFiles({ site: 'tool', old, next, live, now });
  expect(JSON.parse(read(old, KEPT_LIST))).toEqual({
    files: [
      ...live,
      { path: 'assets/new.js', sha256: digest('new'), until: '2027-01-17T12:00:00.000Z' },
    ],
  });
});

test('nothing is published when the old version could not be built again as it was', () => {
  const [old, next] = [folderWith({ ...before, 'assets/old.js': 'other' }), folderWith(after)];
  expect(() => addNewFiles({ site: 'tool', old, next, live, now })).toThrow('assets/old.js');
});
