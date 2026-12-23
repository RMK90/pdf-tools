import { formatCsv, parseCsv } from '../corpus/csv.ts';
import { documents } from './documents.ts';

export const TASKS = ['pdf-to-word', 'ocr-or-text', 'compress', 'edit-line'] as const;
export type Task = (typeof TASKS)[number];
/** The tasks of the quick round. */
export const QUICK_TASKS: readonly Task[] = ['pdf-to-word', 'ocr-or-text'];

const COLUMNS = ['site', 'task', 'file_id', 'score', 'free_or_paid', 'uploaded', 'notes'] as const;
export type Row = Readonly<Record<(typeof COLUMNS)[number], string>>;

const keyOf = ({ site, task, file_id }: Row) => [site, task, file_id].join('\n');
const isFilled = (row: Row) =>
  [row.score, row.free_or_paid, row.uploaded, row.notes].some((value) => value.trim() !== '');

/** One row for each site, task and file. Rows that the owner has filled in are always kept. */
export function planRecord(
  sites: readonly string[],
  round: 'quick' | 'full',
  existing: readonly Row[],
): Row[] {
  const tasks = round === 'quick' ? QUICK_TASKS : TASKS;
  const files = documents.filter(({ isQuick }) => round === 'full' || isQuick === true);
  const known = new Map(existing.map((row) => [keyOf(row), row]));
  const planned = sites.flatMap((site) =>
    tasks.flatMap((task) =>
      files.map(({ id }): Row => {
        const empty = { score: '', free_or_paid: '', uploaded: '', notes: '' };
        const row = { site, task, file_id: id, ...empty };
        return known.get(keyOf(row)) ?? row;
      }),
    ),
  );
  const keys = new Set(planned.map(keyOf));
  return [...planned, ...existing.filter((row) => isFilled(row) && !keys.has(keyOf(row)))];
}

export const formatRecord = (rows: readonly Row[], delimiter = ','): string =>
  formatCsv([COLUMNS, ...rows.map((row) => COLUMNS.map((column) => row[column]))], delimiter);

export function parseRecord(text: string): Row[] {
  const [header = [], ...rows] = parseCsv(text);
  if (COLUMNS.some((column, index) => header[index]?.trim() !== column)) {
    throw new Error(`record.csv must have these columns: ${COLUMNS.join(', ')}`);
  }
  return rows
    .filter((values) => values.some((value) => value.trim() !== ''))
    .map((values) => {
      const at = (column: (typeof COLUMNS)[number]) => values[COLUMNS.indexOf(column)] ?? '';
      return {
        site: at('site'),
        task: at('task'),
        file_id: at('file_id'),
        score: at('score'),
        free_or_paid: at('free_or_paid'),
        uploaded: at('uploaded'),
        notes: at('notes'),
      };
    });
}
