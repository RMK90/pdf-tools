import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { nodeTesseract } from '../../../apps/tool-frame/src/recognise/node.ts';
import { greyOf, pgm, scaleFor } from '../../../apps/tool-frame/src/recognise/picture.ts';
import { readPage } from '../../../apps/tool-frame/src/recognise/read-page.ts';
import { signsRight } from './real-signs.mjs';
import { bareEngine, bookPages, scanPages } from './samples.mjs';
import { scorePage } from './score.ts';

/**
 * The tool beside the bare engine, on real scans of Arabic print: seven pages of books, and the 13 scans of
 * S41. The bare engine reads the same picture with the same data, once as it finds blocks by itself ("3") and
 * once as one block, which is what "tesseract.js" does ("6"). Needs private folders of the main checkout.
 *
 *   node scripts/spikes/ocr/compare.mjs [books|scans|all] [--save=<file for the texts>]
 *
 * What stands on the pages was written down by a model that looked at them, not by a person: whole pages of
 * the books, and the numbers and signs of the scans ("real-signs.mjs").
 */
const PROCESSES = 4;
const DPI = 200;
const [, , what = 'all', ...more] = process.argv;
const wanted = [
  ...(what === 'scans' ? [] : bookPages),
  // A book as a person has it: the picture by itself, which the tool makes a page of at 96 dots to an inch.
  ...(what === 'scans' ? [] : bookPages.map((page) => ({ ...page, group: 'picture' }))),
  ...(what === 'books' ? [] : scanPages),
];
const part = process.send === undefined ? undefined : Number(more[0]);
if (part === undefined) await gather();
else await work();

async function gather() {
  const rows = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, (_, at) => {
      const child = fork(import.meta.filename, [what, String(at)]);
      child.on('message', (row) => rows.push(row));
      return new Promise((resolve, reject) => {
        child.on('exit', (code) =>
          code === 0 ? resolve() : reject(new Error(`Part ${at} failed`)),
        );
      });
    }),
  );
  rows.sort((a, b) => a.at - b.at);
  const file = more.find((one) => one.startsWith('--save='))?.slice(7);
  if (file !== undefined) writeFileSync(file, JSON.stringify(rows, undefined, 1));
  const of = (group) => rows.filter((row) => row.group === group);
  for (const [group, title] of [
    ['book', 'Pages of books at 300 dots to an inch, as a PDF'],
    ['picture', 'The same pages, as pictures'],
  ]) {
    const pages = of(group);
    if (pages.length === 0) continue;
    const right = ({ words, wordsMissing }) => words - wordsMissing;
    const letters = ({ letters: all, letterErrors }) => (100 * (1 - letterErrors / all)).toFixed(1);
    const total = (key) => pages.reduce((sum, row) => sum + right(row[key]), 0);
    console.log(title);
    console.table([
      ...pages.map(({ id, tool, bare3, bare6, latin }) => ({
        page: id,
        words: tool.words,
        'right, tool': right(tool),
        'right, bare 3': right(bare3),
        'right, bare 6': right(bare6),
        'letters read %, tool': letters(tool),
        'bare 3': letters(bare3),
        'bare 6': letters(bare6),
        'Latin words of the tool': latin.join(' '),
      })),
      {
        page: 'all',
        words: pages.reduce((sum, { tool }) => sum + tool.words, 0),
        'right, tool': total('tool'),
        'right, bare 3': total('bare3'),
        'right, bare 6': total('bare6'),
      },
    ]);
  }
  const scans = of('scan');
  if (scans.length === 0) return;
  for (const [key, title] of [
    ['tool', 'Scans, the tool'],
    ['bare3', 'Scans, bare 3'],
    ['bare6', 'Scans, bare 6'],
  ]) {
    console.log(title);
    const sums = {};
    const rowOf = (row) => {
      const { others: _, ...signs } = row[key].signs;
      return Object.fromEntries(
        Object.entries(signs).map(([name, value]) => {
          const values = Array.isArray(value) ? value : [value];
          sums[name] = values.map((one, at) => one + (sums[name]?.[at] ?? 0));
          return [name, values.join('/')];
        }),
      );
    };
    const table = scans.map((row) => ({
      page: row.id,
      'words read': row[key].count,
      ...rowOf(row),
      ...(key === 'tool' && { 'left out': row.unread.toFixed(2), Latin: row.latin.length }),
    }));
    const all = Object.fromEntries(Object.entries(sums).map(([name, is]) => [name, is.join('/')]));
    console.table([...table, { page: 'all', ...all }]);
  }
}

async function work() {
  const tool = await nodeTesseract(['ar']);
  const { core, api } = await bareEngine();
  const bare = (grey, mode) => {
    api.SetVariable('tessedit_pageseg_mode', mode);
    api.SetVariable('user_defined_dpi', String(DPI));
    core.FS.writeFile('/input', pgm(grey));
    api.SetImageFile(1, 0);
    api.Recognize(null);
    const { blocks = [] } = JSON.parse(api.GetJSONText());
    api.Clear();
    return blocks
      .flatMap(({ paragraphs }) => paragraphs.flatMap(({ lines }) => lines))
      .map(({ words }) => words.map(({ text }) => text).join(' '))
      .join('\n');
  };
  // Many pages print ي without its dots, and the engine says one or the other. Marks count for themselves.
  const tidy = (text) => text.replaceAll('ى', 'ي').replaceAll(/[«»"\u200E\u200F]/g, ' ');
  for (const [at, page] of wanted.entries()) {
    if (at % PROCESSES !== part) continue;
    const isPicture = page.group === 'picture';
    const size = isPicture ? page.own.map((side) => 0.75 * side) : page.size;
    const drawn = page.draw(isPicture ? 300 * 0.75 * scaleFor(size) : DPI);
    const read = readPage(tool, { page: 0, size, drawn }, 'ar');
    const text = read.lines.map(({ words }) => words.map((word) => word.text).join(' ')).join('\n');
    const grey = greyOf(page.draw(DPI));
    const row = { at, id: page.id, group: page.group, unread: read.unread, text };
    row.latin = text.match(/[^\s]*\p{Script=Latin}[^\s]*/gu) ?? [];
    for (const [key, own] of [
      ['tool', text],
      ['bare3', bare(grey, '3')],
      ['bare6', bare(grey, '6')],
    ])
      row[key] =
        page.group === 'scan'
          ? { count: own.split(/\s+/).length, signs: signsRight(page.id, own), text: own }
          : scorePage(page.lines.map(tidy), tidy(own));
    process.send(row);
  }
}
