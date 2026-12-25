import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

/**
 * Says to CI whether a pull request changes only files that no build and no test reads. The heavy jobs
 * are then skipped, see docs/TESTING.md. A file that is not listed here gets the full run, so a new
 * document is safe before anyone has thought about it.
 */
export const unread: readonly RegExp[] = [
  /^docs\/sessions\/[^/]+$/,
  /^docs\/(spikes|tools)\/[^/]+\.md$/,
  /^(CLAUDE|DECISIONS|PROJECT_STATE|README|ROADMAP|SPECS)\.md$/,
  /^docs\/(COMPETITOR_TEST|KEYWORDS|LAUNCH|PHONE_TEST|SESSION_REPORT_TEMPLATE|TESTING|TEST_LIBRARY|THREAT_MODEL)\.md$/,
];

/** An empty list is a mistake in asking for it, never a reason to skip anything. */
export const isTextOnly = (files: readonly string[]): boolean =>
  files.length > 0 && files.every((file) => unread.some((pattern) => pattern.test(file)));

if (import.meta.main) {
  // GitHub checks out the merge of the pull request, whose first parent is the branch it goes to.
  // Without renames, a file that moves counts at its old place as well.
  const files = execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'],
    {
      encoding: 'utf8',
    },
  )
    .split('\0')
    .filter(Boolean);
  const answer = isTextOnly(files);
  console.log(`${files.join('\n')}\n\nText only: ${String(answer)}`);
  const output = process.env['GITHUB_OUTPUT'];
  if (output !== undefined) appendFileSync(output, `text-only=${String(answer)}\n`);
}
