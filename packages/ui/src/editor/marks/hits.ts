import type { FileMarkOnPage } from '@pdf-tools/pdf-core';

interface Spot {
  readonly x: number;
  readonly y: number;
}
interface Box extends Spot {
  readonly width: number;
  readonly height: number;
}

/** In points: how near to a line counts as on it. */
const NEAR = 5;

const isIn = ({ x, y, width, height }: Box, at: Spot, by = 0) =>
  at.x >= x - by && at.x <= x + width + by && at.y >= y - by && at.y <= y + height + by;

/** Whether a click there is on the mark. What is only framed by it stays free for clicks of its own. */
export function isOnMark({ box, areas, lines, isHollow, kind }: FileMarkOnPage, at: Spot): boolean {
  if (areas !== undefined) return areas.some((area) => isIn(area, at));
  if (lines !== undefined) return lines.some((line) => farFrom(line, at) <= NEAR);
  if (!isHollow) return isIn(box, at);
  if (kind === 'oval') {
    const [a, b] = [box.width / 2, box.height / 2];
    const [x, y] = [at.x - box.x - a, at.y - box.y - b];
    const from = Math.hypot(x, y);
    // How far the oval is from its middle in that direction.
    const edge = from === 0 ? Infinity : (a * b * from) / Math.hypot(b * x, a * y);
    return Math.abs(from - edge) <= NEAR;
  }
  return isIn(box, at, NEAR) && !isIn(box, at, -NEAR);
}

function farFrom(line: readonly (readonly [number, number])[], { x, y }: Spot): number {
  let least = Infinity;
  for (const [nth, [x0, y0]] of line.entries()) {
    const [x1, y1] = line[nth + 1] ?? [x0, y0];
    const [dx, dy] = [x1 - x0, y1 - y0];
    const length = dx * dx + dy * dy;
    const share =
      length === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / length));
    least = Math.min(least, Math.hypot(x - x0 - share * dx, y - y0 - share * dy));
  }
  return least;
}
