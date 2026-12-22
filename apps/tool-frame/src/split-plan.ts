import { parseRanges, partStarts, type SplitOptions } from '@pdf-tools/ui';

export type { SplitOptions };

export interface SplitSource {
  readonly count: number;
  /** As typed in the field, for splitting by ranges. */
  readonly rangeText: string;
  /** Pages that top-level bookmarks lead to, from 0. */
  readonly chapters: readonly number[];
}

/** The pages of each part, from 0, in order. */
export function splitGroups(options: SplitOptions, source: SplitSource): number[][] {
  const { count } = source;
  const run = (first: number, end: number) =>
    Array.from({ length: end - first }, (_, index) => first + index);
  switch (options.mode) {
    case 'ranges': {
      const result = parseRanges(source.rangeText, count);
      // The button is not offered until the ranges can be read.
      if (!result.ok) throw new Error('The ranges cannot be read');
      return result.ranges.map(([first, last]) => run(first - 1, last));
    }
    case 'every':
    case 'bookmarks': {
      const starts = partStarts(options, count, source.chapters) ?? [];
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
