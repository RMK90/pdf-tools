import { expect, test } from 'vitest';
import { hasLoop, ROWS, stripOf, type Strip } from './digit-strip.ts';

/** Paper with boxes of ink on it, each as left, top, right and bottom. */
function paper(
  width: number,
  height: number,
  boxes: readonly (readonly [number, number, number, number])[],
  [ink, white] = [0, 255],
) {
  const dots = new Uint8Array(width * height).fill(white);
  for (const [x0, y0, x1, y1] of boxes)
    for (let y = y0; y < y1; y++) dots.fill(ink, y * width + x0, y * width + x1);
  return { width, height, dots };
}
/** From which row to which there is ink. */
function inkRows({ columns, dots }: Strip) {
  const rows = Array.from({ length: ROWS }, (_, row) => row).filter((row) =>
    dots.subarray(row * columns, (row + 1) * columns).some((one) => one > 0.5),
  );
  return [rows[0], rows.at(-1)];
}
const line = { tall: 30, middle: 30 };

test('digits of any size are equally tall, in the middle', () => {
  const small = stripOf(paper(60, 60, [[20, 25, 26, 37]]), { tall: 18, middle: 30 });
  const large = stripOf(paper(120, 120, [[40, 30, 60, 70]]), { tall: 60, middle: 60 });
  expect(inkRows(small)).toEqual([5, 22]);
  expect(inkRows(large)).toEqual([5, 22]);
});
test('a bracket or a letter beside digits does not make them smaller', () => {
  const digits = [20, 32, 44].map((x) => [x, 20, x + 6, 40] as const);
  const [alone, beside] = [digits, [...digits, [56, 12, 60, 50] as const]].map((boxes) =>
    stripOf(paper(80, 60, boxes), line),
  );
  expect(beside?.columns).toBe(alone?.columns);
});
test('a dot alone keeps its size and its height in the line', () => {
  const nought = stripOf(paper(50, 60, [[20, 27, 26, 33]]), line);
  const stop = stripOf(paper(50, 60, [[20, 35, 25, 40]]), line);
  expect(inkRows(nought)).toEqual([11, 16]);
  expect(inkRows(stop)[0]).toBeGreaterThan(17);
});
test('pale ink counts as ink', () => {
  const { dots } = stripOf(paper(50, 60, [[20, 20, 30, 40]], [110, 240]), line);
  expect(Math.max(...dots)).toBeGreaterThan(0.95);
});

test('a loop is paper with ink all around it', () => {
  const nine = [
    [20, 20, 34, 24],
    [20, 20, 24, 32],
    [20, 28, 34, 32],
    [30, 20, 34, 44],
  ] as const;
  const [closed, open] = [nine, nine.slice(0, 2).concat(nine.slice(3))].map((boxes) =>
    stripOf(paper(60, 60, boxes), { tall: 30, middle: 32 }),
  );
  expect(closed && hasLoop(closed, 0.5)).toBe(true);
  expect(open && hasLoop(open, 0.5)).toBe(false);
  // Beside the digit too, and where there is no ink at all.
  expect(closed && hasLoop(closed, 0.4)).toBe(true);
  expect(hasLoop({ columns: 20, dots: new Float32Array(20 * ROWS) }, 0.5)).toBe(false);
});
