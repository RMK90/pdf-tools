import type { Letter } from '@pdf-tools/reading';

/**
 * Some programs draw a text twice, a little apart, to make it look bold or to give it a shadow. For the reader
 * it is one. Letters of one word can overlap too, as in "لل" and "ff", and so can two labels of a chart. So
 * only a run counts: letters that all stand by the same step beside the same letters before.
 */

/** Shares of the size of the letters: how far the second drawing can be from the first, and its steps. */
const APART = 0.35;
const SAME_STEP = 0.06;
/** Shares of its width. The second drawing can be a little larger, and two letters of a word overlap less. */
const SAME_WIDTH = 0.07;
const OVER = 0.6;
/** Letters without width share the shape of the one before. */
const NARROW = 0.01;
/** How many letters a run has at least, how many different ones, and how many others can stand between two. */
const LEAST = 3;
const EXACT = 0.04;
const DIFFERENT = 2;
const BETWEEN = 6;

interface Shape {
  readonly base: Letter;
  readonly text: string;
  readonly from: number;
  to: number;
}
interface Twin {
  readonly at: number;
  readonly first: number;
  /** From the first drawing to the second, in shares of the size. */
  readonly step: readonly [x: number, y: number];
}

/** The letters without the second drawing of a text. The others keep their order. */
export function drawnOnce<T extends Letter>(letters: readonly T[]): T[] {
  const shapes = shapesOf(letters);
  const near = placesOf(shapes);
  const twins = shapes.flatMap((shape, at): Twin[] => {
    const all = near(shape).flatMap((first): Twin[] => {
      const other = shapes[first];
      if (first >= at || other === undefined || !isAlike(other, shape)) return [];
      const step = stepBetween(other.base, shape.base);
      const width = (shape.base.right - shape.base.left) / shape.base.size;
      return Math.abs(step[0]) < Math.min(APART, width * OVER) && Math.abs(step[1]) < APART
        ? [{ at, first, step }]
        : [];
    });
    const length = ({ step: [x, y] }: Twin) => Math.hypot(x, y);
    return all.sort((a, b) => length(a) - length(b)).slice(0, 1);
  });
  const gone = new Set<number>();
  /** Letters whose second drawing goes. */
  const kept = new Set<number>();
  for (const run of runsOf(twins)) {
    const texts = run.map(({ at }) => shapes[at]?.text ?? '');
    // Dots and lines stand over each other by chance. At the very same place nothing does.
    const isExact = run.every(({ step }) => Math.hypot(...step) < EXACT);
    const telling = texts.filter((text) => (isExact ? /\S/u : /[\p{L}\p{N}]/u).test(text));
    if (telling.length < LEAST || new Set(telling).size < DIFFERENT) continue;
    for (const { at, first } of run) {
      gone.add(at);
      kept.add(first);
    }
    // Narrow letters among them stand beside their second drawing, as the two of "ll" do.
    const [start = 0, end = 0] = [run[0]?.at, run.at(-1)?.at];
    for (let at = start - BETWEEN; at <= end + BETWEEN; at++) {
      const shape = shapes[at];
      if (shape === undefined || gone.has(at)) continue;
      const beside = run.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
      if (beside === undefined || Math.abs(beside.at - at) > BETWEEN) continue;
      const twin = near(shape).find((first) => {
        const other = shapes[first];
        return (
          first < at &&
          !gone.has(first) &&
          other !== undefined &&
          isAlike(other, shape) &&
          isSameStep(stepBetween(other.base, shape.base), beside.step)
        );
      });
      if (twin === undefined) continue;
      gone.add(at);
      kept.add(twin);
    }
  }
  // Two numbers can begin alike. A text that is drawn twice is so to the end of its words.
  for (const word of wordsOf(shapes))
    if (!word.every((at) => gone.has(at) || kept.has(at))) for (const at of word) gone.delete(at);
  // And the room between two words goes with the one before it.
  let isGone = false;
  for (const [at, { text }] of shapes.entries())
    if (text.trim() !== '') isGone = gone.has(at);
    else if (!isGone) gone.delete(at);
  if (gone.size === 0) return [...letters];
  let isFirst = false;
  return shapes.flatMap(({ base, from, to }, at) => {
    // Where a line begins, another letter begins it now.
    isFirst ||= base.isFirst;
    if (gone.has(at)) return [];
    const [first, ...parts] = letters.slice(from, to);
    const begins = isFirst;
    isFirst = false;
    return first === undefined ? [] : [{ ...first, isFirst: begins }, ...parts];
  });
}

/** The places in the list of the letters of each word. */
function wordsOf(shapes: readonly Shape[]): number[][] {
  const words: number[][] = [[]];
  for (const [at, { base, text }] of shapes.entries()) {
    if (text.trim() === '' || base.isFirst) words.push([]);
    if (text.trim() !== '') words.at(-1)?.push(at);
  }
  return words;
}

/** Letters with those that share their shape. */
function shapesOf(letters: readonly Letter[]): Shape[] {
  const shapes: Shape[] = [];
  for (const [at, letter] of letters.entries()) {
    const last = shapes.at(-1);
    const isPart = letter.right - letter.left <= letter.size * NARROW;
    if (last !== undefined && isPart) {
      last.to = at + 1;
      continue;
    }
    shapes.push({ base: letter, text: letter.text, from: at, to: at + 1 });
  }
  return shapes;
}

const widthOf = ({ base }: Shape) => base.right - base.left;
const isAlike = (one: Shape, other: Shape): boolean =>
  one.text === other.text &&
  one.base.turn === other.base.turn &&
  Math.abs(widthOf(one) - widthOf(other)) < widthOf(other) * SAME_WIDTH;

const stepBetween = (first: Letter, second: Letter): Twin['step'] => [
  (second.left - first.left) / second.size,
  (second.baseline - first.baseline) / second.size,
];
const isSameStep = (one: Twin['step'], other: Twin['step']): boolean =>
  Math.abs(one[0] - other[0]) < SAME_STEP && Math.abs(one[1] - other[1]) < SAME_STEP;

/** Finds the shapes that are not further from one than a second drawing can be. */
function placesOf(shapes: readonly Shape[]): (shape: Shape) => number[] {
  const POINTS = 8;
  const cells = new Map<string, number[]>();
  const cellOf = ({ base }: Shape) => [
    Math.floor(base.left / POINTS),
    Math.floor(base.baseline / POINTS),
  ];
  for (const [at, shape] of shapes.entries()) {
    const key = cellOf(shape).join();
    const own = cells.get(key);
    if (own === undefined) cells.set(key, [at]);
    else own.push(at);
  }
  return (shape) => {
    const [x = 0, y = 0] = cellOf(shape);
    const reach = Math.ceil((shape.base.size * APART) / POINTS);
    const out: number[] = [];
    for (let across = x - reach; across <= x + reach; across++)
      for (let down = y - reach; down <= y + reach; down++)
        out.push(...(cells.get([across, down].join()) ?? []));
    return out;
  };
}

/** Twins that follow each other in the file with the same step, beside letters that do so too. */
function runsOf(twins: readonly Twin[]): Twin[][] {
  const runs: Twin[][] = [];
  for (const twin of twins) {
    // Two letters of one word can be twins by chance, among those that are.
    const run = runs.slice(-BETWEEN).findLast((own) => {
      const last = own.at(-1);
      return (
        last !== undefined &&
        twin.at - last.at <= BETWEEN + 1 &&
        twin.first > last.first &&
        isSameStep(twin.step, last.step)
      );
    });
    if (run === undefined) runs.push([twin]);
    else run.push(twin);
  }
  return runs;
}
