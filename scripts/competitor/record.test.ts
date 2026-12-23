import { expect, test } from 'vitest';
import { formatRecord, parseRecord, planRecord, type Row } from './record.ts';

const sites = ['One', 'Two'];
const filled = (rows: readonly Row[], change: Partial<Row>) =>
  rows.map((row, index) => (index === 0 ? { ...row, ...change } : row));

test('a full round has a row for every site, task and file', () => {
  const rows = planRecord(sites, 'full', []);
  expect(rows).toHaveLength(2 * 4 * 20);
  expect(rows[0]).toEqual({
    site: 'One',
    task: 'pdf-to-word',
    file_id: 'ar-digital-01',
    score: '',
    free_or_paid: '',
    uploaded: '',
    notes: '',
  });
});

test('a quick round has four files and the two tasks about text', () => {
  const rows = planRecord(sites, 'quick', []);
  expect(rows).toHaveLength(2 * 2 * 4);
  expect(new Set(rows.map(({ task }) => task))).toEqual(new Set(['pdf-to-word', 'ocr-or-text']));
});

test('what the owner typed stays, in the next round as well', () => {
  const quick = filled(planRecord(sites, 'quick', []), { free_or_paid: 'free', notes: 'slow' });
  const full = planRecord(sites, 'full', quick);
  expect(full).toHaveLength(160);
  expect(full.filter(({ notes }) => notes === 'slow')).toEqual([quick[0]]);
  // Rows of a site that left the list go only if they are empty.
  expect(planRecord(['Two'], 'full', full).filter(({ site }) => site === 'One')).toEqual([
    quick[0],
  ]);
  // A quick round after a full one takes nothing away that was filled in.
  const typed = filled(full, { task: 'compress', free_or_paid: 'paid' });
  expect(planRecord(sites, 'quick', typed)).toContainEqual(typed[0]);
});

test('the file can be read back, also after Excel has saved it with semicolons', () => {
  const rows = filled(planRecord(sites, 'quick', []), { notes: 'a, "b"; c' });
  const text = formatRecord(rows);
  expect(text.replace('\uFEFF', '').split('\r\n')[0]).toBe(
    'site,task,file_id,score,free_or_paid,uploaded,notes',
  );
  expect(parseRecord(text)).toEqual(rows);
  expect(parseRecord(formatRecord(rows, ';'))).toEqual(rows);
});

test('a file with other columns is refused, and not overwritten', () => {
  expect(() => parseRecord('site,score\r\nOne,3\r\n')).toThrow('columns');
});
