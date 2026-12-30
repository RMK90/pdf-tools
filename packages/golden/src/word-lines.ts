import { readPagesOf, type WordFile } from '@pdf-tools/pdf-core';

/** What a Word file says, with the labels that Word counts, and what it does not have. */
export async function linesOfWord(result: WordFile): Promise<string[]> {
  if (result.outcome === 'nothing') return [`nothing | ${result.why}`];
  const { file, differs, scans, forms, unreadable, tables, headers, margins } = result;
  const lists = Object.entries({ scans, forms, unreadable, tables });
  // Only where there are any, so that the files of all other cases stay as they are.
  const leftOut = Object.entries({ headers, margins }).filter(([, of]) => of.length > 0);
  const pages = readPagesOf(new Uint8Array(await file.arrayBuffer()));
  return [
    ...[...lists, ...leftOut].map(
      ([what, of]) => `${what} | ${of.map((page) => page + 1).join(' ')}`,
    ),
    ...differs.map(({ page, ...how }) => `differs | ${String(page + 1)} | ${JSON.stringify(how)}`),
    ...[...pages].flatMap(([page, paragraphs]) => [
      `page ${String(page + 1)}`,
      ...paragraphs.map(({ label, text }) => (label ? `${label.text} | ${text}` : text)),
    ]),
  ];
}
