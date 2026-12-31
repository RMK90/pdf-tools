import { placedWords, type OutlineEntry, type PageToRead } from '@pdf-tools/pdf-core';

type Goal = NonNullable<OutlineEntry['to']> | { readonly address: string };

const placeOf = (box: readonly number[]) => box.map(Math.round).join(' ');
const goalOf = (to: Goal | undefined) => {
  if (to === undefined) return 'nowhere';
  if ('address' in to) return to.address;
  return `page ${String(to.page)} at ${String(Math.round(to.share * 100))}%`;
};

/** What the editor has of a file to read, one line for each word, link and bookmark. */
export function linesOfReader(
  pages: readonly PageToRead[],
  outline: readonly OutlineEntry[],
): string[] {
  return [
    ...pages.flatMap(({ text, links }, page) => [
      ...placedWords(text).map(
        ({ text: word, line, from, box }) =>
          `word | ${[page, line, from].map(String).join(' ')} | "${word}" | ${placeOf(box)}`,
      ),
      ...links.map(({ box, to }) => `link | ${String(page)} | ${placeOf(box)} | ${goalOf(to)}`),
    ]),
    ...outline.map(
      ({ title, level, to }) => `bookmark | ${String(level)} | "${title}" | ${goalOf(to)}`,
    ),
  ];
}
