import type { PageToRead } from '@pdf-tools/pdf-core';
import { expect, test } from 'vitest';
import { PageReads } from './reads.ts';

const pageOf = (text: string): PageToRead => ({
  text: { lines: [{ isRtl: false, cells: [[{ text, box: [0, 0, 10, 10] }]] }] },
  links: [],
});

test('a page is read once, and the pages wanted last are kept', async () => {
  const asked: number[] = [];
  const reads = new PageReads((page) => {
    asked.push(page);
    return Promise.resolve(pageOf(`page ${String(page)}`));
  });
  const [one, same] = await Promise.all([reads.load(0), reads.load(0)]);
  expect(one).toBe(same);
  expect(one?.written).toBe('page 0');
  expect(asked).toEqual([0]);
  for (let page = 1; page < 24; page++) await reads.load(page);
  await reads.load(0);
  await reads.load(24);
  expect(reads.get(0)?.written).toBe('page 0');
  // The one that was wanted longest ago made room.
  expect(reads.get(1)).toBeUndefined();
});

test('a page that cannot be read is asked for again', async () => {
  let isBroken = true;
  const reads = new PageReads(() => Promise.resolve(isBroken ? undefined : pageOf('there')));
  expect(await reads.load(3)).toBeUndefined();
  isBroken = false;
  expect((await reads.load(3))?.written).toBe('there');
});

test('the pages of a selection stay for as long as it lasts', async () => {
  const reads = new PageReads((page) => Promise.resolve(pageOf(`page ${String(page)}`)));
  await reads.load(0);
  await reads.load(3);
  await reads.hold([0, 3], [1, 2]);
  for (let page = 10; page < 40; page++) await reads.load(page);
  const held = [0, 1, 2, 3].map((page) => reads.held(page));
  expect(held).toEqual(['page 0', 'page 1', 'page 2', 'page 3']);
  expect(reads.get(0)?.words).toHaveLength(1);
  await reads.hold([], []);
  expect(reads.held(1)).toBeUndefined();
  expect(reads.get(0)).toBeUndefined();
});
