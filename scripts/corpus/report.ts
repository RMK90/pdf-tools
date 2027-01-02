import type { ErrorCounts } from '../arabic/cer.ts';

export const operationNames = [
  'open',
  'pageCount',
  'renderPage',
  'merge',
  'assemble',
  'assembleEach',
  'partsBySize',
  'saveReopen',
  'extractText',
  'readText',
  'reader',
  'blocks',
  'word',
  'excel',
  'compare',
  'redact',
  'inspect',
  'repair-arabic',
  'text-layer',
  'compress',
  'renderPicture',
  'protect',
  'unlock',
  'stamp',
  'annotate',
  'changeMarks',
  'addText',
  'changeLines',
  'copyPages',
  'fillForm',
  'flatten',
  'crop',
  'turn',
  'properties',
  'repair',
] as const;
export type OperationName = (typeof operationNames)[number];

export type OperationResult =
  | { readonly status: 'passed'; readonly ms: number }
  | { readonly status: 'failed'; readonly ms: number; readonly code: string }
  | { readonly status: 'skipped' };

/** Everything that is kept about a file. Ids and numbers only: never names, text or pictures. */
export interface FileResult {
  readonly id: string;
  readonly category: string;
  readonly operations: Partial<Record<OperationName, OperationResult>>;
  readonly memoryBytes?: number;
  readonly accuracy?: ErrorCounts;
  /** There is a ground truth, but no error rate could be made from it. */
  readonly notScored?: 'too-long' | 'not-a-text-file';
}

interface Percentiles {
  readonly p50: number;
  readonly p95: number;
  readonly max: number;
}

export interface Summary {
  readonly passRates: readonly {
    readonly operation: OperationName;
    readonly category: string;
    readonly passed: number;
    readonly total: number;
  }[];
  readonly failures: readonly {
    readonly operation: OperationName;
    readonly code: string;
    readonly ids: readonly string[];
  }[];
  readonly times: readonly ({ readonly operation: OperationName } & Percentiles)[];
  readonly memory: Percentiles | undefined;
  readonly accuracy: readonly {
    readonly category: string;
    readonly files: number;
    readonly characterErrorRate: number;
    readonly wordErrorRate: number;
  }[];
  readonly notScored: number;
}

/** The smallest value that is at least as large as the given share of all values. */
export function percentile(values: readonly number[], share: number): number | undefined {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((share / 100) * sorted.length) - 1)];
}

function percentiles(values: readonly number[]): Percentiles | undefined {
  const [p50, p95, max] = [50, 95, 100].map((share) => percentile(values, share));
  if (p50 === undefined || p95 === undefined || max === undefined) return undefined;
  return { p50, p95, max };
}

export function summarise(results: readonly FileResult[]): Summary {
  const outcomes = operationNames.flatMap((operation) =>
    results.flatMap(({ id, category, operations }) => {
      const result = operations[operation];
      return result === undefined || result.status === 'skipped'
        ? []
        : [{ operation, id, category, result }];
    }),
  );
  const failed = outcomes.flatMap(({ operation, id, result }) =>
    result.status === 'failed' ? [{ operation, id, code: result.code }] : [],
  );

  return {
    passRates: [
      ...Map.groupBy(outcomes, ({ operation, category }) => `${operation} ${category}`).values(),
    ].flatMap((group) => {
      const [first] = group;
      if (first === undefined) return [];
      const passed = group.filter(({ result }) => result.status === 'passed').length;
      const { operation, category } = first;
      return [{ operation, category, passed, total: group.length }];
    }),
    failures: [
      ...Map.groupBy(failed, ({ operation, code }) => `${operation} ${code}`).values(),
    ].flatMap((group) => {
      const [first] = group;
      if (first === undefined) return [];
      return [{ operation: first.operation, code: first.code, ids: group.map(({ id }) => id) }];
    }),
    times: operationNames.flatMap((operation) => {
      const all = outcomes.filter((outcome) => outcome.operation === operation);
      const values = percentiles(all.map(({ result }) => result.ms));
      return values === undefined ? [] : [{ operation, ...values }];
    }),
    memory: percentiles(results.flatMap(({ memoryBytes }) => memoryBytes ?? [])),
    accuracy: [...Map.groupBy(results, ({ category }) => category)].flatMap(([category, files]) => {
      const counts = files.flatMap(({ accuracy }) => accuracy ?? []);
      const sum = (key: keyof ErrorCounts) =>
        counts.reduce((total, entry) => total + entry[key], 0);
      if (counts.length === 0) return [];
      return [
        {
          category,
          files: counts.length,
          characterErrorRate: sum('characterErrors') / sum('characters'),
          wordErrorRate: sum('wordErrors') / sum('words'),
        },
      ];
    }),
    notScored: results.filter(({ notScored }) => notScored !== undefined).length,
  };
}

export function renderReport(summary: Summary): string {
  const { passRates, failures, times, memory, accuracy, notScored } = summary;
  const categories = [...new Set(passRates.map(({ category }) => category))];
  const operations = [...new Set(passRates.map(({ operation }) => operation))];
  const checked = passRates
    .filter(({ operation }) => operation === 'open')
    .reduce((sum, { total }) => sum + total, 0);

  const rate = (entries: Summary['passRates']) => {
    const total = entries.reduce((sum, entry) => sum + entry.total, 0);
    const passed = entries.reduce((sum, entry) => sum + entry.passed, 0);
    return total === 0 ? '-' : `${percent(passed / total)} (${String(passed)} of ${String(total)})`;
  };
  const ms = (value: number) => value.toFixed(0);
  const mb = (value: number) => (value / 1_000_000).toFixed(0);

  return [
    '# Test library report',
    `Files checked: ${String(checked)}.`,
    'This report holds ids and numbers only. The file `corpus/manifest.csv` tells which file an id stands for.',
    '## Passed',
    table(
      ['Operation', ...categories, 'All'],
      operations.map((operation) => {
        const own = passRates.filter((entry) => entry.operation === operation);
        const cells = categories.map((name) =>
          rate(own.filter(({ category }) => category === name)),
        );
        return [operation, ...cells, rate(own)];
      }),
    ),
    '## Failures',
    failures.length === 0
      ? 'None.'
      : table(
          ['Operation', 'Reason', 'Files', 'Ids'],
          failures.map(({ operation, code, ids }) => [
            operation,
            code,
            String(ids.length),
            ids.join(', '),
          ]),
        ),
    '## Text accuracy against ground truth',
    accuracy.length === 0
      ? 'No file with a ground truth was checked.'
      : table(
          ['Category', 'Files', 'Character error rate', 'Word error rate'],
          accuracy.map((entry) => [
            entry.category,
            String(entry.files),
            percent(entry.characterErrorRate),
            percent(entry.wordErrorRate),
          ]),
        ),
    ...(notScored === 0
      ? []
      : [
          `${String(notScored)} more files have a ground truth that is too long or is not a .txt file.`,
        ]),
    '## Time in milliseconds',
    'Several files run at the same time, so these times are higher than in a browser.',
    table(
      ['Operation', 'Half are faster than', '95% are faster than', 'Slowest'],
      times.map(({ operation, p50, p95, max }) => [operation, ms(p50), ms(p95), ms(max)]),
    ),
    '## Engine memory in MB',
    memory === undefined
      ? 'Not measured.'
      : table(
          ['Half need less than', '95% need less than', 'Most'],
          [[mb(memory.p50), mb(memory.p95), mb(memory.max)]],
        ),
  ]
    .join('\n\n')
    .concat('\n');
}

const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

function table(head: readonly string[], rows: readonly (readonly string[])[]): string {
  return [head, head.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n');
}
