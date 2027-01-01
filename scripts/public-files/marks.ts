import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import { bytesSource, type DocumentId } from '../../packages/pdf-core/src/engine.ts';
import { lookAgain } from '../../packages/pdf-core/src/look-again/index.ts';
import { createMupdfEngine } from '../../packages/pdf-core/src/node.ts';
import type {
  FileMarkChange,
  FileMarkOnPage,
} from '../../packages/pdf-core/src/annotate/in-file/report.ts';

/**
 * How the marks that other programs made are shown, changed and removed (docs/tools/edit-pdf-marks.md).
 *
 *   node scripts/public-files/marks-fetch.ts            (once)
 *   node scripts/public-files/marks.ts [part of a name] [--list]
 *
 * Each mark alone is laid over its page without it, as the editor shows a chosen one, and has to look like the page
 * as it was. Then all of them are removed, and all that can be changed are moved, recoloured and given other words,
 * and both files go through the look at the finished file. "Not as promised" and "still there" have to be 0. Run it
 * after a change of packages/pdf-core/src/annotate/in-file or of look-again/marks.ts.
 */
const PAGES = 40;
const SCALE = 1.5;
const BY = [6, 9] as const;
const root = process.env.PDF_TOOLS_FILES ?? path.resolve(import.meta.dirname, '../..');
const folder = path.join(root, 'public-files/marks');
const others = process.argv.slice(2);
const isList = others.includes('--list');
const part = others.find((one) => !one.startsWith('--')) ?? '';

interface Picture {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray;
}

/** Which program wrote a mark, by what it wrote into it. "Not said" is no guess. */
function programOf(own: mupdf.PDFObject): string {
  const text = (name: string) => {
    const value = own.get(name);
    return value.isString() ? value.asString() : '';
  };
  const look = own.get('AP', 'N', 'Resources', 'ExtGState');
  const states: string[] = [];
  if (look.isDictionary()) look.forEach((_, key) => states.push(String(key)));
  if (states.some((name) => name.startsWith('FOXIT'))) return 'Foxit';
  if (!own.get('AAPL:AKExtras').isNull()) return 'Preview';
  // Only pdf.js, which is in Firefox, writes how a mark is turned as the pages are: src/core/annotation.js there.
  if (!own.get('Rotate').isNull()) return 'Firefox (pdf.js)';
  const [, api] = /APIVersion="([A-Za-z]+)/.exec(text('RC')) ?? [];
  if (api === 'Acrobat') return 'Acrobat';
  if (text('NM').startsWith('okular')) return 'Okular';
  if (text('NM').startsWith('fitz')) return 'PyMuPDF';
  return api ?? 'not said';
}

/** Puts a mark over its page, as the editor does. */
function laidOver(page: Picture, mark: Picture, x0: number, y0: number, isInk: boolean) {
  const pixels = page.pixels.slice();
  for (let y = 0; y < mark.height; y++) {
    for (let x = 0; x < mark.width; x++) {
      const [px, py] = [x + x0, y + y0];
      if (px < 0 || py < 0 || px >= page.width || py >= page.height) continue;
      const [to, from] = [(py * page.width + px) * 4, (y * mark.width + x) * 4];
      const alpha = (mark.pixels[from + 3] ?? 0) / 255;
      for (let part = 0; part < 3; part++) {
        const below = page.pixels[to + part] ?? 0;
        const own = mark.pixels[from + part] ?? 0;
        pixels[to + part] = below * (1 - alpha) + (isInk ? (own * below) / 255 : own) * alpha;
      }
    }
  }
  return pixels;
}
/** How many points of the picture look another colour to a person. */
function differing(one: Uint8ClampedArray, other: Uint8ClampedArray): number {
  let count = 0;
  for (let at = 0; at < one.length; at += 4) {
    const far = (part: number) => Math.abs((one[at + part] ?? 0) - (other[at + part] ?? 0)) > 48;
    if (far(0) || far(1) || far(2)) count++;
  }
  return count;
}

interface Row {
  readonly file: string;
  readonly program: string;
  readonly mark: FileMarkOnPage;
  /** "right", why it is not seen, or how much is not right. */
  readonly look: string;
}
/** Why no viewer shows a mark. */
const UNSEEN = ['hidden', 'off the page', 'nothing in it'];
const rows: Row[] = [];
const faults: string[] = [];
const notOpened: string[] = [];

async function lookAt(name: string): Promise<void> {
  const bytes = new Uint8Array(readFileSync(path.join(folder, name)));
  const engine = createMupdfEngine();
  let id: DocumentId;
  try {
    id = engine.open(bytesSource(bytes));
  } catch (error) {
    notOpened.push(`${name}: ${String(error)}`);
    return;
  }
  const pdf = new mupdf.PDFDocument(bytes);
  const removed: FileMarkChange[] = [];
  const changed: FileMarkChange[] = [];
  const count = Math.min(PAGES, pdf.countPages());
  for (let at = 0; at < count; at++) {
    const marks = engine.marksOn(id, at);
    if (marks.length === 0) continue;
    const list = pdf.findPage(at).get('Annots');
    const own: mupdf.PDFObject[] = [];
    for (let nth = 0; nth < list.length; nth++) {
      // Some lists have empty places.
      const subtype = list.get(nth, 'Subtype');
      if (!subtype.isName()) continue;
      const type = subtype.asName();
      if (!['Link', 'Popup', 'Widget'].includes(type)) own.push(list.get(nth));
    }
    const seen = pdf.loadPage(at).getAnnotations().length;
    if (seen !== own.length)
      faults.push(
        `${name} ${String(at + 1)}: ${String(own.length)} marks, the engine has ${String(seen)}`,
      );
    const page = engine.renderPage(id, at, SCALE);
    for (const mark of marks) {
      // A chosen mark lies over the others, so those above it are left out of both pictures.
      const above = marks.filter((other) => other.id > mark.id).map((other) => other.id);
      const full = engine.renderPage(id, at, SCALE, above);
      const without = engine.renderPage(id, at, SCALE, [mark.id, ...above]);
      const [picture] = engine.drawMarks(id, at, [{ page: at, id: mark.id }], SCALE);
      const shows = differing(full.pixels, without.pixels);
      const { x: left, y: top, width, height } = mark.box;
      const isOff =
        width + height > 0 &&
        (left + width <= 0 ||
          top + height <= 0 ||
          left * SCALE >= page.width ||
          top * SCALE >= page.height);
      let look = mark.isHidden ? 'hidden' : isOff ? 'off the page' : 'nothing in it';
      // One that stays as it is stays in the picture of the page.
      if (shows > 0 && !mark.can.move && !mark.can.recolour) look = 'right';
      else if (shows > 0 && picture !== undefined) {
        const [x, y] = [Math.round(picture.box.x * SCALE), Math.round(picture.box.y * SCALE)];
        const over = laidOver(without, picture, x, y, mark.isInk);
        const wrong = differing(over, full.pixels);
        look =
          wrong <= Math.max(8, shows * 0.02) ? 'right' : `${String(wrong)} of ${String(shows)}`;
      }
      const source = own[mark.id];
      rows.push({ file: name, program: source ? programOf(source) : 'not said', mark, look });
      removed.push({ page: at, id: mark.id, isRemoved: true });
      const { move, recolour, note } = mark.can;
      if (move || recolour || note)
        changed.push({
          ...{ page: at, id: mark.id },
          ...(move && { by: BY }),
          ...(recolour && { color: [0.1, 0.5, 0.2] as const }),
          ...(note && { text: 'Words of the check' }),
        });
    }
  }
  for (const [what, changes] of Object.entries({ removed, changed })) {
    if (changes.length === 0) continue;
    try {
      const saved = engine.save(engine.changeMarks(id, changes), { protectLike: id });
      const finished = new Uint8Array(await saved.arrayBuffer());
      const gone = engine.marksGone(id, changes);
      const twins = engine.markTwins(id, changes, gone);
      const marks = gone.map((trace, at) => ({ ...trace, most: twins[at] ?? 0 }));
      if ((await lookAgain(finished, undefined, { marks })).length > 0)
        faults.push(`${name}, ${what}: still there`);
      const after = createMupdfEngine();
      const now = after.open(bytesSource(finished));
      for (const [page, here] of Map.groupBy(changes, (change) => change.page)) {
        const left = after.marksOn(now, page);
        if (what === 'removed') {
          if (left.length > 0) faults.push(`${name} ${String(page + 1)}, removed: has marks`);
          const wanted = engine.renderPage(
            id,
            page,
            SCALE,
            here.map((one) => one.id),
          );
          const wrong = differing(wanted.pixels, after.renderPage(now, page, SCALE).pixels);
          if (wrong > 0)
            faults.push(`${name} ${String(page + 1)}, removed: ${String(wrong)} points`);
          continue;
        }
        const wanted = engine.drawMarks(id, page, here, 1);
        for (const one of wanted) {
          const [got] = after.drawMarks(now, page, [{ page, id: one.id }], 1);
          const change = here.find((each) => each.id === one.id);
          const [x = 0, y = 0] = change?.by ?? [];
          const isSame =
            got !== undefined &&
            Math.abs(got.box.x - one.box.x - x) <= 1.01 &&
            Math.abs(got.box.y - one.box.y - y) <= 1.01 &&
            // Moved by part of a point, its picture can be one wider.
            Math.abs(got.width - one.width) <= 1 &&
            Math.abs(got.height - one.height) <= 1 &&
            (got.width !== one.width ||
              got.height !== one.height ||
              differing(got.pixels, one.pixels) <= Math.max(8, one.pixels.length / 4 / 50));
          if (!isSame)
            faults.push(`${name} ${String(page + 1)}, changed ${String(one.id)}: not as promised`);
        }
      }
      after.closeAll();
    } catch (error) {
      faults.push(`${name}, ${what}: ${String(error)}`);
    }
  }
  engine.closeAll();
}

const names = readdirSync(folder).filter((name) => name.endsWith('.pdf') && name.includes(part));
for (const name of names) {
  try {
    await lookAt(name);
  } catch (error) {
    faults.push(`${name}: ${String(error)}`);
  }
}

const sum = (own: readonly Row[], is: (row: Row) => boolean) => own.filter(is).length;
const table = (by: (row: Row) => string) =>
  Object.fromEntries(
    [...Map.groupBy([...rows], by), ['all', rows] as const]
      .toSorted(([, one], [, other]) => one.length - other.length)
      .map(([name, own]) => [
        name,
        {
          files: new Set(own.map(({ file }) => file)).size,
          marks: own.length,
          right: sum(own, ({ look }) => look === 'right'),
          ...Object.fromEntries(UNSEEN.map((why) => [why, sum(own, ({ look }) => look === why)])),
          'not right': sum(own, ({ look }) => look !== 'right' && !UNSEEN.includes(look)),
          moves: sum(own, ({ mark }) => mark.can.move),
          recolours: sum(own, ({ mark }) => mark.can.recolour),
          'new words': sum(own, ({ mark }) => mark.can.note),
          'only goes': sum(own, ({ mark }) => !Object.values(mark.can).includes(true)),
          replies: own.reduce((all, { mark }) => all + mark.replies.length, 0),
        },
      ]),
  );
console.table(table(({ program }) => program));
console.table(table(({ mark }) => mark.kind));
const byFile = [...Map.groupBy(rows, ({ file }) => file).values()];
const isRight = (own: readonly Row[]) =>
  own.every(({ look }) => look === 'right' || UNSEEN.includes(look));
console.log(
  `${String(byFile.length)} files with marks, all of them right in ${String(byFile.filter(isRight).length)}`,
);
console.log(`${String(names.length)} files, ${String(notOpened.length)} do not open`);
for (const one of notOpened) console.log(`  ${one}`);
for (const { file, mark, look, program } of rows)
  if (isList || !['right'].includes(look))
    console.log(
      `${look}  ${file}  ${mark.kind} ${String(mark.id)}  ${program}${mark.isHidden ? '  hidden' : ''}`,
    );
console.log(`${String(faults.length)} faults`);
for (const one of faults) console.log(`  ${one}`);
