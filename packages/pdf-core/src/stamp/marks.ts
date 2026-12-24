import type { Color, StampContent } from './index.ts';

export const marks = ['tick', 'cross', 'dot'] as const;
export type Mark = (typeof marks)[number];

/** Every mark is drawn in a square with sides of this length, and made larger or smaller on a page. */
export const MARK_SIZE = 20;

/** Lines, not letters: they look the same everywhere, and are not found as text. */
export function markContent(mark: Mark, color: Color): Extract<StampContent, { type: 'strokes' }> {
  return { type: 'strokes', size: [MARK_SIZE, MARK_SIZE], color, strokes: STROKES[mark] };
}

type Strokes = Extract<StampContent, { type: 'strokes' }>['strokes'];
type Point = readonly [number, number];

const straight = (width: number, start: Point, ...points: readonly Point[]): Strokes[number] => ({
  width,
  start,
  curves: points.map((to, at) => {
    const from = points[at - 1] ?? start;
    return [...from, ...to, ...to] as const;
  }),
});

/** A ring as wide as its radius, which leaves no hole. */
function disc(radius: number): Strokes[number] {
  const [middle, ring] = [MARK_SIZE / 2, radius / 2];
  // How far the points that pull a quarter of a circle are from its ends.
  const pull = ring * 0.5523;
  const at = (x: number, y: number) => [middle + x, middle + y] as const;
  return {
    // A little wider, so that no line is seen in the middle.
    width: radius * 1.02,
    start: at(ring, 0),
    curves: [
      [...at(ring, pull), ...at(pull, ring), ...at(0, ring)],
      [...at(-pull, ring), ...at(-ring, pull), ...at(-ring, 0)],
      [...at(-ring, -pull), ...at(-pull, -ring), ...at(0, -ring)],
      [...at(pull, -ring), ...at(ring, -pull), ...at(ring, 0)],
    ],
  };
}

const STROKES: Readonly<Record<Mark, Strokes>> = {
  tick: [straight(2.6, [3, 11], [8, 16], [17, 4])],
  cross: [straight(2.6, [4, 4], [16, 16]), straight(2.6, [16, 4], [4, 16])],
  dot: [disc(6)],
};
