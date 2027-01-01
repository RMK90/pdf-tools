import { recognisedProblems, type RecognisedPage } from '@pdf-tools/reading';
import { describe, expect, test } from 'vitest';
import { mostTime, PageTakesTooLong, poolSize, readPages, type Reader } from './pool.ts';
import type { PageToRead } from './read-page.ts';

describe('poolSize', () => {
  test.each([
    ['a phone, however good it is', { processors: 8, memory: 8, isPhone: true }, 1],
    ['a small laptop', { processors: 4, memory: 4, isPhone: false }, 2],
    ['one that does not say its memory', { processors: 8, isPhone: false }, 4],
    ['much memory, few processors', { processors: 2, memory: 32, isPhone: false }, 1],
    ['a large computer', { processors: 24, memory: 32, isPhone: false }, 6],
    ['one processor', { processors: 1, memory: 1, isPhone: false }, 1],
  ])('%s', (_name, device, size) => {
    expect(poolSize(device)).toBe(size);
  });
});

const drawnAs = (page: number): PageToRead => ({
  page,
  size: [1, 1],
  drawn: { width: 1, height: 1, pixels: new Uint8ClampedArray(4) },
});
const readAs = (page: number) => ({ page }) as RecognisedPage;
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const pages = Array.from({ length: 20 }, (_, page) => page);

/** Readers that take a moment, and what became of them. */
function readers(read: (page: number) => Promise<RecognisedPage>) {
  const seen = { started: 0, ended: 0, busy: 0, most: 0 };
  const start = (): Reader => {
    seen.started++;
    const { promise: ended, reject } = Promise.withResolvers<never>();
    ended.catch(() => undefined);
    return {
      read: async ({ page }) => {
        seen.most = Math.max(seen.most, ++seen.busy);
        const result = await Promise.race([read(page), ended]);
        seen.busy--;
        return result;
      },
      end: () => {
        seen.ended++;
        reject(new Error('ended'));
      },
    };
  };
  return { seen, start };
}

test('how long a page may take follows the pages before it, and is never short', () => {
  const minute = 60_000;
  // Nothing is known of this device yet.
  expect(mostTime([])).toBe(10 * minute);
  expect(mostTime([500, 900, 700])).toBe(2 * minute);
  // A slow phone, and one page that took long.
  expect(mostTime([9_000, 300_000, 10_000])).toBe(5 * minute);
  expect(mostTime([60_000])).toBe(10 * minute);
});

describe('readPages', () => {
  test('gives pages in order, whichever is done first, and tells of each', async () => {
    const { seen, start } = readers(async (page) => {
      await later(page % 3);
      return readAs(page);
    });
    const told: number[] = [];
    let drawnAndNotRead = 0;
    let most = 0;
    const read = await readPages({
      pages,
      size: 3,
      start: () => {
        const reader = start();
        return { ...reader, read: (page) => reader.read(page).finally(() => drawnAndNotRead--) };
      },
      draw: (page) => {
        most = Math.max(most, ++drawnAndNotRead);
        return Promise.resolve(drawnAs(page));
      },
      onPage: (done, total) => told.push(done / total),
    });
    expect(read.map(({ page }) => page)).toEqual(pages);
    expect(told).toEqual(pages.map((page) => (page + 1) / 20));
    expect(seen).toEqual({ started: 3, ended: 3, busy: 0, most: 3 });
    // Never more pages in memory than there are readers, however long the file is.
    expect(most).toBeLessThanOrEqual(3);
  });

  test('hands over each page as it is done, for whoever stops before the last', async () => {
    const { start } = readers((page) => Promise.resolve(readAs(page)));
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    const given: number[] = [];
    await readPages({
      pages: [2, 5, 7],
      size: 1,
      start,
      draw,
      onPage: (_done, _total, { page }) => given.push(page),
    });
    expect(given).toEqual([2, 5, 7]);
  });

  test('starts no more readers than there are pages', async () => {
    const { seen, start } = readers((page) => Promise.resolve(readAs(page)));
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    await readPages({ pages: [4], size: 6, start, draw });
    expect(seen.started).toBe(1);
  });

  test('cancelling ends it at once and frees every reader', async () => {
    const { seen, start } = readers(() => new Promise(() => undefined));
    const cancel = new AbortController();
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    const reading = readPages({ pages, size: 4, start, draw, signal: cancel.signal });
    setTimeout(() => {
      cancel.abort();
    }, 5);
    await expect(reading).rejects.toMatchObject({ name: 'AbortError' });
    expect(seen).toMatchObject({ started: 4, ended: 4 });
  });

  test('cancelled before it began, it starts nothing', async () => {
    const { seen, start } = readers(() => new Promise(() => undefined));
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    const signal = AbortSignal.abort();
    await expect(readPages({ pages, size: 4, start, draw, signal })).rejects.toThrow();
    expect(seen.started).toBe(0);
  });

  test('a page that takes too long is given up, and a new reader goes on with the rest', async () => {
    const { seen, start } = readers((page) =>
      page === 2 || page === 19
        ? Promise.reject(new PageTakesTooLong())
        : Promise.resolve(readAs(page)),
    );
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    const told: number[] = [];
    const read = await readPages({
      pages,
      size: 1,
      start,
      draw,
      onPage: (done) => told.push(done),
    });
    expect(read.map(({ page }) => page)).toEqual(pages);
    expect(read.filter(({ nothing }) => nothing === 'given-up')).toMatchObject([
      { page: 2, lines: [], unread: 1, width: 1, height: 1 },
      { page: 19, lines: [], unread: 1 },
    ]);
    expect(recognisedProblems({ languages: ['ar'], pages: [read[2] as RecognisedPage] })).toEqual(
      [],
    );
    expect(told).toHaveLength(20);
    // No third one for a list that is at its end.
    expect(seen).toMatchObject({ started: 2, ended: 2 });
  });

  test('one reader that fails ends all', async () => {
    const { seen, start } = readers((page) =>
      page === 2 ? Promise.reject(new Error('died')) : later(1).then(() => readAs(page)),
    );
    const draw = (page: number) => Promise.resolve(drawnAs(page));
    await expect(readPages({ pages, size: 4, start, draw })).rejects.toThrow('died');
    expect(seen).toMatchObject({ started: 4, ended: 4 });
  });
});
