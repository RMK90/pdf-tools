import * as mupdf from 'mupdf';
import { readText } from './text.ts';

export interface PageDifference {
  /** Counted from 0. Undefined for a page that only the other file has. */
  readonly a: number | undefined;
  readonly b: number | undefined;
  readonly removed: string[];
  readonly added: string[];
  /** Share of the page that looks different, from 0 to 1. */
  readonly picture: number;
}

/** Myers' algorithm on words, given up after "most" steps: the pages are then simply different. */
export function wordDifference(a: readonly string[], b: readonly string[], most = 2000) {
  let [start, endA, endB] = [0, a.length, b.length];
  while (start < endA && start < endB && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1])
    [endA, endB] = [endA - 1, endB - 1];
  const [x, y] = [a.slice(start, endA), b.slice(start, endB)];
  const limit = Math.min(most, x.length + y.length);
  const reach = new Int32Array(2 * limit + 3);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= limit; d++) {
    trace.push(reach.slice());
    for (let k = -d; k <= d; k += 2) {
      const at = k + limit + 1;
      let i =
        k === -d || (k !== d && (reach[at - 1] ?? 0) < (reach[at + 1] ?? 0))
          ? (reach[at + 1] ?? 0)
          : (reach[at - 1] ?? 0) + 1;
      while (i < x.length && i - k < y.length && x[i] === y[i - k]) i++;
      reach[at] = i;
      if (i < x.length || i - k < y.length) continue;
      const removed: string[] = [];
      const added: string[] = [];
      let [p, q] = [x.length, y.length];
      for (let step = d; step > 0; step--) {
        const before = trace[step] ?? reach;
        const diagonal = p - q;
        const index = diagonal + limit + 1;
        const isDown =
          diagonal === -step ||
          (diagonal !== step && (before[index - 1] ?? 0) < (before[index + 1] ?? 0));
        const previous = diagonal + (isDown ? 1 : -1);
        p = before[previous + limit + 1] ?? 0;
        q = p - previous;
        if (isDown) added.push(y[q] ?? '');
        else removed.push(x[p] ?? '');
      }
      return { removed: removed.reverse(), added: added.reverse() };
    }
  }
  return { removed: x, added: y };
}

/** Which page of one file belongs to which of the other, so that a page put in moves nothing. */
export function matchPages(
  a: readonly string[][],
  b: readonly string[][],
): [number | undefined, number | undefined][] {
  const bags = [a, b].map((pages) => pages.map((words) => new Set(words)));
  const alike = (i: number, j: number) => {
    const [first, second] = [bags[0]?.[i] ?? new Set(), bags[1]?.[j] ?? new Set()];
    if (first.size + second.size === 0) return 0.6;
    let both = 0;
    for (const word of first) if (second.has(word)) both++;
    return (2 * both) / (first.size + second.size);
  };
  // Pages are looked for near their place only, so that long files take time in proportion.
  const BAND = 20 + Math.abs(a.length - b.length);
  const width = b.length + 1;
  const best = new Float32Array((a.length + 1) * width);
  const way = new Uint8Array((a.length + 1) * width);
  for (let i = a.length; i >= 0; i--)
    for (let j = b.length; j >= 0; j--) {
      if (i === a.length && j === b.length) continue;
      const at = i * width + j;
      const down = i < a.length ? (best[at + width] ?? 0) : -1;
      const right = j < b.length ? (best[at + 1] ?? 0) : -1;
      const score = i < a.length && j < b.length && Math.abs(i - j) <= BAND ? alike(i, j) : 0;
      const pair = score > 0.4 ? score + (best[at + width + 1] ?? 0) : -1;
      best[at] = Math.max(down, right, pair);
      way[at] = pair >= down && pair >= right ? 0 : down >= right ? 1 : 2;
    }
  const pairs: [number | undefined, number | undefined][] = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    const step = way[i * width + j];
    if (step === 0) pairs.push([i++, j++]);
    else if (step === 1) pairs.push([i++, undefined]);
    else pairs.push([undefined, j++]);
  }
  return pairs;
}

const grey = (page: mupdf.Page, scale: number) =>
  page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceGray, false, true);

/** Share of squares of 8 by 8 pixels in which something differs clearly. */
export function pictureDifference(a: mupdf.Page, b: mupdf.Page, scale: number): number {
  const [first, second] = [grey(a, scale), grey(b, scale)];
  try {
    const [width, height] = [first.getWidth(), first.getHeight()];
    if (width !== second.getWidth() || height !== second.getHeight()) return 1;
    const [p, q, stride] = [first.getPixels(), second.getPixels(), first.getStride()];
    let [different, all] = [0, 0];
    for (let top = 0; top < height; top += 8)
      for (let left = 0; left < width; left += 8) {
        all++;
        let count = 0;
        for (let y = top; y < Math.min(height, top + 8); y++)
          for (let x = left; x < Math.min(width, left + 8); x++)
            if (Math.abs((p[y * stride + x] ?? 0) - (q[y * stride + x] ?? 0)) > 48) count++;
        if (count > 2) different++;
      }
    return different / all;
  } finally {
    first.destroy();
    second.destroy();
  }
}

export function compare(a: mupdf.Document, b: mupdf.Document, scale = 1): PageDifference[] {
  const [first, second] = [a, b].map((document) =>
    Array.from({ length: document.countPages() }, (_, at) => {
      const page = document.loadPage(at);
      try {
        return readText(page).split(/\s+/).filter(Boolean);
      } finally {
        page.destroy();
      }
    }),
  ) as [string[][], string[][]];
  return matchPages(first, second).map(([i, j]) => {
    const { removed, added } = wordDifference(first[i ?? -1] ?? [], second[j ?? -1] ?? []);
    if (i === undefined || j === undefined) return { a: i, b: j, removed, added, picture: 1 };
    const pages = [a.loadPage(i), b.loadPage(j)] as const;
    const picture = pictureDifference(...pages, scale);
    pages.forEach((page) => {
      page.destroy();
    });
    return { a: i, b: j, removed, added, picture };
  });
}
