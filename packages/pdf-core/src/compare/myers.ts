/** Places in both lists of something that is the same. */
export type Match = readonly [before: number, after: number];

/** Lists that differ in more places than this share nothing worth showing. Keeps time and memory small. */
const MOST_CHANGES = 2000;

/** What two lists share, in order, by the algorithm of Myers (1986): the fewest changes. */
export function matches(before: readonly unknown[], after: readonly unknown[]): Match[] {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let [endBefore, endAfter] = [before.length, after.length];
  while (endBefore > start && endAfter > start && before[endBefore - 1] === after[endAfter - 1]) {
    endBefore--;
    endAfter--;
  }
  const found: Match[] = [];
  for (let at = 0; at < start; at++) found.push([at, at]);
  for (const [a, b] of middle(before.slice(start, endBefore), after.slice(start, endAfter)))
    found.push([a + start, b + start]);
  for (let at = 0; endBefore + at < before.length; at++)
    found.push([endBefore + at, endAfter + at]);
  return found;
}

function middle(before: readonly unknown[], after: readonly unknown[]): Match[] {
  const [n, m] = [before.length, after.length];
  if (n === 0 || m === 0) return [];
  const most = Math.min(n + m, MOST_CHANGES);
  /** How far each diagonal has come. Diagonal k is at place k + most + 1. */
  const reach = new Int32Array(2 * most + 3);
  const centre = most + 1;
  const steps: Int32Array[] = [];
  for (let changes = 0; changes <= most; changes++) {
    steps.push(reach.slice(centre - changes - 1, centre + changes + 2));
    for (let k = -changes; k <= changes; k += 2) {
      const [left = 0, right = 0] = [reach[centre + k - 1], reach[centre + k + 1]];
      const isDown = k === -changes || (k !== changes && left < right);
      let a = isDown ? right : left + 1;
      let b = a - k;
      while (a < n && b < m && before[a] === after[b]) {
        a++;
        b++;
      }
      reach[centre + k] = a;
      if (a >= n && b >= m) return wayBack(steps, n, m);
    }
  }
  return [];
}

/** From the end to the start, along the diagonals that were taken. */
function wayBack(steps: readonly Int32Array[], n: number, m: number): Match[] {
  const found: Match[] = [];
  let [a, b] = [n, m];
  for (let changes = steps.length - 1; changes >= 0; changes--) {
    const reach = steps[changes];
    const at = (k: number) => reach?.[k + changes + 1] ?? 0;
    const k = a - b;
    const isDown = k === -changes || (k !== changes && at(k - 1) < at(k + 1));
    const from = isDown ? k + 1 : k - 1;
    const [x, y] = changes === 0 ? [0, 0] : [at(from), at(from) - from];
    while (a > x && b > y) found.push([--a, --b]);
    [a, b] = [x, y];
  }
  return found.reverse();
}
