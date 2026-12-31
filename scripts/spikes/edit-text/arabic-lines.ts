import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { COMMON_WORDS } from './alphabets.ts';
import { linesPage, type ShownLine } from './arabic-lines-page.ts';
import { changeWord } from './change.ts';
import { areaOf, judge, opened } from './check.ts';
import { bytesOfFile, listed, root } from './files.ts';
import { linesOf } from './page-words.ts';
import { asItWas, factsOf, numbers, ours, saved } from './try.ts';

/**
 * Fifty changed lines of the public Arabic files, for the owner to read before Arabic lines can be changed in
 * the editor: arabic-check/lines.html and the pictures in arabic-check/lines-pictures. The letters are those of
 * the font in the file, and a change that does not pass the checks is left out, as the tool would refuse it.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-text/arabic-lines.ts
 */
const WANTED = 50;
/** More of each file than are needed, so that one with few good lines does not leave the page short. */
const EACH = 12;
const SCALE = 3;
const folder = path.join(root, 'arabic-check');
const pictures = path.join(folder, 'lines-pictures');

interface Made extends ShownLine {
  readonly before: string;
  readonly after: string;
}
interface Found {
  readonly made: readonly Made[];
  readonly refused: readonly string[];
}

/** A strip as wide as the page, so that the line is seen between its neighbours. */
function strip(
  document: mupdf.PDFDocument,
  at: number,
  areaFor: (transform: mupdf.Matrix) => readonly number[],
): string {
  const page = document.loadPage(at);
  const [left = 0, top = 0, right = 0, bottom = 0] = areaFor(page.getTransform());
  const bounds = page.getBounds().map((side) => side * SCALE);
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = bounds;
  const room = (bottom - top) * 0.55;
  const area: mupdf.Rect = [
    Math.floor(Math.max(x0, left - 60)),
    Math.floor(Math.max(y0, top - room)),
    Math.ceil(Math.min(x1, right + 60)),
    Math.ceil(Math.min(y1, bottom + room)),
  ];
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, area, false);
  pixmap.clear(255);
  const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  page.run(device, mupdf.Matrix.scale(SCALE, SCALE));
  device.close();
  const png = Buffer.from(pixmap.asPNG()).toString('base64');
  device.destroy();
  pixmap.destroy();
  page.destroy();
  return png;
}

function linesOfFile(name: string): Found {
  const file = listed().find((one) => one.name === name);
  if (file === undefined) throw new Error(`There is no ${name}`);
  const bytes = bytesOfFile(file);
  const [first, document] = [opened(bytes), opened(bytes)];
  const facts = factsOf(document, true);
  const next = numbers(`${name} lines`);
  const pick = <T>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const count = document.countPages();
  const [made, refused]: [Made[], string[]] = [[], []];
  const seen = new Set<string>();
  for (let nth = 0; made.length < EACH && nth < EACH * 8; nth++) {
    const at = Math.floor(next() * count);
    const lines = linesOf(document.findPage(at), facts.fonts);
    // A line with something beside the word, where it can be seen how the rest moves.
    const word = pick(
      lines
        .filter(({ layer, words, turn }) => layer === 0 && words.length > 2 && turn === 0)
        .flatMap(({ words }) => words)
        .filter(({ text }) => /^\p{Script=Arabic}{4,12}$/u.test(text)),
    );
    if (word === undefined) continue;
    const to = pick(
      COMMON_WORDS.ar.filter(
        (common) => common !== word.text && Math.abs(common.length - word.text.length) <= 2,
      ),
    );
    const key = `${String(at)} ${word.line.across.toFixed(0)}`;
    if (to === undefined || seen.has(key)) continue;
    seen.add(key);
    const page = document.findPage(at);
    const putBack = asItWas(page, document, word);
    const result = changeWord({
      document,
      page,
      lines,
      word,
      to,
      ours,
      ...facts,
      route: 'own font',
    });
    if (typeof result === 'string') refused.push(result);
    else {
      const after = opened(saved(document));
      const others = [at - 1, at + 1].filter((other) => other >= 0 && other < count);
      const verdict = judge(first, after, at, word, to, result, others);
      const isRight =
        verdict.isTextRight &&
        verdict.outside + verdict.oldAtPlace + verdict.otherPages === 0 &&
        verdict.inside > 0;
      if (isRight) {
        const areaFor = (transform: mupdf.Matrix) => areaOf(result, word, transform, SCALE);
        const words = word.line.words.map(({ text }) => text);
        made.push({
          ...{ file: name, page: at + 1, from: word.text, to },
          line: words.join(' '),
          changed: words.map((text, place) => (place === word.nth ? to : text)).join(' '),
          before: strip(first, at, areaFor),
          after: strip(after, at, areaFor),
        });
      } else refused.push('not as promised');
      after.destroy();
    }
    putBack();
  }
  return { made, refused };
}

if (process.send !== undefined) {
  const [, , name = ''] = process.argv;
  process.send(linesOfFile(name), () => process.exit());
} else {
  const names = listed()
    .filter(({ language }) => language === 'ar')
    .map(({ name }) => name)
    .sort();
  const found = new Map<string, Found>();
  const queue = [...names];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
        const own = name;
        await new Promise<void>((resolve) => {
          const child = fork(import.meta.filename, [own], {
            stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
          });
          child.on('message', (result) => found.set(own, result as Found));
          child.on('exit', () => {
            resolve();
          });
        });
      }
    }),
  );
  // One of each file in turn.
  const lines = Array.from({ length: EACH }, (_, nth) =>
    names.flatMap((name) => found.get(name)?.made[nth] ?? []),
  )
    .flat()
    .slice(0, WANTED)
    .toSorted((a, b) => names.indexOf(a.file) - names.indexOf(b.file) || a.page - b.page);
  mkdirSync(pictures, { recursive: true });
  for (const [nth, { before, after }] of lines.entries()) {
    const id = String(nth + 1).padStart(2, '0');
    writeFileSync(path.join(pictures, `${id}-before.png`), Buffer.from(before, 'base64'));
    writeFileSync(path.join(pictures, `${id}-after.png`), Buffer.from(after, 'base64'));
  }
  writeFileSync(path.join(folder, 'lines.html'), linesPage(lines));
  console.table(
    Object.fromEntries(
      names.map((name) => {
        const { made = [], refused = [] } = found.get(name) ?? {};
        const on = lines.filter(({ file }) => file === name).length;
        const why = Object.entries(Object.groupBy(refused, (one) => one));
        return [
          name.slice(0, 40),
          {
            'on the page': on,
            made: made.length,
            'left out': why.map(([one, all]) => `${String(all?.length ?? 0)} ${one}`).join(', '),
          },
        ];
      }),
    ),
  );
  console.log(`${String(lines.length)} lines in ${path.join(folder, 'lines.html')}`);
}
