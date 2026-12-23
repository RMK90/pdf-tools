import { expect, test } from 'vitest';
import { planRecord, type Row } from './record.ts';
import { renderReport, verdictOf } from './report.ts';

const sites = ['One', 'Two'];
const round = (kind: 'quick' | 'full', scores: Partial<Record<string, string>>): Row[] =>
  planRecord(sites, kind, []).map((row) => ({
    ...row,
    score: scores[row.task] ?? '',
    free_or_paid: 'free',
    uploaded: 'yes',
  }));
const full = (word: string, text: string, compress: string, edit: string) =>
  verdictOf(
    round('full', { 'pdf-to-word': word, 'ocr-or-text': text, compress, 'edit-line': edit }),
  );
const quick = (word: string, text: string) =>
  verdictOf(round('quick', { 'pdf-to-word': word, 'ocr-or-text': text }));

test('full round: the gap is shown when at least two of the four tasks average 2 or lower', () => {
  expect(full('2', '1', '3', '3')).toMatchObject({ round: 'full', gap: 'shown' });
  expect(full('2', '3', '3', '3')).toMatchObject({ round: 'full', gap: 'not-shown' });
});

test('quick round: provisional, and in between it asks for the full round', () => {
  expect(quick('2', '1')).toMatchObject({ round: 'quick', gap: 'shown' });
  expect(quick('3', '3')).toMatchObject({ round: 'quick', gap: 'not-shown' });
  expect(quick('3', '1')).toMatchObject({ round: 'quick', gap: 'full-round-needed' });
});

test('quick round: an average of exactly 2.5 is not above 2.5', () => {
  const rows = round('quick', { 'pdf-to-word': '3', 'ocr-or-text': '3' });
  const halved = rows.map((row, index) => (index % 2 === 0 ? { ...row, score: '2' } : row));
  expect(verdictOf(halved).gap).toBe('full-round-needed');
});

test('no verdict while rows are open', () => {
  const rows = round('full', { 'pdf-to-word': '1', 'ocr-or-text': '1', compress: '1' });
  expect(verdictOf(rows)).toMatchObject({ gap: 'unfinished', open: 40 });
  expect(verdictOf(planRecord(sites, 'quick', []))).toMatchObject({ gap: 'unfinished', open: 16 });
});

test('the report has the averages, the sites, what was free and the verdict', () => {
  const rows = round('quick', { 'pdf-to-word': '1', 'ocr-or-text': '2' });
  const report = renderReport(
    rows.map((row, index) => (index === 0 ? { ...row, free_or_paid: 'Paid' } : row)),
  );
  expect(report).toContain('Provisional');
  expect(report).toMatch(/\| pdf-to-word +\| 1\.00/);
  expect(report).toMatch(/\| One +\|/);
  expect(report).toMatch(/\| One +\| 7 +\| 0 +\| 1 +\|/);
  expect(report).toContain('The gap counts as shown');
});
