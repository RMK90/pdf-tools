export interface SplitOptions {
  readonly mode: 'ranges' | 'every' | 'bookmarks' | 'pages';
  readonly every: number;
}

/**
 * The pages, from 0, at which each part of a split begins, when the split decides them: every few
 * pages, or at bookmarks. Typed ranges and single pages need no marks.
 */
export function partStarts(
  { mode, every }: SplitOptions,
  count: number,
  chapters: readonly number[],
): number[] | undefined {
  switch (mode) {
    case 'every':
      return Array.from({ length: Math.ceil(count / every) }, (_, part) => part * every);
    case 'bookmarks':
      return [...new Set([0, ...chapters])].filter((page) => page < count).sort((a, b) => a - b);
    case 'ranges':
    case 'pages':
      return undefined;
  }
}
