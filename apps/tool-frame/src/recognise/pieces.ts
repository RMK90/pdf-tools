import type { Grey } from './picture.ts';

/** The light that parts ink from paper best, by the rule of Otsu, as the engine itself parts them. */
export function inkLimit(dots: Uint8Array): number {
  const seen = new Float64Array(256);
  for (const value of dots) seen[value] = (seen[value] ?? 0) + 1;
  const all = seen.reduce((sum, count, value) => sum + count * value, 0);
  let [limit, most, below, sum] = [0, 0, 0, 0];
  for (let value = 0; value < 255; value++) {
    below += seen[value] ?? 0;
    sum += (seen[value] ?? 0) * value;
    const above = dots.length - below;
    if (below === 0 || above === 0) continue;
    const apart = below * above * (sum / below - (all - sum) / above) ** 2;
    if (apart > most) [most, limit] = [apart, value];
  }
  return limit;
}

/** How many pieces of ink a page has that do not touch: letters, their dots, and specks. */
export function piecesOf({ width, height, dots }: Grey): number {
  const limit = inkLimit(dots);
  /** Each run of ink belongs to a piece, and pieces that meet become one. */
  const into: number[] = [];
  const rootOf = (piece: number): number => {
    let root = piece;
    while (into[root] !== root) root = into[root] ?? root;
    let at = piece;
    while (at !== root) {
      const next = into[at] ?? root;
      into[at] = root;
      at = next;
    }
    return root;
  };
  let count = 0;
  let above = new Int32Array(width + 2).fill(-1);
  let row = new Int32Array(width + 2).fill(-1);
  for (let y = 0; y < height; y++) {
    let own = -1;
    for (let x = 0; x < width; x++) {
      if ((dots[y * width + x] ?? 255) > limit) {
        own = -1;
        row[x + 1] = -1;
        continue;
      }
      // "above" has a place more on both sides, so x is the one at the left of the dot above.
      for (let near = x; near <= x + 2; near++) {
        const piece = above[near] ?? -1;
        if (piece < 0) continue;
        const root = rootOf(piece);
        if (own < 0) own = root;
        else if (rootOf(own) !== root) {
          into[root] = rootOf(own);
          count--;
        }
      }
      if (own < 0) {
        own = into.length;
        into.push(own);
        count++;
      }
      row[x + 1] = own;
    }
    [above, row] = [row, above];
  }
  return count;
}
