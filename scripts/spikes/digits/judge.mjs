import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { seenIn, unpackedNet } from '../../../apps/tool-frame/src/recognise/digit-net.ts';
import { stripOf } from '../../../apps/tool-frame/src/recognise/digit-strip.ts';
import { withEasternNumbers } from '../../../apps/tool-frame/src/recognise/digits.ts';
import { isEastern, isWestern, key, printed, textAt, typed, wordsAt } from './count.mjs';
import { pages, sourceBox, states } from './pages.mjs';
import { fileOf, pictureOf } from './read.mjs';

/**
 * Holds what "read.mjs" kept against what stands on the pages, before and after a second look at the
 * numbers in ٠ to ٩.
 *
 *   node scripts/spikes/digits/judge.mjs [choose|judge] [--net=<file>] [--reader=paddle] [--data=now|script|best] [--faults]
 *     [--only=a76,made]    these files alone, so that several can run at a time
 */
const asked = (name) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const part = process.argv[2]?.startsWith('--') ? undefined : process.argv[2];
const data = asked('data') ?? 'now';
const weights = path.resolve(
  asked('net') ??
    path.join(import.meta.dirname, '../../../apps/tool-frame/src/recognise/digit-weights.ts'),
);
const isPaddle = asked('reader') === 'paddle';
const own = isPaddle ? undefined : unpackedNet((await import(pathToFileURL(weights))).digitWeights);
const paddle = isPaddle ? await (await import('./paddle.mjs')).paddleReader() : undefined;
/** The reader of PaddleOCR answers later, so the pictures are gathered until none is new. */
async function withReader(lines, page) {
  if (!isPaddle)
    return withEasternNumbers(lines, page, (cut, line) => seenIn(own, stripOf(cut, line)));
  const seen = new Map();
  for (;;) {
    const cuts = new Map();
    const words = withEasternNumbers(lines, page, (cut) => {
      const name = [cut.left, cut.top, cut.width, cut.height].join(' ');
      if (!seen.has(name)) cuts.set(name, cut);
      return seen.get(name) ?? [];
    });
    if (cuts.size === 0) return words;
    for (const [name, cut] of cuts) seen.set(name, await paddle(cut));
  }
}

const rows = new Map();
const faults = [];
const only = asked('only')?.split(',');
for (const page of pages.filter(
  (one) => (part === undefined || one.part === part) && (only?.includes(one.key) ?? true),
))
  for (const state of states) {
    const file = fileOf(data, page, state);
    if (!existsSync(file)) continue;
    const read = JSON.parse(readFileSync(file, 'utf8'));
    read.words = read.words.map((word) => ({ ...word, text: printed(word.text, page) }));
    const { width, height, slant, lines, twice } = read;
    let after = twice;
    const settled = new Set();
    if (data === 'now') {
      const picture = { width, height, dots: gunzipSync(readFileSync(pictureOf(page, state))) };
      const latin = new Map(
        lines.flatMap(({ words }, line) => words.map((word, at) => [word, twice[line].words[at]])),
      );
      after = (await withReader(lines, { picture, slant })).map((line) => ({
        ...line,
        words: line.words.map((word) => {
          if (latin.has(word)) return latin.get(word);
          const { x0, y0, x1, y1 } = word.bbox;
          const source = sourceBox(state, picture, slant, [x0, y0, x1, y1]);
          settled.add(source);
          return { ...word, source };
        }),
      }));
    }
    const group = `${page.part} ${page.key} ${state}`;
    const row = rows.get(group) ?? {};
    rows.set(group, row);
    const add = (name, value) => (row[name] = (row[name] ?? 0) + Number(value));
    // What was taken for a number in ٠ to ٩ where none stands.
    for (const { words } of after)
      for (const word of words.filter(({ source }) => settled.has(source))) {
        const there = read.words.filter(({ box }) => meets(box, word.source));
        const isWrong = !there.some(({ text }) => isEastern(text)) && /\p{Nd}/u.test(word.text);
        add('taken', isWrong);
        if (isWrong)
          faults.push(
            `${page.id} ${state}: TAKEN ${there.map(({ text }) => text).join(' ')} => ${word.text}`,
          );
      }
    for (const { text, box } of read.words) {
      const [before, now] = [twice, after].map((one) => textAt(one, box));
      const wanted = key(text);
      if (wanted === '') continue;
      // A number that the file glues to a word, such as that of a footnote, is counted apart.
      const kind = isEastern(text)
        ? /\p{L}/u.test(text)
          ? 'beside'
          : '٠-٩'
        : isWestern(text)
          ? '0-9'
          : 'words';
      add(kind, 1);
      add(`${kind} before`, before === wanted);
      add(`${kind} after`, now === wanted);
      add(`${kind} worse`, before === wanted && now !== wanted);
      if (kind === '٠-٩') {
        const at = wordsAt(after, box);
        // Whether our own reader said something here, right or wrong.
        add('noticed', now === wanted || at.some(({ source }) => settled.has(source)));
        if (now !== wanted)
          faults.push(
            `${page.id} ${state}: ${text} => ${at.map(typed).join(' ')} (${wordsAt(twice, box).map(typed).join(' ')})`,
          );
      } else if (kind !== 'beside' && before === wanted && now !== wanted)
        faults.push(`${page.id} ${state}: WORSE ${text} => ${now}`);
    }
  }
function meets(a, b) {
  const [wide, high] = [
    Math.min(a[2], b[2]) - Math.max(a[0], b[0]),
    Math.min(a[3], b[3]) - Math.max(a[1], b[1]),
  ];
  return wide > 0 && high > 0;
}
const table = {};
for (const [group, row] of rows) {
  const of = (kind) =>
    `${row[`${kind} before`] ?? 0} > ${row[`${kind} after`] ?? 0} of ${row[kind] ?? 0}`;
  table[group] = {
    '٠-٩ right': of('٠-٩'),
    '%': ((100 * row['٠-٩ after']) / row['٠-٩']).toFixed(1),
    missed: row['٠-٩'] - row.noticed || 0,
    'taken for one': row.taken,
    worse: row['٠-٩ worse'],
    'beside letters': of('beside'),
    '0-9 right': of('0-9'),
    '0-9 worse': row['0-9 worse'],
    words: of('words'),
    'words worse': row['words worse'],
  };
}
console.table(table);
if (process.argv.includes('--faults')) console.log(faults.join('\n'));
