import { describe, expect, test } from 'vitest';
import { writeZip } from '@pdf-tools/pdf-core/zip/write';
import { fitTogether, leastWeight, planned, uniquelyNamed, type Weighed } from './fit.ts';
import { answerZip } from './work.ts';
import { shellOf, weightOf } from './weight.ts';

/** Bytes that no ZIP makes smaller. */
const noise = (size: number, seed = 7) => {
  let state = seed;
  return new Blob([
    Uint8Array.from({ length: size }, () => (state = (state * 48_271) % 2_147_483_647) & 255),
  ]);
};
const around = { password: undefined, inner: undefined };

/** A file that gets down to "least" and no further, and always to exactly what is asked of it. */
const file = (name: string, size: number, least = size): Weighed => ({
  file: { name, file: noise(size) },
  size,
  ...(least < size && {
    least: { file: noise(least) },
    smaller: (target: number) => Promise.resolve({ file: noise(Math.max(least, target)) }),
  }),
});
const weights = (files: readonly Weighed[]) =>
  files.reduce((sum, { file: own, size }) => sum + weightOf(own, size, around), shellOf(around));

describe('what a ZIP weighs', () => {
  const files = [
    { name: 'a.txt', file: noise(500), modified: new Date(2026, 0, 1) },
    { name: 'ملاحظات.pdf', file: noise(900, 11) },
  ];
  test.each([
    [undefined, undefined],
    ['strong', undefined],
    ['weak', undefined],
    ['strong', 'inside.zip'],
    ['weak', 'inside.zip'],
  ] as const)('is known before it is written: %s, %s', async (password, inner) => {
    const lock = password === undefined ? undefined : { kind: password, text: 'x' };
    const answer = await answerZip({ pack: files, password: lock, inner }, () => undefined);
    if (!('packed' in answer)) throw new Error('Nothing was packed');
    const said = { password, inner };
    const known = files.reduce(
      (sum, one) => sum + weightOf(one, one.file.size, said),
      shellOf(said),
    );
    expect(known).toBe(answer.packed.size);
  });
});

describe('files that have to fit in one email', () => {
  const nothing = () => undefined;
  const files = [file('a.pdf', 10_000, 4000), file('b.pdf', 5000, 1000), file('c.doc', 2000)];
  /** With every file at its smallest, to the byte. */
  const border = weights([file('a.pdf', 4000), file('b.pdf', 1000), file('c.doc', 2000)]);

  test('fit at the border, with every file at its smallest', async () => {
    const made = await fitTogether(files, border, around, nothing);
    expect(made?.map(({ file: { file: own } }) => own.size)).toEqual([4000, 1000, 2000]);
    const zip = await writeZip((made ?? []).map(({ file: own }) => own));
    expect(zip.size).toBe(border);
  });

  test('do not fit one byte below it, and none is made smaller', async () => {
    expect(await fitTogether(files, border - 1, around, nothing)).toBeUndefined();
  });

  test('equal names count with the numbers they get', async () => {
    const equal = [file('a.pdf', 10_000, 4000), file('A.pdf', 5000, 1000), file('a.pdf', 2000)];
    const named = uniquelyNamed(equal.map(({ file: own }) => own));
    expect(named.map(({ name }) => name)).toEqual(['a.pdf', 'A (2).pdf', 'a (3).pdf']);
    const weighed = equal.map((one, at) => ({ ...one, file: named[at] ?? one.file }));
    const least = leastWeight(weighed, around);
    const made = await fitTogether(weighed, least, around, nothing);
    expect((await writeZip((made ?? []).map(({ file: own }) => own))).size).toBe(least);
  });

  test('all give up the same part, and what one cannot give the others do', async () => {
    const sizes = async (room: number) =>
      (await fitTogether(files, room, around, nothing))?.map(({ file: { file: own } }) => own.size);
    expect(await sizes(weights(files))).toEqual([10_000, 5000, 2000]);
    expect(await sizes(weights(files) - 3000)).toEqual([8000, 4000, 2000]);
    // Half of the first would be under its least, so the second gives the rest.
    expect(await sizes(border + 500)).toEqual([4000, 1500, 2000]);
  });
});

describe('several ZIPs, each for one email', () => {
  const room = 10_000;
  const plan = (files: readonly Weighed[]) => {
    const { zips, tooLarge, shrinks } = planned(files, room, around);
    return { zips, tooLarge, shrinks: [...shrinks.keys()] };
  };

  test('take the files in their order, if that needs no more ZIPs', () => {
    const files = [file('a', 6000), file('b', 3000), file('c', 5000), file('d', 4000)];
    expect(plan(files)).toEqual({
      zips: [
        [0, 1],
        [2, 3],
      ],
      tooLarge: [],
      shrinks: [],
    });
  });

  test('fill the gaps with small files, if that saves a ZIP', () => {
    const files = [file('a', 6000), file('b', 7000), file('c', 3500), file('d', 2500)];
    expect(plan(files).zips).toEqual([
      [0, 2],
      [1, 3],
    ]);
  });

  test('a file that is too large alone is made to fit alone, if it can be', () => {
    const files = [file('a', 25_000, 3000), file('b', 4000), file('c', 25_000, 9000)];
    expect(plan(files)).toEqual({ zips: [[0], [1], [2]], tooLarge: [], shrinks: [0, 2] });
  });

  test('a small file goes with a large one that is made smaller, which gets what is left', () => {
    const files = [file('a', 25_000, 3000), file('note', 500), file('c', 25_000, 9800)];
    const { zips, shrinks } = planned(files, room, around);
    expect(zips).toEqual([[0, 1], [2]]);
    const said = weightOf({ name: 'a' }, 0, around);
    const free = room - shellOf(around);
    expect(shrinks.get(0)).toBe(free - said - weightOf({ name: 'note' }, 500, around));
    expect(shrinks.get(2)).toBe(free - said);
  });

  test('a file that is too large even at its smallest is named and stays out', () => {
    const files = [file('a', 25_000, 11_000), file('b', 4000), file('film', 60_000)];
    expect(plan(files)).toEqual({ zips: [[1]], tooLarge: [0, 2], shrinks: [] });
    expect(plan([file('film', 60_000)])).toEqual({ zips: [], tooLarge: [0], shrinks: [] });
  });

  test('hold to the byte', () => {
    const own = room - shellOf(around) - weightOf({ name: 'a' }, 0, around);
    expect(plan([file('a', own)])).toMatchObject({ zips: [[0]], tooLarge: [] });
    expect(plan([file('a', own + 1)])).toMatchObject({ zips: [], tooLarge: [0] });
    expect(plan([file('a', 60_000, own)])).toMatchObject({ zips: [[0]], shrinks: [0] });
    expect(plan([file('a', 60_000, own + 1)])).toMatchObject({ zips: [], tooLarge: [0] });
  });
});
