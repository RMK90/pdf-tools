import { z } from 'zod';
import { parseCsv, formatCsv } from './csv.ts';

/** The folders of the library. Ids start with the prefix, so an id never tells a file name. */
export const categories: Readonly<Record<string, { prefix: string; lang: ManifestRow['lang'] }>> = {
  'ar-digital': { prefix: 'ar-dig', lang: 'ar' },
  'ar-scanned': { prefix: 'ar-scan', lang: 'ar' },
  'en-digital': { prefix: 'en-dig', lang: 'en' },
  'en-scanned': { prefix: 'en-scan', lang: 'en' },
  mixed: { prefix: 'mixed', lang: 'mixed' },
  forms: { prefix: 'form', lang: '' },
  bank: { prefix: 'bank', lang: '' },
  tables: { prefix: 'table', lang: '' },
  large: { prefix: 'large', lang: '' },
  edge: { prefix: 'edge', lang: '' },
};

const columns = [
  'id',
  'path',
  'category',
  'lang',
  'kind',
  'pages',
  'bytes',
  'source',
  'password',
  'ground_truth',
  'notes',
] as const;

/** One line of corpus/manifest.csv. Everything is text, as in the file. */
export interface ManifestRow extends Record<(typeof columns)[number], string> {
  lang: 'ar' | 'en' | 'mixed' | '';
  kind: 'digital' | 'scanned' | '';
}

export interface ScannedFile {
  readonly path: string;
  readonly category: string;
  readonly bytes: number;
  /** Missing if the file could not be opened. */
  readonly pages?: number;
  readonly kind?: 'digital' | 'scanned';
}

export interface ParsedManifest {
  readonly rows: ManifestRow[];
  readonly problems: string[];
}

export function parseManifest(text: string): ParsedManifest {
  const [header = [], ...lines] = parseCsv(text);
  const missing = columns.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    return { rows: [], problems: [`Line 1: these columns are missing: ${missing.join(', ')}`] };
  }

  const rows: ManifestRow[] = [];
  const problems: string[] = [];
  for (const [index, values] of lines.entries()) {
    if (values.every((value) => value === '')) continue;
    if (values.length !== header.length) {
      problems.push(
        `Line ${String(index + 2)}: ${String(values.length)} values instead of ${String(header.length)}`,
      );
      continue;
    }
    // Wrong values are kept here. validateManifest reports them together with the id of the row.
    const entries = columns.map((column) => [column, values[header.indexOf(column)] ?? '']);
    rows.push(Object.fromEntries(entries) as ManifestRow);
  }
  return { rows, problems };
}

export function formatManifest(rows: readonly ManifestRow[], delimiter?: string): string {
  return formatCsv(
    [columns, ...rows.map((row) => columns.map((column) => row[column]))],
    delimiter,
  );
}

/** Adds new files and refreshes what the scan found out. Leaves alone what a person typed. */
export function mergeScan(
  existing: readonly ManifestRow[],
  scanned: readonly ScannedFile[],
): ManifestRow[] {
  const rows = existing.map((row) => ({ ...row }));
  const byPath = new Map(rows.map((row) => [row.path, row]));

  for (const file of scanned) {
    const known = byPath.get(file.path);
    const bytes = String(file.bytes);
    if (known !== undefined) {
      const isChanged = known.bytes !== bytes;
      known.bytes = bytes;
      known.pages = file.pages?.toString() ?? (isChanged ? '' : known.pages);
      known.kind = file.kind ?? (isChanged ? '' : known.kind);
      continue;
    }
    const { prefix, lang } = categories[file.category] ?? { prefix: 'other', lang: '' };
    rows.push({
      id: nextId(rows, prefix),
      path: file.path,
      category: file.category,
      lang,
      kind: file.kind ?? '',
      pages: file.pages?.toString() ?? '',
      bytes,
      source: '',
      password: '',
      ground_truth: '',
      notes: '',
    });
  }
  return rows;
}

/** One more than the highest number in use, so that an id is never given to a second file. */
function nextId(rows: readonly ManifestRow[], prefix: string): string {
  const numbers = rows.map(({ id }) => {
    const [, number] = new RegExp(`^${prefix}-(\\d+)$`).exec(id) ?? [];
    return Number(number ?? 0);
  });
  return `${prefix}-${String(Math.max(0, ...numbers) + 1).padStart(3, '0')}`;
}

/** Reports show ids, so an id must not hold anything a person made up. */
export function hasValidId({ id, category }: Pick<ManifestRow, 'id' | 'category'>): boolean {
  const { prefix } = categories[category] ?? {};
  return prefix !== undefined && new RegExp(`^${prefix}-\\d{3,}$`).test(id);
}

const wholeNumber = z.string().regex(/^([1-9]\d*)?$/, 'must be a whole number, or empty');
const isInside = (file: string) =>
  !file.startsWith('/') && !/^[a-z]:|\\/i.test(file) && !file.split('/').includes('..');
const rowSchema = z.object({
  category: z.string().refine((name) => name in categories, 'is not one of the known folders'),
  lang: z.enum(['ar', 'en', 'mixed', ''], 'must be ar, en, mixed or empty'),
  kind: z.enum(['digital', 'scanned', ''], 'must be digital, scanned or empty'),
  pages: wholeNumber,
  bytes: wholeNumber,
  ground_truth: z.string().refine(isInside, 'must be a path inside the library, with /'),
});

/** Lists what is wrong, by id. Never names a file, so the list can be passed on. */
export function validateManifest(
  rows: readonly ManifestRow[],
  exists: (path: string) => boolean,
): string[] {
  const problems: string[] = [];
  const [ids, paths] = [new Set<string>(), new Set<string>()];

  for (const [index, row] of rows.entries()) {
    const isKnownCategory = row.category in categories;
    const isIdValid = hasValidId(row);
    const name = isIdValid || !isKnownCategory ? row.id : `Entry ${String(index + 1)}`;
    const report = (problem: string) => problems.push(`${name}: ${problem}`);

    const result = rowSchema.safeParse(row);
    for (const issue of result.error?.issues ?? []) {
      report(`${issue.path.join('.')} ${issue.message}`);
    }
    if (isKnownCategory && !isIdValid) report('id must be the one that corpus:scan gave');
    if (isKnownCategory && !(isInside(row.path) && row.path.startsWith(`${row.category}/`))) {
      report('path must be inside the folder of its category');
    } else if (isKnownCategory && !exists(row.path)) {
      report('the file does not exist');
    }
    if (row.ground_truth !== '' && isInside(row.ground_truth) && !exists(row.ground_truth)) {
      report('the ground_truth file does not exist');
    }
    if (ids.has(row.id)) report('this id is used more than once');
    if (paths.has(row.path)) report('this path is listed more than once');
    ids.add(row.id);
    paths.add(row.path);
  }
  return problems;
}
