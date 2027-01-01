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

const line = (page: number, text: string) => ({ page, line: 0, text });

test('a page whose lines were changed is read again, with what they say now', async () => {
  const asked: number[] = [];
  const reads = new PageReads((page, lines = []) => {
    asked.push(page);
    const own = lines.find((one) => one.page === page);
    return Promise.resolve(pageOf(own?.text ?? `page ${String(page)}`));
  });
  await reads.load(0);
  await reads.load(1);
  const before = [0, 1].map((page) => reads.editionOf(page));
  reads.follow([line(1, 'new')]);
  // The old words are not given to anybody, also not until the new ones are there.
  expect(reads.get(1)).toBeUndefined();
  expect(reads.held(1)).toBeUndefined();
  expect(reads.get(0)?.written).toBe('page 0');
  expect(reads.editionOf(0)).toBe(before[0]);
  expect(reads.editionOf(1)).not.toBe(before[1]);
  expect((await reads.load(1))?.written).toBe('new');
  reads.follow([line(1, 'new'), line(2, 'other')]);
  expect(reads.get(1)?.written).toBe('new');
  reads.follow([]);
  expect((await reads.load(1))?.written).toBe('page 1');
  expect(asked).toEqual([0, 1, 1, 1]);
});

test('what the engine still reads while a line changes is not taken for its new words', async () => {
  const answers: ((text: string) => void)[] = [];
  const reads = new PageReads(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();
    answers.push(resolve);
    return pageOf(await promise);
  });
  const loading = reads.load(0);
  reads.follow([line(0, 'new')]);
  answers[0]?.('old');
  await expect.poll(() => answers.length).toBe(2);
  answers[1]?.('new');
  expect((await loading)?.written).toBe('new');
  expect(reads.get(0)?.written).toBe('new');
});

test('a page in the middle of a selection has its new words too', async () => {
  const reads = new PageReads((page, lines) =>
    Promise.resolve(pageOf(lines?.[0]?.text ?? `page ${String(page)}`)),
  );
  await reads.load(0);
  await reads.load(2);
  await reads.hold([0, 2], [1]);
  reads.follow([line(1, 'new')]);
  await expect.poll(() => reads.held(1)).toBe('new');
});
