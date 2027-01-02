import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { importsOf, reachOf, specFiles } from '../e2e/choose.ts';
import { kindOf, needsOf, siteSpecs } from './needs.ts';

describe('what a change needs', () => {
  test.each([
    ['a session report', ['docs/sessions/S20-report.md', 'PROJECT_STATE.md', 'DECISIONS.md']],
    ['the other project documents', ['ROADMAP.md', 'SPECS.md', 'docs/LAUNCH.md']],
    ['a new study', ['docs/spikes/S99-something.md']],
    ['the list of changed texts', ['docs/texts-s43.md']],
    ['the plan of the editor', ['docs/EDITOR_PLAN.md']],
  ])('nothing: %s', (_name, files) => {
    expect(kindOf(files)).toBe('none');
  });

  test.each([
    ['the words of the pages', ['docs/KEYWORDS.md', 'docs/sessions/S20-report.md']],
    [
      'the figures of the guides',
      ['docs/tools/inspect.md', 'docs/tools/pdf-to-word.md', 'docs/studies/arabic-text.md'],
    ],
    ['a unit test', ['packages/pdf-core/src/repair.test.ts', 'fixtures/pdf.test.ts']],
  ])('the unit tests alone: %s', (_name, files) => {
    expect(kindOf(files)).toBe('unit');
  });

  test.each([
    ['code', ['packages/tools/src/stamps.ts']],
    ['code beside a report', ['docs/sessions/S20-report.md', 'e2e/stamps.spec.ts']],
    ['a script that no browser test reads', ['scripts/deploy/check-build.ts']],
    ['a unit test in the folder where styles are looked for', ['apps/web/src/lib/site.test.ts']],
    ['the register that the notices are made from', ['docs/THIRD_PARTY.md']],
    ['a licence text', ['docs/notices/mupdf/zlib.txt']],
    ['the workflow', ['.github/workflows/ci.yml']],
    ['markdown in a place that nobody has confirmed', ['apps/web/src/pages/new.md', 'docs/NEW.md']],
    ['a name that only begins like an allowed one', ['PROJECT_STATE.md.ts', 'docs/spikes/run.ts']],
    ['nothing, which says that the list is wrong', []],
  ])('more: %s', (_name, files) => {
    expect(kindOf(files)).toBe('code');
  });

  test('a list of tests that is no more than a good guess holds on this computer alone', () => {
    expect(needsOf('apps/web/src/layouts/Base.astro', 'here')).toBe(siteSpecs);
    expect(needsOf('apps/web/src/layouts/Base.astro', 'github')).toBe('all');
    expect(needsOf('.github/workflows/ci.yml', 'github')).toBe('all');
    expect(needsOf('.github/workflows/weekly.yml', 'github')).toBe('importers');
    // No browser test starts a script of the lanes.
    expect(needsOf('scripts/lanes/run.sh', 'github')).toBe('importers');
    // Nor one that takes pictures for the owner, or opens another viewer.
    expect(needsOf('scripts/viewer/files.ts', 'github')).toBe('importers');
  });
});

const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((file) => file !== '' && existsSync(file));
/** Without its comments, roughly. A comment that is left in finds too much, never too little. */
const codeOf = (file: string) =>
  readFileSync(file, 'utf8')
    .replace(/^\s*\/?\*.*$/gm, '')
    .replace(/(^|\s)(\/\/|#).*$/gm, '');

test('no code names a document of the kind that nothing reads', () => {
  // They only name documents, as examples and in what a command says.
  const examples =
    /^scripts\/(ci\/(needs|speed)|corpus\/corpus|e2e\/(choose|passes|reporter)|git\/push-check)\.test\.ts$/;
  const code = tracked.filter(
    (file) =>
      /^(?!docs\/).*\.(ts|tsx|astro|js|mjs|cjs|css|sh|yml|json)$/.test(file) &&
      !examples.test(file),
  );
  const documents = tracked.filter((file) => file.endsWith('.md'));
  const read = code.flatMap((file) => {
    const whole = /\.(sh|yml)$/.test(file)
      ? /()([\w./-]+\.md)\b/g
      : /(['"`])(?:\.{1,2}\/)*([\w./-]+\.md)\1/g;
    return [...codeOf(file).matchAll(whole)].flatMap(([, , name = '']) =>
      documents
        .filter((document) => `/${document}`.endsWith(`/${name}`))
        .map((document) => [file, document] as const),
    );
  });
  const names = read.map(([, document]) => document);
  // It does find what is read, also behind a function that adds the folder.
  expect(names).toEqual(
    expect.arrayContaining(['docs/THIRD_PARTY.md', 'docs/KEYWORDS.md', 'docs/tools/inspect.md']),
  );
  expect(read.filter(([, document]) => needsOf(document, 'here') === 'nothing')).toEqual([]);
});

test('a unit test that reads such a document fails at once', () => {
  expect(() => readFileSync('SPECS.md', 'utf8')).toThrow(/scripts\/ci\/needs\.ts/);
  expect(() => readFileSync(new URL('../../SPECS.md', import.meta.url))).toThrow();
  expect(readFileSync('docs/KEYWORDS.md', 'utf8')).toContain('Writing');
});

test('no build takes a file from a place that says it is not read by one', () => {
  const sources = tracked.filter(
    (file) => /^(apps|packages)\/.*\.(ts|tsx|astro)$/.test(file) && !file.includes('.test.'),
  );
  const from = sources.flatMap((file) =>
    [...codeOf(file).matchAll(/(['"`])(\.{1,2}\/[^'"`\n]*)\1/g)].map(([, , name = '']) =>
      path.posix.join(path.posix.dirname(file), name),
    ),
  );
  expect(from.length).toBeGreaterThan(500);
  const outside = [...new Set(from.filter((file) => tracked.includes(file)))].filter((file) => {
    const needs = needsOf(file, 'github');
    return needs === 'nothing' || needs === 'unit' || needs === 'importers';
  });
  // The page with the golden files holds the documents themselves. Its tests are known (scripts/e2e/choose.ts).
  expect(outside.every((file) => file.startsWith('fixtures/'))).toBe(true);
  expect(outside).toContain('fixtures/compare.ts');
});

test('whatever a browser test reads without importing it needs every test, or is named for it', () => {
  const files = new Set(specFiles().flatMap((spec) => [...reachOf(`e2e/${spec}`)]));
  const read = [...files]
    .filter((file) => /^(e2e|fixtures|scripts)\//.test(file))
    .flatMap((file) => {
      const known = importsOf(file);
      return [...codeOf(file).matchAll(/(['"`])([\w@./-]*\/[\w./-]*)\1/g)]
        .flatMap(([, , name = '']) => [
          path.posix.join(path.posix.dirname(file), name),
          path.posix.normalize(name),
        ])
        .filter((name) => !known.includes(name))
        .flatMap((name) =>
          name.length > 2
            ? tracked.filter((one) => one === name || one.startsWith(name.replace(/\/?$/, '/')))
            : [],
        )
        .filter((name) => !name.endsWith('.test.ts'));
    });
  expect(read).toContain('docs/THIRD_PARTY.md');
  const unsure = [...new Set(read)].filter((file) => {
    const needs = needsOf(file, 'github');
    return needs === 'nothing' || needs === 'unit' || (needs === 'importers' && !files.has(file));
  });
  expect(unsure).toEqual([]);
});

/** Windows has another "bash" in its path, which is not a shell of this computer. */
const bash = process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : '/bin/bash';

describe.runIf(existsSync(bash))('the required check "e2e" of the workflow', () => {
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
  const [, line = 'exit 9'] = /\n {2}e2e:\n[^]*?- run: (test "\$RESULT.+)\n/.exec(workflow) ?? [];

  test.each([
    ['the browsers passed', 'success', 'success', 'code', true],
    ['the browsers passed, and the files are not known', 'success', 'failure', '', true],
    ['skipped, since no test reads the files', 'skipped', 'success', 'none', true],
    ['skipped, since unit tests alone read them', 'skipped', 'success', 'unit', true],
    ['a browser failed', 'failure', 'success', 'code', false],
    ['a browser failed, whatever else is said', 'failure', 'success', 'none', false],
    ['a browser was cancelled', 'cancelled', 'success', 'code', false],
    ['skipped, although the change is code', 'skipped', 'success', 'code', false],
    ['skipped, and nothing is said', 'skipped', 'success', '', false],
    ['skipped, and the files are not known', 'skipped', 'failure', '', false],
    ['skipped, and the files are not known, whatever is said', 'skipped', 'failure', 'none', false],
  ])('%s', (_name, RESULT, CHANGES, KIND, passes) => {
    const { status } = spawnSync(bash, ['-e', '-c', line], {
      env: { ...process.env, RESULT, CHANGES, KIND },
    });
    expect(status).toBe(passes ? 0 : 1);
  });
});
