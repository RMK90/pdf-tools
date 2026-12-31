import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { AWKWARD_PASSWORD, fixture } from '../../fixtures/index.ts';
import { generatePdf, writeFile } from '../../fixtures/pdf.ts';
import { formatManifest, parseManifest, type ManifestRow } from './manifest.ts';
import type { FileResult, Summary } from './report.ts';

/** The three commands from start to end, on a small library made for the test. */
const folder = mkdtempSync(path.join(tmpdir(), 'corpus-'));
const corpus = path.join(folder, 'corpus');
const reports = path.join(folder, 'reports');
const manifestFile = path.join(corpus, 'manifest.csv');
afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

const command = (name: 'scan' | 'validate' | 'run', ...options: string[]) =>
  new Promise<{ code: number; output: string }>((resolve) => {
    const script = path.join(import.meta.dirname, `${name}.ts`);
    const folders = ['--corpus', corpus, ...(name === 'run' ? ['--reports', reports] : [])];
    execFile(process.execPath, [script, ...folders, ...options], (error, stdout, stderr) => {
      const code = error === null ? 0 : typeof error.code === 'number' ? error.code : -1;
      resolve({ code, output: stdout + stderr });
    });
  });

/** File names a person might use. None of them may show up in a report. */
const library: readonly (readonly [file: string, fixture: string])[] = [
  ['ar-digital/تقرير سري.pdf', 'text-arabic'],
  ['ar-digital/private digits.pdf', 'text-arabic-digits'],
  ['mixed/private mixed.pdf', 'text-mixed'],
  ['en-digital/2024/private letter.pdf', 'plain'],
  ['en-digital/Private Report.PDF', 'structure'],
  ['en-scanned/private scan.pdf', 'scanned'],
  ['forms/private form.pdf', 'forms'],
  ['edge/private locked.pdf', 'encrypted-awkward-password'],
  ['edge/private broken.pdf', 'damaged-truncated-in-dictionary'],
  ['edge/private repaired.pdf', 'damaged-broken-xref'],
];

const readRows = () => parseManifest(readFileSync(manifestFile, 'utf8')).rows;
const rowOf = (rows: readonly ManifestRow[], file: string) => {
  const found = rows.find((row) => row.path === file.normalize());
  if (found === undefined) throw new Error('This file has no row');
  return found;
};
const fingerprint = () =>
  library.map(([file]) =>
    createHash('sha256')
      .update(readFileSync(path.join(corpus, file)))
      .digest('hex'),
  );

test('an empty library gets a clear message from every command', async () => {
  for (const name of ['scan', 'validate', 'run'] as const) {
    const { code, output } = await command(name);
    expect(code).toBe(1);
    expect(output).toContain('docs/TEST_LIBRARY.md');
    expect(output).not.toContain('    at ');
  }
});

describe('with files', () => {
  let before: string[];

  beforeAll(async () => {
    for (const [file, name] of library) {
      mkdirSync(path.dirname(path.join(corpus, file)), { recursive: true });
      writeFileSync(path.join(corpus, file), fixture(name).make());
    }
    before = fingerprint();
    expect(await command('scan')).toMatchObject({ code: 0 });
  });

  test('scan lists every file with what it found out', () => {
    const rows = readRows();
    expect(rows).toHaveLength(library.length);
    expect(rowOf(rows, 'ar-digital/تقرير سري.pdf')).toMatchObject({
      category: 'ar-digital',
      lang: 'ar',
      kind: 'digital',
      pages: '1',
    });
    expect(rowOf(rows, 'en-digital/2024/private letter.pdf')).toMatchObject({ pages: '3' });
    expect(rowOf(rows, 'en-scanned/private scan.pdf')).toMatchObject({
      kind: 'scanned',
      pages: '2',
    });
    expect(rowOf(rows, 'edge/private locked.pdf')).toMatchObject({ kind: '', pages: '' });
  });

  test('scan fills the gaps once the password is known, and keeps what was typed', async () => {
    const rows = readRows().map((row) => {
      if (row.path === 'edge/private locked.pdf') {
        return { ...row, password: AWKWARD_PASSWORD, notes: 'typed, by hand' };
      }
      const name = library.find(([file]) => file.normalize() === row.path)?.[1] ?? '';
      const { text } = fixture(name);
      if (text === undefined) return row;
      const truth = row.path.replace(/pdf$/i, 'txt');
      // As Windows editors save it.
      writeFileSync(path.join(corpus, truth), `\uFEFF${text.replaceAll('\n', '\r\n')}\r\n`);
      return { ...row, ground_truth: truth };
    });
    writeFileSync(manifestFile, formatManifest(rows));

    expect(await command('scan')).toMatchObject({ code: 0 });
    const updated = readRows();
    expect(rowOf(updated, 'edge/private locked.pdf')).toMatchObject({
      password: AWKWARD_PASSWORD,
      notes: 'typed, by hand',
      pages: '2',
      kind: 'digital',
    });
    expect(updated.map(({ id }) => id)).toEqual(rows.map(({ id }) => id));
    expect((await command('validate')).code).toBe(0);
  });

  test('validate explains what is wrong and fails', async () => {
    const good = readFileSync(manifestFile);
    const [first, ...rest] = readRows();
    if (first === undefined) throw new Error('The manifest is empty');
    writeFileSync(manifestFile, formatManifest([{ ...first, ground_truth: 'none.txt' }, ...rest]));
    const { code, output } = await command('validate');
    writeFileSync(manifestFile, good);
    expect(code).toBe(1);
    expect(output).toContain(`${first.id}: `);
  });

  // Every operation on every file, each file in a process of its own.
  test(
    'run checks every file and writes a report without any content',
    { timeout: 30_000 },
    async () => {
      const { code, output } = await command('run');
      expect(code).toBe(0);

      const [report = ''] = readdirSync(reports);
      const read = (name: string) => readFileSync(path.join(reports, report, name), 'utf8');
      const { files, summary } = JSON.parse(read('report.json')) as {
        files: FileResult[];
        summary: Summary;
      };
      expect(files).toHaveLength(library.length);

      const rows = readRows();
      const resultOf = (file: string) => files.find(({ id }) => id === rowOf(rows, file).id);
      const names = [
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
        'addText',
        'changeLines',
        'fillForm',
        'flatten',
        'crop',
        'turn',
        'properties',
        'repair',
      ];
      for (const [file] of library.filter(
        ([, name]) => name !== 'damaged-truncated-in-dictionary',
      )) {
        const { operations } = resultOf(file) ?? {};
        expect(Object.keys(operations ?? {})).toEqual(names);
        for (const result of Object.values(operations ?? {})) expect(result.status).toBe('passed');
      }
      expect(resultOf('edge/private broken.pdf')?.operations).toMatchObject({
        open: { status: 'failed', code: 'corrupt' },
        merge: { status: 'skipped' },
      });

      // The rules of packages/reading put digits and words in order. A scan has no text at all.
      const accuracyOf = (category: string) =>
        summary.accuracy.find((entry) => entry.category === category);
      expect(accuracyOf('ar-digital')).toMatchObject({ characterErrorRate: 0, wordErrorRate: 0 });
      expect(accuracyOf('en-scanned')).toMatchObject({ characterErrorRate: 1, wordErrorRate: 1 });

      const written = globSync('**/*', { cwd: path.join(reports, report), withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => readFileSync(path.join(entry.parentPath, entry.name), 'utf8'));
      expect(written.length).toBeGreaterThanOrEqual(2);
      const everything = [output, ...written].join('\n');
      for (const secret of [
        /private/i,
        /سري/,
        /synthetic text/,
        /Structure page/,
        /الطلب/,
        /\.pdf/i,
      ])
        expect(everything).not.toMatch(secret);
      expect(everything).not.toContain(AWKWARD_PASSWORD);
      expect(everything).not.toContain(path.basename(folder));
    },
  );

  test('run can be limited to operations, categories and a number of files', async () => {
    const options = ['--op', 'renderPage', '--category', 'en-digital', '--limit', '1'];
    expect((await command('run', ...options)).code).toBe(0);
    const report = readdirSync(reports).sort().at(-1) ?? '';
    const { files } = JSON.parse(
      readFileSync(path.join(reports, report, 'report.json'), 'utf8'),
    ) as { files: FileResult[] };
    expect(files.map(({ category }) => category)).toEqual(['en-digital']);
    expect(Object.keys(files[0]?.operations ?? {})).toEqual(['open', 'renderPage']);
  });

  test('run --resume goes on where a run stopped', async () => {
    const report = readdirSync(reports).sort().at(-1) ?? '';
    const file = (name: string) => path.join(reports, report, name);
    // As if the computer had been switched off after the first two files.
    const { files } = JSON.parse(readFileSync(file('report.json'), 'utf8')) as {
      files: FileResult[];
    };
    const options = JSON.parse(readFileSync(file('run.json'), 'utf8')) as object;
    writeFileSync(file('run.json'), JSON.stringify({ ...options, limit: undefined }));
    rmSync(file('report.json'));
    rmSync(file('report.md'));
    writeFileSync(file('results.jsonl'), `${JSON.stringify(files[0])}\n{"id":"en-`);

    const before = readdirSync(reports).length;
    expect((await command('run', '--resume')).code).toBe(0);
    expect(readdirSync(reports)).toHaveLength(before);
    const resumed = JSON.parse(readFileSync(file('report.json'), 'utf8')) as {
      files: FileResult[];
    };
    expect(resumed.files).toHaveLength(2);
    expect(resumed.files[0]).toEqual(files[0]);
  });

  test('one file that takes too long or needs too much memory does not stop the others', async () => {
    const slow = await command('run', '--category', 'en-digital', '--timeout', '0.001');
    expect(slow.code).toBe(0);
    // Large enough to outgrow the memory that the engine starts with.
    const big = path.join(corpus, 'large/private big.pdf');
    writeFile(big, generatePdf({ kind: 'images', pages: 2, bytes: 8_000_000 }));
    await command('scan');
    const tight = await command('run', '--category', 'large', '--memory', '17');
    expect(tight.code).toBe(0);
    const [timeouts, limits] = readdirSync(reports)
      .sort()
      .slice(-2)
      .map((name) => readFileSync(path.join(reports, name, 'report.json'), 'utf8'));
    expect(timeouts).toContain('"timeout"');
    expect(limits).toContain('"too-large"');
  });

  test('no command changes, renames or removes a file of the library', () => {
    expect(fingerprint()).toEqual(before);
  });

  test('an unknown option is explained', async () => {
    const { code, output } = await command('run', '--op', 'print');
    expect(code).toBe(1);
    expect(output).toContain('renderPage');
    expect(output).not.toContain('    at ');
  });
});
