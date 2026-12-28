import { staleRows } from '@pdf-tools/tools';

/**
 * Names the sizes of ID photos whose official page was read more than twelve months ago, to be read
 * again (docs/tools/id-photos.md). It never fails: an old row may still be right.
 */
const rows = staleRows(new Date());
const isOnGitHub = process.env.GITHUB_ACTIONS === 'true';
for (const row of rows)
  console.log(isOnGitHub ? `::warning title=Photo size to read again::${row}` : row);
console.log(
  rows.length === 0
    ? 'Every official photo size was read within the last twelve months.'
    : `${String(rows.length)} official photo sizes were read more than twelve months ago.`,
);
