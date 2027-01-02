import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as mupdf from 'mupdf';

/**
 * Fills in every form among the public files, once in Latin and once in Arabic letters, and counts what is seen
 * afterwards: the words of an answer, the entry of a list, and the frame and the background of a field. Numbers only,
 * see docs/tools/signing.md, "Real forms". In half a minute:
 *
 *   node scripts/public-files/forms.ts [--part=<of a name>] [--code=<another copy of the repository>] [--names]
 */
const root = path.resolve(import.meta.dirname, '../..');
const option = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const code = path.resolve(option('code') ?? root, 'packages/pdf-core/src/node.ts');
const { createMupdfEngine, bytesSource, fontFiles } = (await import(
  pathToFileURL(code).href
)) as typeof import('../../packages/pdf-core/src/node.ts');

const folders = [
  process.env.PUBLIC_FILES ?? path.join(root, 'public-files'),
  path.join(root, 'spike-files/s46-forms'),
];
const ANSWERS = { Latin: 'Anna 25', Arabic: 'منى ٢٥' } as const;
/** How many points of the edge are looked at, and how much greyer or lighter they may be on average, of 255. */
const [EDGE, MOST_CHANGE] = [2, 20];

type Box = readonly [x: number, y: number, width: number, height: number];

function opened(bytes: Uint8Array): mupdf.PDFDocument {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}

/** The edges of pages, each drawn once, at a dot to a point. */
function edgesOf(pdf: mupdf.PDFDocument) {
  const drawn = new Map<number, { width: number; height: number; grey: Uint8Array }>();
  return (page: number, [x, y, width, height]: Box): number[] => {
    let picture = drawn.get(page);
    if (picture === undefined) {
      const loaded = pdf.loadPage(page);
      const pixmap = loaded.toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
      picture = {
        width: pixmap.getWidth(),
        height: pixmap.getHeight(),
        grey: new Uint8Array(pixmap.getPixels()),
      };
      pixmap.destroy();
      loaded.destroy();
      drawn.set(page, picture);
    }
    const edge: number[] = [];
    const [left, top] = [Math.round(x), Math.round(y)];
    const [right, bottom] = [Math.round(x + width), Math.round(y + height)];
    for (let row = Math.max(top, 0); row < Math.min(bottom, picture.height); row++)
      for (let column = Math.max(left, 0); column < Math.min(right, picture.width); column++) {
        const inside = Math.min(column - left, right - 1 - column, row - top, bottom - 1 - row);
        if (inside < EDGE) edge.push(picture.grey[row * picture.width + column] ?? 255);
      }
    return edge;
  };
}

/** The letters in a part of a page, in any order, once the fields are part of it. */
function lettersOf(pdf: mupdf.PDFDocument) {
  pdf.bake(false, true);
  const pages = new Map<number, { letter: string; x: number; y: number }[]>();
  return (page: number, [x, y, width, height]: Box): Set<string> => {
    let letters = pages.get(page);
    if (letters === undefined) {
      const all: { letter: string; x: number; y: number }[] = [];
      const loaded = pdf.loadPage(page);
      loaded.toStructuredText('').walk({
        onChar(letter, [left, base]) {
          for (const one of letter.normalize('NFKC')) all.push({ letter: one, x: left, y: base });
        },
      });
      loaded.destroy();
      pages.set(page, all);
      letters = all;
    }
    const isIn = (one: { x: number; y: number }) =>
      one.x >= x - 1 && one.x <= x + width + 1 && one.y >= y - 1 && one.y <= y + height + 1;
    return new Set(letters.filter(isIn).map(({ letter }) => letter));
  };
}

const total = { forms: 0, text: 0, textSeen: 0, lists: 0, listsSeen: 0, frames: 0, framesKept: 0 };
let secrets = 0;
const isIncluded = (name: string) => name.endsWith('.pdf') && name.includes(option('part') ?? '');
for (const folder of folders)
  for (const name of readdirSync(folder).filter(isIncluded)) {
    const bytes = new Uint8Array(readFileSync(path.join(folder, name)));
    const own = { ...total };
    for (const [script, answer] of Object.entries(ANSWERS)) {
      const engine = createMupdfEngine();
      engine.useFonts({
        arabic: bytesSource(readFileSync(fontFiles.arabic)),
        latin: bytesSource(readFileSync(fontFiles.latin)),
      });
      try {
        const id = engine.open(bytesSource(bytes));
        const fields = engine.formFields(id).fields.filter(({ isReadOnly }) => !isReadOnly);
        const filled = fields.filter(({ type }) => type === 'text' || type === 'choice');
        if (filled.length === 0) break;
        if (script === 'Latin') total.forms++;
        const answers = new Map<string, { value: string | string[]; shown: string }>();
        for (const field of filled) {
          if (field.type === 'text') {
            const word = Array.from(answer)
              .slice(0, field.maxLength ?? Infinity)
              .join('');
            answers.set(field.key, { value: word, shown: word });
          } else if (field.type === 'choice') {
            const last = field.options.findLast(({ label }) => label.trim() !== '');
            if (last !== undefined)
              answers.set(field.key, { value: [last.value], shown: last.label });
          }
        }
        const values = Object.fromEntries([...answers].map(([key, { value }]) => [key, value]));
        const result = new Uint8Array(
          await engine.save(engine.fillForm(id, values, { flatten: false })).arrayBuffer(),
        );
        const [before, after] = [edgesOf(opened(bytes)), edgesOf(opened(result))];
        const letters = lettersOf(opened(result));
        const framed = framesIn(opened(bytes));
        for (const field of filled) {
          const wanted = answers.get(field.key);
          if (wanted === undefined) continue;
          const found = letters(field.page, field.box);
          const isSeen = Array.from(wanted.shown.normalize('NFKC'))
            .filter((letter) => letter.trim() !== '')
            .every((letter) => found.has(letter));
          if (field.type === 'text' && field.isSecret) {
            secrets++;
            if (isSeen) console.log(`A code word can be read: ${name}`);
          } else if (field.type === 'text') {
            total.text++;
            if (isSeen) total.textSeen++;
          } else {
            total.lists++;
            if (isSeen) total.listsSeen++;
          }
          if (!framed(field.page, field.name)) continue;
          const [one, other] = [before(field.page, field.box), after(field.page, field.box)];
          const change =
            one.reduce((sum, grey, at) => sum + Math.abs(grey - (other[at] ?? 255)), 0) /
            Math.max(one.length, 1);
          total.frames++;
          if (change <= MOST_CHANGE) total.framesKept++;
          else if (process.argv.includes('--names'))
            console.log(
              `  ${script}: "${field.name}" on page ${String(field.page + 1)}, ${change.toFixed(0)}`,
            );
        }
      } catch (error) {
        console.log(`${name.slice(0, 60)}: ${String(error).slice(0, 80)}`);
      }
    }
    if (total.forms > own.forms) {
      const since = (key: keyof typeof total) => total[key] - own[key];
      const said = [
        `words ${String(since('textSeen'))} of ${String(since('text'))}`,
        `lists ${String(since('listsSeen'))} of ${String(since('lists'))}`,
        `frames ${String(since('framesKept'))} of ${String(since('frames'))}`,
      ];
      console.log(`${name.slice(0, 60)}: ${said.join(', ')}`);
    }
  }
console.log(total, { secrets });

/** Whether the field has a drawing, and says that a frame or a background belongs to it. */
function framesIn(pdf: mupdf.PDFDocument) {
  const names = new Map<number, Set<string>>();
  return (page: number, name: string): boolean => {
    let framed = names.get(page);
    if (framed === undefined) {
      const loaded = pdf.loadPage(page);
      const widgets = loaded.getWidgets().filter((widget) => {
        const object = widget.getObject();
        const isColour = (entry: string) => object.get('MK', entry).length > 0;
        return object.get('AP', 'N').isStream() && (isColour('BG') || isColour('BC'));
      });
      framed = new Set(widgets.map((widget) => widget.getName()));
      names.set(page, framed);
      loaded.destroy();
    }
    return framed.has(name);
  };
}
