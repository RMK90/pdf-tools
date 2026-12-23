import { documents } from './documents.ts';
import { QUICK_TASKS, TASKS, type Row } from './record.ts';

/** From docs/TEST_LIBRARY.md: a gap is real at this average or lower, on this many tasks. */
const GAP_AVERAGE = 2;
const GAP_TASKS = 2;
/** The quick round measures less, so it needs a clear result to say that there is no gap. */
const NO_GAP_QUICK = 2.5;

export interface Verdict {
  readonly round: 'quick' | 'full';
  readonly gap: 'shown' | 'not-shown' | 'full-round-needed' | 'unfinished';
  /** Rows without a score. */
  readonly open: number;
}

const average = (rows: readonly Row[]): number | undefined => {
  const scores = rows.filter(({ score }) => score.trim() !== '').map(({ score }) => Number(score));
  return scores.length === 0
    ? undefined
    : scores.reduce((sum, score) => sum + score, 0) / scores.length;
};
const ofTask = (rows: readonly Row[], task: string) => rows.filter((row) => row.task === task);

const quickFiles = new Set(documents.filter(({ isQuick }) => isQuick).map(({ id }) => id));
const isQuickRow = ({ task, file_id }: Row) =>
  QUICK_TASKS.some((quick) => quick === task) && quickFiles.has(file_id);

export function verdictOf(rows: readonly Row[]): Verdict {
  const round = rows.every(isQuickRow) ? 'quick' : 'full';
  const open = rows.filter(({ score }) => score.trim() === '').length;
  if (open > 0 || rows.length === 0) return { round, gap: 'unfinished', open };
  const averages = (round === 'quick' ? QUICK_TASKS : TASKS).map(
    (task) => average(ofTask(rows, task)) ?? 3,
  );
  const low = averages.filter((value) => value <= GAP_AVERAGE).length;
  if (low >= GAP_TASKS) return { round, gap: 'shown', open };
  if (round === 'full' || averages.every((value) => value > NO_GAP_QUICK)) {
    return { round, gap: 'not-shown', open };
  }
  return { round, gap: 'full-round-needed', open };
}

const VERDICTS: Readonly<Record<Verdict['gap'], string>> = {
  shown: 'The gap counts as shown: at least two tasks average 2 or lower.',
  'not-shown':
    'The gap counts as not shown. Raise it with the planning chat before Phase 2 is planned further.',
  'full-round-needed':
    'The quick round is not clear enough. Run the full round: `pnpm competitor:kit`, then upload the rest.',
  unfinished: 'There is no verdict yet, because the round is not finished.',
};

const shown = (value: number | undefined) => value?.toFixed(2) ?? 'open';
const table = (header: readonly string[], rows: readonly (readonly string[])[]) =>
  [header, header.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');

export function renderReport(rows: readonly Row[]): string {
  const { round, gap, open } = verdictOf(rows);
  const tasks = TASKS.filter((task) => ofTask(rows, task).length > 0);
  const sites = [...new Set(rows.map(({ site }) => site))];
  const kinds = [...new Set(documents.map(({ kind }) => kind))];
  const kindOf = new Map(documents.map(({ id, kind }) => [id, kind]));
  const says = (row: Row, column: 'free_or_paid' | 'uploaded') => row[column].trim().toLowerCase();
  // A site that asks for money gives nothing, which counts as 0. This shows how good the rest is.
  const received = (some: readonly Row[]) =>
    some.filter(({ notes }) => !notes.includes('no result'));
  return `# Competitor test: ${round} round

${round === 'quick' ? '**Provisional.** Four files and two tasks only.\n\n' : ''}**${VERDICTS[gap]}**

${open === 0 ? 'Every row has a score.' : `Rows without a score: ${String(open)} of ${String(rows.length)}. The numbers below will still change.`}

## Average score for each task, over all sites

Every file holds Arabic. 0 is unusable and 3 is correct. A result that is missing counts as 0.

${table(
  ['Task', 'Average', 'Only results received', ...kinds],
  tasks.map((task) => {
    const some = ofTask(rows, task);
    return [
      task,
      shown(average(some)),
      shown(average(received(some))),
      ...kinds.map((kind) => {
        const files = some.filter(({ file_id }) => kindOf.get(file_id) === kind);
        return files.length === 0 ? '' : shown(average(files));
      }),
    ];
  }),
)}

## Average score for each site

${table(
  ['Site', ...tasks],
  sites.map((site) => [
    site,
    ...tasks.map((task) =>
      shown(
        average(
          ofTask(
            rows.filter((row) => row.site === site),
            task,
          ),
        ),
      ),
    ),
  ]),
)}

## Free, capped or paid

${table(
  ['Site', 'Free', 'Capped', 'Paid', 'Not filled in', 'Uploaded'],
  [...sites, 'All'].map((site) => {
    const some = rows.filter((row) => site === 'All' || row.site === site);
    const count = (value: string) =>
      some.filter((row) => says(row, 'free_or_paid') === value).length;
    const counts = [count('free'), count('capped'), count('paid')];
    const rest = some.length - counts.reduce((sum, value) => sum + value, 0);
    const uploaded = some.filter((row) => says(row, 'uploaded') === 'yes').length;
    return [site, ...[...counts, rest, uploaded].map(String)];
  }),
)}
`;
}
