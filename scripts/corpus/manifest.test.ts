import { describe, expect, test } from 'vitest';
import {
  formatManifest,
  mergeScan,
  parseManifest,
  validateManifest,
  type ManifestRow,
  type ScannedFile,
} from './manifest.ts';

const HEADER = 'id,path,category,lang,kind,pages,bytes,source,password,ground_truth,notes';

const row = (values: Partial<ManifestRow> = {}): ManifestRow => ({
  id: 'ar-dig-001',
  path: 'ar-digital/report.pdf',
  category: 'ar-digital',
  lang: 'ar',
  kind: 'digital',
  pages: '12',
  bytes: '845112',
  source: '',
  password: '',
  ground_truth: '',
  notes: '',
  ...values,
});

const file = (values: Partial<ScannedFile> = {}): ScannedFile => ({
  path: 'ar-digital/report.pdf',
  category: 'ar-digital',
  bytes: 845112,
  ...values,
});

describe('reading and writing', () => {
  test('a row keeps commas, quotes, line breaks and Arabic', () => {
    const rows = [row({ password: 'a,b;c="d"', notes: 'سطر أول\nline two', source: ' padded ' })];
    expect(parseManifest(formatManifest(rows))).toEqual({ rows, problems: [] });
  });

  test('starts with a byte order mark, without which Excel misreads Arabic', () => {
    expect(formatManifest([row()]).startsWith(`\uFEFF${HEADER}\r\n`)).toBe(true);
  });

  test('reads what Excel writes: semicolons, and empty lines at the end', () => {
    const text = `${HEADER.replaceAll(',', ';')}\nar-dig-001;ar-digital/report.pdf;ar-digital;ar;digital;12;845112;public;;;\n;;;;;;;;;;\n\n`;
    expect(parseManifest(text).rows).toEqual([row({ source: 'public' })]);
  });

  test('refuses a file with other columns', () => {
    expect(parseManifest('id,path\na,b').problems).toEqual([
      expect.stringContaining('category') as string,
    ]);
  });

  test('a row with the wrong number of values is reported, not guessed', () => {
    const { rows, problems } = parseManifest(`${HEADER}\nar-dig-001,a.pdf\n`);
    expect(rows).toEqual([]);
    expect(problems).toEqual([expect.stringContaining('Line 2') as string]);
  });
});

describe('adding scanned files', () => {
  test('a new file gets the next free number of its category', () => {
    const existing = [row(), row({ id: 'ar-dig-007', path: 'ar-digital/old.pdf' })];
    const rows = mergeScan(existing, [
      file(),
      file({ path: 'ar-digital/new.pdf' }),
      file({ path: 'en-scanned/a.pdf', category: 'en-scanned' }),
    ]);
    expect(rows.map(({ id }) => id)).toEqual([
      'ar-dig-001',
      'ar-dig-007',
      'ar-dig-008',
      'en-scan-001',
    ]);
  });

  test('language comes from the folder, and is left open where the folder does not tell', () => {
    const langs = ['ar-digital', 'en-scanned', 'mixed', 'bank'].map((category) => {
      const [added] = mergeScan([], [file({ path: `${category}/a.pdf`, category })]);
      return added?.lang;
    });
    expect(langs).toEqual(['ar', 'en', 'mixed', '']);
  });

  test('what a person typed is never changed', () => {
    const typed = row({
      lang: 'mixed',
      source: 'public',
      password: '1234',
      ground_truth: 'ar-digital/report.txt',
      notes: 'mine',
    });
    const [updated] = mergeScan([typed], [file({ bytes: 9, pages: 3, kind: 'scanned' })]);
    expect(updated).toEqual({ ...typed, bytes: '9', pages: '3', kind: 'scanned' });
  });

  test('a file that could not be opened this time keeps what was known', () => {
    const [updated] = mergeScan([row()], [file()]);
    expect(updated).toEqual(row());
  });

  test('a row whose file is gone stays, so that nothing typed is lost', () => {
    expect(mergeScan([row()], [])).toEqual([row()]);
  });
});

describe('validation', () => {
  const exists = (path: string) => !path.includes('gone');

  test('a correct manifest has no problems', () => {
    const rows = [
      row({ ground_truth: 'ar-digital/report.txt' }),
      row({ id: 'edge-001', path: 'edge/a.pdf', category: 'edge', lang: '', kind: '', pages: '' }),
    ];
    expect(validateManifest(rows, exists)).toEqual([]);
  });

  test.each([
    ['a missing file', row({ path: 'ar-digital/gone.pdf' }), /does not exist/],
    ['missing ground truth', row({ ground_truth: 'gone.txt' }), /ground_truth/],
    ['an unknown language', row({ lang: 'fr' as never }), /lang/],
    ['an unknown kind', row({ kind: 'paper' as never }), /kind/],
    ['pages that are no number', row({ pages: 'ten' }), /pages/],
    ['an unknown category', row({ category: 'other' }), /category/],
    ['a path in another category', row({ path: 'bank/a.pdf' }), /path/],
    ['a path outside the library', row({ path: 'ar-digital/../../secret.pdf' }), /path/],
    ['ground truth outside the library', row({ ground_truth: '../secret.txt' }), /ground_truth/],
  ])('%s', (_name, bad, problem) => {
    const problems = validateManifest([bad], exists);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^ar-dig-001: /);
    expect(problems[0]).toMatch(problem);
  });

  test('duplicate ids and duplicate paths', () => {
    expect(validateManifest([row(), row()], exists)).toEqual([
      expect.stringMatching(/ar-dig-001: .*id/) as string,
      expect.stringMatching(/ar-dig-001: .*path/) as string,
    ]);
  });

  test('problems name the row and never the file, so they can be shared', () => {
    const problems = validateManifest([row({ path: 'ar-digital/gone secret name.pdf' })], exists);
    expect(problems.join()).not.toContain('secret name');
  });
});
