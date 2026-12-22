import type { RemoteContent, Stroke } from '@pdf-tools/pdf-core';

export type Point = readonly [x: number, y: number];
type Ink = Extract<RemoteContent, { type: 'strokes' }>;

/** Points closer than this to the last one are the pen trembling, not moving. */
const MIN_STEP = 2;

/**
 * A smooth line through the points a pen went over. It goes through the middle between each two of
 * them, and each point pulls it, so there are no corners.
 */
export function smoothStroke(points: readonly Point[]): Pick<Stroke, 'start' | 'curves'> {
  const [start = [0, 0], ...others] = points;
  const kept: Point[] = [start];
  for (const [index, point] of others.entries()) {
    const isLast = index === others.length - 1;
    const last = kept.at(-1) ?? start;
    if (isLast || Math.hypot(point[0] - last[0], point[1] - last[1]) >= MIN_STEP) kept.push(point);
  }
  const end = kept.at(-1) ?? start;
  // A line of no length would not be drawn.
  if (kept.length === 1)
    return { start, curves: [toCubic(start, start, [start[0] + 0.01, start[1]])] };
  if (kept.length === 2) return { start, curves: [toCubic(start, middle(start, end), end)] };
  const curves: Stroke['curves'][number][] = [];
  let from = start;
  for (let at = 1; at < kept.length - 1; at++) {
    const [pull = start, next = start] = [kept[at], kept[at + 1]];
    const to = at === kept.length - 2 ? next : middle(pull, next);
    curves.push(toCubic(from, pull, to));
    from = to;
  }
  return { start, curves };
}

const middle = (one: Point, other: Point): Point => [
  (one[0] + other[0]) / 2,
  (one[1] + other[1]) / 2,
];

/** A curve with one point that pulls it, written as one with two. */
function toCubic(from: Point, pull: Point, to: Point): Stroke['curves'][number] {
  const towards = (end: Point, side: 0 | 1) => end[side] + (2 / 3) * (pull[side] - end[side]);
  return [towards(from, 0), towards(from, 1), towards(to, 0), towards(to, 1), ...to];
}

/** Everything drawn, cut to its edges. Undefined when nothing was. */
export function inkContent(
  strokes: readonly (readonly Point[])[],
  width: number,
  color: Ink['color'],
): Ink | undefined {
  const points = strokes.flat();
  if (points.length === 0) return undefined;
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, top] = [least(xs) - width / 2, least(ys) - width / 2];
  return {
    type: 'strokes',
    color,
    size: [most(xs) + width / 2 - left, most(ys) + width / 2 - top],
    strokes: strokes
      .filter(({ length }) => length > 0)
      .map((stroke) => ({
        width,
        ...smoothStroke(stroke.map(([x, y]) => [x - left, y - top] as const)),
      })),
  };
}

// A long signature has more points than a function takes arguments on some phones.
const least = (values: readonly number[]) => values.reduce((a, b) => Math.min(a, b), Infinity);
const most = (values: readonly number[]) => values.reduce((a, b) => Math.max(a, b), -Infinity);
