/**
 * The files that no build and no test reads. A pull request that changes only these skips the heavy
 * jobs, see docs/TESTING.md. A file that is not listed here gets the full run, so a new
 * document is safe before anyone has thought about it.
 */
export const unread: readonly RegExp[] = [
  /^docs\/sessions\/[^/]+$/,
  // The table of a guide is checked against "inspect.md".
  /^docs\/(spikes|studies|tools)\/(?!inspect\.md$)[^/]+\.md$/,
  /^(CLAUDE|DECISIONS|PROJECT_STATE|README|ROADMAP|SPECS)\.md$/,
  /^docs\/(COMPETITOR_TEST|LAUNCH|PHONE_TEST|SESSION_REPORT_TEMPLATE|TESTING|TEST_LIBRARY|THREAT_MODEL)\.md$/,
  // Made by scripts/i18n/text-changes.ts, for people to read.
  /^docs\/texts-s\d+\.md$/,
];

/** An empty list is a mistake in asking for it, never a reason to skip anything. */
export const isTextOnly = (files: readonly string[]): boolean =>
  files.length > 0 && files.every((file) => unread.some((pattern) => pattern.test(file)));
