import { readPagesOf, type WordFile } from '@pdf-tools/pdf-core';

/** What a Word file says, with the labels that Word counts, and what it does not have. */
export async function linesOfWord(result: WordFile): Promise<string[]> {
  if (result.outcome === 'nothing') return [`nothing | ${result.why}`];
  const { file, differs, scans, forms, unreadable, tables } = result;
  const lists = Object.entries({ scans, forms, unreadable, tables });
  const pages = readPagesOf(new Uint8Array(await file.arrayBuffer()));
  return [
    ...lists.map(([what, of]) => `${what} | ${of.map((page) => page + 1).join(' ')}`),
    ...differs.map(({ page, ...how }) => `differs | ${String(page + 1)} | ${JSON.stringify(how)}`),
    ...[...pages].flatMap(([page, paragraphs]) => [
      `page ${String(page + 1)}`,
      ...paragraphs.map(({ label, text }) => (label ? `${label.text} | ${text}` : text)),
    ]),
  ];
}
