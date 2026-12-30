import type { Letter } from '@pdf-tools/reading';

/**
 * Some programs draw a text twice, a little apart, to make it look bold or to give it a shadow. For the reader
 * it is one. Letters of one word can overlap too, as in "لل" and "ff", and so can two labels of a chart. So
 * only a run counts: letters that all stand by the same step beside the same letters before.
 */

/** Shares of the size of the letters: how far the second drawing can be from the first, and its steps. */
const APART = 0.35;
const SAME_STEP = 0.06;
/** The same for the last letters of a long text whose second drawing is a little wider. */
const FURTHEST = 3;
/** Shares of its width. The second drawing can be a little larger, and two letters of a word overlap less. */
const SAME_WIDTH = 0.07;
const OVER = 0.6;
/** Letters without width share the shape of the one before. */
const NARROW = 0.01;
const SAME_PLACE = 0.1;
/** How many letters a run has at least, how many different ones, and how many others can stand between two. */
const LEAST = 3;
const EXACT = 0.04;
const DIFFERENT = 2;
const BETWEEN = 6;

interface Shape {
  readonly base: Letter;
  readonly text: string;
  /** The first in its line. */
  readonly isFirst: boolean;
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
  const twins: Twin[] = [];
  for (const [at, shape] of shapes.entries()) {
    const twin = twinOf(shapes, near, at, shape);
    if (twin !== undefined) twins.push(twin);
  }
  const gone = new Set<number>();
  /** Letters whose second drawing goes. */
  const kept = new Set<number>();
  for (const run of runsOf(twins)) {
    const texts = run.map(({ at }) => shapes[at]?.text ?? '');
    // Dots and lines stand over each other by chance. At the very same place nothing does.
    const isExact = run.every(({ step }) => Math.hypot(...step) < EXACT);
    const telling = texts.filter((text) => (isExact ? /\S/u : /[\p{L}\p{N}]/u).test(text));
    if (telling.length < LEAST || new Set(telling).size < DIFFERENT) continue;
    run.push(...goingOn(shapes, run));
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
  if (gone.size === 0) return [...letters];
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
  return shapes.flatMap(({ isFirst: wasFirst, from, to }, at) => {
    // Where a line begins, another letter begins it now.
    isFirst ||= wasFirst;
    if (gone.has(at)) return [];
    const [first, ...parts] = letters.slice(from, to);
    const begins = isFirst;
    isFirst = false;
    return first === undefined ? [] : [{ ...first, isFirst: begins }, ...parts];
  });
}

/** The nearest of the same letters before it that it can be the second drawing of. */
function twinOf(
  shapes: readonly Shape[],
  near: ReturnType<typeof placesOf>,
  at: number,
  shape: Shape,
): Twin | undefined {
  const { base } = shape;
  const most = Math.min(APART, ((base.right - base.left) / base.size) * OVER);
  let nearest: Twin | undefined;
  let length = Infinity;
  for (const first of near(shape, base.size * APART)) {
    const other = shapes[first];
    if (first >= at || other === undefined || !isAlike(other, shape)) continue;
    const step = stepBetween(other.base, base);
    if (!(Math.abs(step[0]) < most && Math.abs(step[1]) < APART)) continue;
    const own = Math.hypot(...step);
    if (own < length) [nearest, length] = [{ at, first, step }, own];
  }
  return nearest;
}

/**
 * The letters after a run whose steps grow little by little, further than two letters can stand apart by
 * chance: the second drawing is a little wider than the first.
 */
function goingOn(shapes: readonly Shape[], run: readonly Twin[]): Twin[] {
  const more: Twin[] = [];
  for (let last = run.at(-1); last !== undefined; last = more.at(-1)) {
    const { at: from, first, step } = last;
    let next: Twin | undefined;
    for (let by = 1; by <= BETWEEN && next === undefined; by++)
      for (let on = 1; on <= BETWEEN && next === undefined; on++) {
        const [other, shape] = [shapes[first + on], shapes[from + by]];
        if (other === undefined || shape === undefined || first + on >= from + by) continue;
        if (shape.text.trim() === '' || !isAlike(other, shape)) continue;
        const own = stepBetween(other.base, shape.base);
        if (isSameStep(own, step) && Math.hypot(...own) < FURTHEST)
          next = { at: from + by, first: first + on, step: own };
      }
    if (next === undefined) break;
    more.push(next);
  }
  return more;
}

/** The places in the list of the letters of each word. */
function wordsOf(shapes: readonly Shape[]): number[][] {
  const words: number[][] = [[]];
  for (const [at, { isFirst, text }] of shapes.entries()) {
    if (text.trim() === '' || isFirst) words.push([]);
    if (text.trim() !== '') words.at(-1)?.push(at);
  }
  return words;
}

/** Letters with those that share their shape. In a line that is drawn from the left these can come first. */
function shapesOf(letters: readonly Letter[]): Shape[] {
  const shapes: Shape[] = [];
  /** Where letters without width begin that come before their shape. */
  let before: number | undefined;
  for (const [at, letter] of letters.entries()) {
    const last = shapes.at(-1);
    const isPart = letter.right - letter.left <= letter.size * NARROW;
    const isOfLast = last !== undefined && !letter.isFirst && isAt(last.base, letter);
    if (isPart && (before !== undefined || !isOfLast)) before ??= at;
    else if (last !== undefined && isPart) last.to = at + 1;
    else {
      const from = before ?? at;
      const isFirst = letters[from]?.isFirst === true || letter.isFirst;
      shapes.push({ base: letter, text: letter.text, isFirst, from, to: at + 1 });
      before = undefined;
    }
  }
  const last = shapes.at(-1);
  if (last !== undefined) last.to = letters.length;
  return shapes;
}

const isAt = ({ left, right, baseline, size }: Letter, part: Letter) =>
  part.left > left - size * SAME_PLACE &&
  part.left < right + size * SAME_PLACE &&
  Math.abs(part.baseline - baseline) < size;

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

const POINTS = 8;
/** More cells than any page is high, so that each has a number of its own. */
const CELLS = 2 ** 24;
const cellAt = (points: number) => Math.floor(points / POINTS);

/**
 * Finds the same letters in the cells around one: all that a second drawing can reach, or those within so many
 * points. This runs for every letter of a file, so it makes nothing that is not needed.
 */
function placesOf(shapes: readonly Shape[]): (shape: Shape, within?: number) => readonly number[] {
  const byText = new Map<string, Map<number, number[]>>();
  for (const [at, { text, base }] of shapes.entries()) {
    let places = byText.get(text);
    if (places === undefined) byText.set(text, (places = new Map<number, number[]>()));
    const cell = cellAt(base.left) * CELLS + cellAt(base.baseline);
    const own = places.get(cell);
    if (own === undefined) places.set(cell, [at]);
    else own.push(at);
  }
  return ({ text, base: { left, baseline, size } }, within) => {
    const places = byText.get(text);
    // A little more than was asked for, since the shares that are compared later are rounded.
    const near = within === undefined ? 0 : within + 0.01;
    const far = within === undefined ? Math.ceil((size * APART) / POINTS) : 0;
    const [x0, x1] = [cellAt(left - near) - far, cellAt(left + near) + far];
    const [y0, y1] = [cellAt(baseline - near) - far, cellAt(baseline + near) + far];
    let found: readonly number[] = [];
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const own = places?.get(x * CELLS + y);
        if (own !== undefined) found = found.length === 0 ? own : [...found, ...own];
      }
    return found;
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
