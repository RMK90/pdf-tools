import { readXlsx, shownNumber, type ExcelFile } from '@pdf-tools/pdf-core';

/** What an Excel file says, sheet by sheet, and what it does not have. A number has "#" before it. */
export async function linesOfExcel(result: ExcelFile): Promise<string[]> {
  if (result.outcome === 'nothing') return [`nothing | ${result.why}`];
  const { file, differs, byFile, tables, unsure, scans, forms, unreadable } = result;
  const lists = Object.entries({ tables, unsure, scans, forms, unreadable });
  return [
    ...lists.map(([what, of]) => `${what} | ${of.map((page) => page + 1).join(' ')}`),
    ...(byFile.length === 0 ? [] : [`by the file | ${byFile.map((page) => page + 1).join(' ')}`]),
    ...differs.map(({ page, ...how }) => `differs | ${String(page + 1)} | ${JSON.stringify(how)}`),
    ...(await readXlsx(file)).flatMap(({ name, isFromRight, frozen, merged, cells }) => [
      `${name} | ${isFromRight ? 'from the right' : 'from the left'} | ${String(frozen)} | ${merged.join(' ')}`,
      ...[...cells].map(([place, cell]) => {
        const number = cell.kind === 'number' ? `#${shownNumber(cell.value, cell.format)}` : '';
        return `${place} | ${cell.kind === 'text' ? cell.text : number}`;
      }),
    ]),
  ];
}
