import { parseRanges } from '@pdf-tools/ui';

export interface SplitOptions {
  readonly mode: 'ranges' | 'every' | 'bookmarks' | 'pages';
  readonly every: number;
}

export interface SplitSource {
  readonly count: number;
  /** As typed in the field, for splitting by ranges. */
  readonly rangeText: string;
  /** Pages that top-level bookmarks lead to, from 0. */
  readonly chapters: readonly number[];
}

/** The pages of each part, from 0, in order. */
export function splitGroups({ mode, every }: SplitOptions, source: SplitSource): number[][] {
  const { count } = source;
  const run = (first: number, end: number) =>
    Array.from({ length: end - first }, (_, index) => first + index);
  switch (mode) {
    case 'ranges': {
      const result = parseRanges(source.rangeText, count);
      // The button is not offered until the ranges can be read.
      if (!result.ok) throw new Error('The ranges cannot be read');
      return result.ranges.map(([first, last]) => run(first - 1, last));
    }
    case 'every': {
      const starts = run(0, Math.ceil(count / every)).map((part) => part * every);
      return starts.map((start) => run(start, Math.min(start + every, count)));
    }
    case 'bookmarks': {
      const starts = [...new Set([0, ...source.chapters])]
        .filter((page) => page < count)
        .sort((a, b) => a - b);
      return starts.map((start, index) => run(start, starts[index + 1] ?? count));
    }
    case 'pages':
      return run(0, count).map((page) => [page]);
  }
}

/** Names a part by the pages it has, which follow on from each other. */
export function partSuffix(pages: readonly number[]): string {
  const first = (pages[0] ?? 0) + 1;
  const last = (pages.at(-1) ?? 0) + 1;
  return first === last
    ? `-page-${String(first)}.pdf`
    : `-pages-${String(first)}-${String(last)}.pdf`;
}
