import { createHash } from 'node:crypto';
import { getDefaultResultOrder } from 'node:dns';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test } from 'vitest';
import { keepPreviousFiles, KEPT_LIST } from './kept-files.ts';

const now = new Date('2027-01-10T12:00:00Z');
const later = (days: number) => new Date(now.getTime() + days * 86_400_000).toISOString();
const digest = (text: string) => createHash('sha256').update(text).digest('hex');

/** A build with these files in "assets", and a live site that answers with others. */
function setUp(built: Record<string, string>, live: Record<string, string>) {
  const root = mkdtempSync(path.join(tmpdir(), 'kept-'));
  mkdirSync(path.join(root, 'assets'));
  for (const [name, text] of Object.entries(built)) writeFileSync(path.join(root, name), text);
  const asked: string[] = [];
  const ask = (url: string) => {
    const name = url.replace('https://tool.example/', '');
    asked.push(name);
    const body = live[name];
    return Promise.resolve(new Response(body ?? null, { status: body === undefined ? 404 : 200 }));
  };
  const keep = () => keepPreviousFiles({ root, origin: 'https://tool.example', now, ask });
  const list = () =>
    (JSON.parse(readFileSync(path.join(root, KEPT_LIST), 'utf8')) as { files: unknown }).files;
  return { root, asked, keep, list };
}
const listOf = (files: unknown) => JSON.stringify({ files });

test('files of the live version that the new one lacks are kept for seven days', async () => {
  const { root, asked, keep, list } = setUp(
    { 'assets/same.js': 'same', 'assets/new.js': 'new' },
    {
      [KEPT_LIST]: listOf([
        { path: 'assets/same.js', sha256: digest('same') },
        { path: 'assets/old.js', sha256: digest('old') },
      ]),
      'assets/old.js': 'old',
    },
  );
  expect(await keep()).toMatchObject({ count: 1 });
  expect(readFileSync(path.join(root, 'assets/old.js'), 'utf8')).toBe('old');
  expect(asked).toEqual([KEPT_LIST, 'assets/old.js']);
  expect(list()).toEqual([
    { path: 'assets/new.js', sha256: digest('new') },
    { path: 'assets/same.js', sha256: digest('same') },
    { path: 'assets/old.js', sha256: digest('old'), until: later(7) },
  ]);
});

test('a file kept before keeps its own day, and goes with the first publication after it', async () => {
  const { root, keep, list } = setUp(
    {},
    {
      [KEPT_LIST]: listOf([
        { path: 'assets/a.js', sha256: digest('a'), until: later(2) },
        { path: 'assets/b.js', sha256: digest('b'), until: later(-1) },
      ]),
      'assets/a.js': 'a',
      'assets/b.js': 'b',
    },
  );
  await keep();
  expect(list()).toEqual([{ path: 'assets/a.js', sha256: digest('a'), until: later(2) }]);
  expect(existsSync(path.join(root, 'assets/b.js'))).toBe(false);
});

/** A live site on which each address fails so many times before it answers. */
function lossy(failures: number, how: (signal: AbortSignal) => Promise<Response>) {
  const root = mkdtempSync(path.join(tmpdir(), 'kept-'));
  mkdirSync(path.join(root, 'assets'));
  const asked = new Map<string, number>();
  const list = listOf([{ path: 'assets/old.js', sha256: digest('old') }]);
  const keep = () =>
    keepPreviousFiles({
      root,
      origin: 'https://tool.example',
      now,
      patience: 20,
      ask: (url, signal) => {
        const times = (asked.get(url) ?? 0) + 1;
        asked.set(url, times);
        if (times <= failures) return how(signal);
        return Promise.resolve(new Response(url.endsWith('.js') ? 'old' : list));
      },
    });
  return { root, asked, keep };
}
const stalls = (signal: AbortSignal) =>
  new Promise<Response>((_, reject) => {
    signal.addEventListener('abort', () => {
      reject(new Error('Gave up'));
    });
  });

test.each([
  ['never comes', stalls],
  ['breaks off', () => Promise.reject(new Error('fetch failed'))],
  ['is an error of the server', () => Promise.resolve(new Response(null, { status: 503 }))],
])('an answer that %s is asked for once more', async (_name, how) => {
  const { root, asked, keep } = lossy(1, how);
  expect(await keep()).toMatchObject({ count: 1 });
  expect(readFileSync(path.join(root, 'assets/old.js'), 'utf8')).toBe('old');
  expect([...asked.values()]).toEqual([2, 2]);
});

test('after the second try nothing is published', async () => {
  const { asked, keep } = lossy(2, stalls);
  await expect(keep()).rejects.toThrow(/kept-files\.json/);
  expect([...asked.values()]).toEqual([2]);
});

test('IPv4 comes first: on the computer of the owner IPv6 stalls', () => {
  expect(getDefaultResultOrder()).toBe('ipv4first');
});

test('a site without a list yet keeps nothing, and gets its first list', async () => {
  const { keep, list } = setUp({ 'assets/new.js': 'new' }, {});
  expect(await keep()).toEqual({ count: 0, live: undefined });
  expect(list()).toEqual([{ path: 'assets/new.js', sha256: digest('new') }]);
});

test.each([
  ['is not what the list says', 'assets/old.js', 'changed', /old\.js/],
  ['would be written elsewhere', '../old.js', 'old', /not a file of the build/],
  ['is a page', 'en/index.html', 'old', /not a file of the build/],
])('nothing is published when a file %s', async (_name, name, body, expected) => {
  const { keep } = setUp(
    {},
    { [KEPT_LIST]: listOf([{ path: name, sha256: digest('old') }]), [name]: body },
  );
  await expect(keep()).rejects.toThrow(expected);
});
