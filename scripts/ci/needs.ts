/**
 * What a changed file needs, in one place: for the check before a push (scripts/e2e/changed.ts), for the hook of
 * git, for GitHub (scripts/ci/changes.ts), and for the memory of passed tests (scripts/e2e/passes.ts). See docs/TESTING.md.
 */
export type Needs =
  /** No build and no test reads it. */
  | 'nothing'
  /** Unit tests alone read it. */
  | 'unit'
  /** Every browser test. */
  | 'all'
  /** The browser tests that import it, also through other files, and the unit tests. */
  | 'importers'
  /** These browser tests, and the unit tests. */
  | readonly string[];

interface Rule {
  readonly files: RegExp;
  readonly needs: Needs;
  /** Where the list of tests is a good guess and no proof, GitHub runs more. */
  readonly onGitHub?: 'all';
}

/** Tests of the site around the tools, and of how a tool sits in its page. */
export const siteSpecs: readonly string[] = [
  'accessibility',
  'ads',
  'ads-on',
  'crawl',
  'diagnostics',
  'files',
  'first-window',
  'home',
  'install',
  'isolation',
  'legal',
  'merge',
  'new-language',
  'next-tool',
  'notices',
  'one-scrollbar',
  'open-file',
  'pages',
  'public-home',
  'recovery',
  'shell',
  'shell-policy',
  'tool-origin',
  'verification',
  'workspace',
  'your-tools',
].map((name) => `${name}.spec.ts`);

/**
 * The first rule that fits decides. A file that no rule names needs everything, so a new document or folder is
 * safe before anyone has thought about it. A test finds a document that is read and stands in the wrong rule, and
 * the unit tests themselves refuse to read one of the kind "nothing" (scripts/unit/setup.ts).
 */
const rules: readonly Rule[] = [
  // The figures of the guides and the words of the pages are checked against these.
  {
    files:
      /^docs\/(KEYWORDS|tools\/(inspect|pdf-to-word|recognition)|studies\/(arabic-text|arabic-printed))\.md$/,
    needs: 'unit',
  },
  // Also "unsteady.json", the list of scripts/e2e/unsteady.ts.
  { files: /^docs\/sessions\/[^/]+$/, needs: 'nothing' },
  { files: /^docs\/(spikes|studies|tools)\/[^/]+\.md$/, needs: 'nothing' },
  { files: /^(CLAUDE|DECISIONS|PROJECT_STATE|README|ROADMAP|SPECS)\.md$/, needs: 'nothing' },
  {
    files:
      /^docs\/(COMPETITOR_TEST|EDITOR_PLAN|GUIDES|LANGUAGES|LAUNCH|PHONE_TEST|SESSION_REPORT_TEMPLATE|TESTING|TEST_LIBRARY|THREAT_MODEL)\.md$/,
    needs: 'nothing',
  },
  // Made by scripts/i18n/text-changes.ts, for people to read.
  { files: /^docs\/texts-s\d+\.md$/, needs: 'nothing' },

  // Not those of apps/web: Tailwind looks for the names of its styles in every file there.
  { files: /^(packages|scripts|fixtures|apps\/tool-frame)\/.*\.test\.ts$/, needs: 'unit' },
  { files: /^(vitest\.config\.ts|scripts\/unit\/.*)$/, needs: 'unit' },

  {
    files: /^(docs\/THIRD_PARTY\.md|docs\/notices\/.*|scripts\/notices\/.*)$/,
    needs: ['notices.spec.ts'],
  },
  { files: /^(e2e|fixtures)\/.*\.ts$/, needs: 'importers' },
  // What a page of the site loads can also change how a tool in it works.
  { files: /^apps\/web\//, needs: siteSpecs, onGitHub: 'all' },
  // The pull request itself runs by these.
  { files: /^\.github\/(workflows\/ci\.yml|actions\/.*)$/, needs: 'importers', onGitHub: 'all' },
  // These have unit tests, or run by themselves. scripts/static-server serves all tests, so it is not here.
  {
    files:
      /^(live|\.github|scripts\/(arabic|bench|budget|ci|competitor|corpus|deploy|design|e2e|git|i18n|lanes|licences|lint|photos|public-files|sizes|spikes|viewer|word))\//,
    needs: 'importers',
  },
];

export type Place = 'here' | 'github';

export function needsOf(file: string, place: Place): Needs {
  const rule = rules.find(({ files }) => files.test(file));
  if (rule === undefined) return 'all';
  return (place === 'github' ? rule.onGitHub : undefined) ?? rule.needs;
}

/** "none": nothing reads them. "unit": unit tests alone. "code": everything else. */
export type Kind = 'none' | 'unit' | 'code';

/** What several files need together. An empty list is a mistake in asking, never a reason to leave something out. */
export function kindOf(files: readonly string[]): Kind {
  const needs = new Set(files.map((file) => needsOf(file, 'here')));
  needs.delete('nothing');
  if (needs.size === 0) return files.length > 0 ? 'none' : 'code';
  needs.delete('unit');
  return needs.size === 0 ? 'unit' : 'code';
}
