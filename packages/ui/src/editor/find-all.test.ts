import { expect, test } from 'vitest';
import { FileSearch, stepHit, type Hits } from './find-all.ts';

const texts = ['one apple', 'nothing', 'apple and Apple', '', 'an apple'];
/** Two pages at a time, as an engine that has little time. */
const search = (asked: number[] = []) =>
  new FileSearch((from) => {
    asked.push(from);
    const part = texts.slice(from, from + 2);
    return Promise.resolve({ texts: part, next: from + part.length });
  });

async function run(one: FileSearch, query: string, from = 0) {
  const seen: Hits[] = [];
  await one.run(query, { from, total: texts.length }, new AbortController().signal, (hits) => {
    seen.push(hits);
  });
  return seen;
}

test('every page is counted, beginning at the one that is open', async () => {
  const asked: number[] = [];
  const seen = await run(search(asked), 'apple', 2);
  expect(asked).toEqual([2, 4, 0]);
  expect([...(seen[0]?.counts ?? [])]).toEqual([[2, 2]]);
  const last = seen.at(-1);
  expect(last?.isDone).toBe(true);
  expect(last?.hasText).toBe(true);
  expect(Object.fromEntries(last?.counts ?? [])).toEqual({ 0: 1, 2: 2, 4: 1 });
});

test('the text is read once, for whatever is looked for', async () => {
  const asked: number[] = [];
  const one = search(asked);
  await run(one, 'apple');
  const count = asked.length;
  const seen = await run(one, 'nothing');
  expect(asked).toHaveLength(count);
  expect(Object.fromEntries(seen.at(-1)?.counts ?? [])).toEqual({ 1: 1 });
});

test('a search that was given up says nothing more', async () => {
  const control = new AbortController();
  const seen: Hits[] = [];
  await search().run('apple', { from: 0, total: 5 }, control.signal, (hits) => {
    seen.push(hits);
    control.abort();
  });
  expect(seen).toHaveLength(1);
});

test('a file without text is told from one without the word', async () => {
  const empty = new FileSearch((from) => Promise.resolve({ texts: ['', ''], next: from + 2 }));
  const seen: Hits[] = [];
  await empty.run('apple', { from: 0, total: 2 }, new AbortController().signal, (hits) => {
    seen.push(hits);
  });
  expect(seen.at(-1)).toMatchObject({ isDone: true, hasText: false });
});

test('from one place to the next, in the order of the pages, and round', () => {
  const counts = new Map([
    [0, 1],
    [2, 2],
  ]);
  // The third page was moved to the front.
  const order = [2, 0, 1];
  expect(stepHit(order, counts, undefined, 1, 0)).toEqual({ page: 0, at: 0 });
  expect(stepHit(order, counts, { page: 2, at: 0 }, 1)).toEqual({ page: 2, at: 1 });
  expect(stepHit(order, counts, { page: 2, at: 1 }, 1)).toEqual({ page: 0, at: 0 });
  expect(stepHit(order, counts, { page: 0, at: 0 }, 1)).toEqual({ page: 2, at: 0 });
  expect(stepHit(order, counts, { page: 2, at: 0 }, -1)).toEqual({ page: 0, at: 0 });
  // A page that was deleted has none.
  expect(stepHit([1], counts, undefined, 1, 1)).toBeUndefined();
});

test('a page whose lines were changed is read again, and the others are not', async () => {
  const asked: number[] = [];
  const now = [...texts];
  const one = new FileSearch((from) => {
    asked.push(from);
    return Promise.resolve({ texts: [now[from] ?? ''], next: from + 1 });
  });
  await run(one, 'apple');
  now[0] = 'one pear';
  one.forget([0]);
  const seen = await run(one, 'apple');
  expect(asked).toEqual([0, 1, 2, 3, 4, 0]);
  expect(Object.fromEntries(seen.at(-1)?.counts ?? [])).toEqual({ 2: 2, 4: 1 });
});

test('a text that was read while its lines changed is not kept', async () => {
  const old = Promise.withResolvers<void>();
  let text = 'an apple';
  const one = new FileSearch(async () => {
    const read = text;
    if (read === 'an apple') await old.promise;
    return { texts: [read], next: 1 };
  });
  const seen: Hits[] = [];
  const running = one.run('apple', { from: 0, total: 1 }, new AbortController().signal, (hits) => {
    seen.push(hits);
  });
  text = 'a pear';
  one.forget([0]);
  old.resolve();
  await running;
  expect(seen).toEqual([]);
  const again = new AbortController().signal;
  await one.run('apple', { from: 0, total: 1 }, again, (hits) => {
    seen.push(hits);
  });
  expect(seen.at(-1)?.counts.size).toBe(0);
});
