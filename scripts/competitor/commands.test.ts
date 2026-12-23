import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test, vi } from 'vitest';
import { formatRecord, parseRecord } from './record.ts';

// Starts three programs that draw and read PDFs.
vi.setConfig({ testTimeout: 30_000 });

const folder = mkdtempSync(path.join(tmpdir(), 'competitor-'));
afterAll(() => {
  rmSync(folder, { recursive: true });
});
const script = (name: string, ...options: string[]) =>
  execFileSync(
    process.execPath,
    // Not one request may leave: every way to make one throws.
    [
      '--import',
      new URL('no-network.ts', import.meta.url).href,
      path.join(import.meta.dirname, name),
      `--folder=${folder}`,
      ...options,
    ],
    { encoding: 'utf8' },
  );
const record = path.join(folder, 'record.csv');
const save = (site: string, task: string, name: string, bytes: string | Uint8Array) => {
  mkdirSync(path.join(folder, 'results', site, task), { recursive: true });
  writeFileSync(path.join(folder, 'results', site, task, name), bytes);
};

test('a quick round from start to end, without any network', () => {
  script('kit.ts', '--quick');
  const inputs = path.join(folder, 'inputs');
  expect(readdirSync(inputs).filter((name) => name.endsWith('.pdf'))).toHaveLength(20);
  expect(readdirSync(inputs).filter((name) => name.endsWith('.txt'))).toHaveLength(20);
  const rows = parseRecord(readFileSync(record, 'utf8'));
  expect(rows).toHaveLength(5 * 2 * 4);
  expect(existsSync(path.join(folder, 'results', 'PDF24', 'pdf-to-word'))).toBe(true);

  const [site = ''] = rows.map((row) => row.site);
  const truth = readFileSync(path.join(inputs, 'ar-digital-02.txt'), 'utf8');
  save(site, 'ocr-or-text', 'ar-digital-02.txt', truth);
  // Sites give names of their own.
  save(
    site,
    'ocr-or-text',
    'ocr_mixed-01 (1).pdf',
    readFileSync(path.join(inputs, 'mixed-01.pdf')),
  );
  save(site, 'pdf-to-word', 'ar-digital-02.docx', 'broken');
  const typed = rows.map((row) =>
    row.site === site && row.task === 'pdf-to-word'
      ? { ...row, free_or_paid: 'paid', uploaded: 'yes', notes: 'asked for a card' }
      : row,
  );
  writeFileSync(record, formatRecord(typed));

  for (let time = 0; time < 2; time++) {
    script('score.ts');
    const scored = parseRecord(readFileSync(record, 'utf8'));
    const row = (task: string, id: string) =>
      scored.find((one) => one.site === site && one.task === task && one.file_id === id);
    expect(row('ocr-or-text', 'ar-digital-02')?.score).toBe('3');
    expect(row('ocr-or-text', 'mixed-01')?.score).toBe('3');
    expect(row('pdf-to-word', 'ar-digital-02')).toMatchObject({
      score: '0',
      notes: 'asked for a card [score: the file cannot be opened]',
    });
    expect(row('pdf-to-word', 'mixed-01')).toMatchObject({
      score: '0',
      notes: 'asked for a card [score: no result]',
    });
  }
  expect(readFileSync(path.join(folder, 'report.md'), 'utf8')).toContain('not finished');
});
