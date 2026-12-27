import type { PageContent } from './content/types.ts';

/** Words in a row that count as the same text when two pages have them. */
const RUN = 4;

/** Where a sentence names another page, see "Question" in "content/types.ts". */
export const LINK = '{page}';

/** What a page says between its header and its links, as one text. */
export function bodyText({ h1, intro, howTo, details, faq, goodToKnow }: PageContent): string {
  return [
    h1,
    intro,
    ...howTo,
    ...(details === undefined
      ? []
      : [
          details.heading,
          details.note,
          ...details.items.flatMap(({ name, text }) => [name, text]),
          details.next.text.replace(LINK, ''),
        ]),
    ...faq.flatMap(({ question, answer }) => [question, answer]),
    ...goodToKnow,
  ].join('\n');
}

/**
 * The share of the shorter text that the other one has too, from 0 to 1. Numbers all count as the
 * same, so that a page is not new because it says 200 where another says 100.
 */
export function sharedShare(first: string, second: string): number {
  const [a, b] = [runsOf(first), runsOf(second)];
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  if (small.size === 0) return 0;
  return [...small].filter((run) => large.has(run)).length / small.size;
}

function runsOf(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/\d+(?:[.,]\d+)*/g, '#')
    .match(/[\p{L}\p{M}]+|#/gu);
  const runs = new Set<string>();
  for (let at = 0; at + RUN <= (words?.length ?? 0); at++) {
    runs.add(words?.slice(at, at + RUN).join(' ') ?? '');
  }
  return runs;
}
