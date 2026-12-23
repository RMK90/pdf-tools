import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { delimiterOf } from '../corpus/csv.ts';
import { openFolder } from './folder.ts';
import { measureCompression, measureText, type Score } from './measure.ts';
import { readResult, UnreadableResult } from './read.ts';
import { formatRecord, parseRecord, type Row } from './record.ts';
import { renderReport } from './report.ts';

/** Scores the results that the owner has saved, and writes the report. It contacts no site. */
const folder = openFolder();
if (!existsSync(folder.record)) {
  console.error('There is no record.csv yet. Run `pnpm competitor:kit` first.');
  process.exit(1);
}

/** What this script writes behind the notes of the owner, and replaces the next time. */
const OWN_NOTE = /\s*\[score: [^\]]*\]$/;
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

const input = (id: string, kind: 'pdf' | 'txt') =>
  readFileSync(path.join(folder.inputs, `${id}.${kind}`));

/** Sites give names of their own, so the id has to be in the name and not be all of it. */
function resultOf({ site, task, file_id }: Row): string | undefined {
  const place = folder.results(site, task);
  const names = existsSync(place) ? readdirSync(place).sort() : [];
  const found =
    names.find((name) => path.parse(name).name === file_id) ??
    names.find((name) => name.includes(file_id));
  return found === undefined ? undefined : path.join(place, found);
}

function measure(row: Row, file: string): { readonly score: Score; readonly note: string } {
  const bytes = new Uint8Array(readFileSync(file));
  if (row.task === 'compress') {
    const { score, ratio, pages, textKept } = measureCompression(input(row.file_id, 'pdf'), bytes);
    return {
      score,
      note: `size ${percent(ratio)}, pages ${String(pages.after)} of ${String(pages.before)}, text kept ${percent(textKept)}`,
    };
  }
  const readings = readResult(file, bytes);
  if (readings.every((text) => text.trim() === ''))
    return { score: 0, note: 'no text in the file' };
  const truth = input(row.file_id, 'txt').toString('utf8');
  const { score, characterErrorRate, order, digits } = measureText(truth, readings);
  return {
    score,
    note: `errors ${percent(characterErrorRate)}, order ${percent(order)}, numbers ${percent(digits)}`,
  };
}

function scored(row: Row): Row {
  // Only a person can judge this one.
  if (row.task === 'edit-line') return row;
  const notes = row.notes.replace(OWN_NOTE, '');
  const withNote = (score: string, note: string): Row => ({
    ...row,
    score,
    notes: `${notes} [score: ${note}]`.trimStart(),
  });
  const file = resultOf(row);
  if (file === undefined) {
    // Nothing typed and nothing saved: not tried yet, which is no failure of the site.
    const isTried = [row.free_or_paid, row.uploaded, notes].some((value) => value.trim() !== '');
    return isTried ? withNote('0', 'no result') : { ...row, score: '', notes };
  }
  try {
    const { score, note } = measure(row, file);
    return withNote(String(score), note);
  } catch (error) {
    if (error instanceof UnreadableResult) return withNote('0', error.message);
    throw error;
  }
}

const text = readFileSync(folder.record, 'utf8');
const rows = parseRecord(text).map(scored);
const report = renderReport(rows);
writeFileSync(folder.report, report);
try {
  writeFileSync(folder.record, formatRecord(rows, delimiterOf(text)));
} catch {
  console.error('record.csv could not be saved. Close it in Excel and run this again.');
  process.exitCode = 1;
}
console.log(report);
console.log(`Saved in ${folder.report}`);
