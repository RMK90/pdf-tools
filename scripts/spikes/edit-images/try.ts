import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as mupdf from 'mupdf';
import {
  areaIn,
  joined,
  type Area,
  type Six,
} from '../../../packages/pdf-core/src/redact/shapes.ts';
import { itemsOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { bytesOfFile, listed, type Listed } from '../edit-text/files.ts';
import { moved, removed, replaced, unitOf, write } from './change.ts';
import { isPointed, own, type Group, type Row } from './count.ts';
import {
  differences,
  isPaintedAt,
  isPlain,
  likeness,
  lookAt,
  lookFor,
  SCALE,
  type Kept,
  type Look,
} from './look.ts';
import { met, sizeOf, walkPictures, type Drawn } from './pictures.ts';

/**
 * Moves, resizes, replaces and removes pictures all over the 110 files, each in a copy of its own, and opens
 * every copy again. For docs/studies/edit-images.md. Reads what count.ts has kept.
 *
 *   PDF_TOOLS_FILES=<main folder> node scripts/spikes/edit-images/try.ts [part of a name] [--list] [--each=<in a file>]
 *
 * The pictures are chosen by numbers that are the same in every run, among those that a person would point at:
 * 24 points wide and high at least, and under 80% of the page. Another picture each time, if there are so many.
 * "--pictures" writes each page before and after into spike-files/s46-images/pages.
 */
const PROCESSES = 4;
const option = (name: string) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3);
const EACH = Number(option('each') ?? 4);

export type Way = 'move' | 'resize' | 'replace' | 'remove: drawing alone' | 'remove: all';
export interface Trial {
  readonly file: string;
  readonly set: string;
  /** From 1. */
  readonly page: number;
  readonly way: Way;
  readonly pieces: number;
  readonly where: string;
  readonly otherPages: number;
  /** A limit or a mask outside of the picture's own part would cut or hide it at its new place. */
  readonly held: 'limit' | 'mask' | undefined;
  readonly outside: number;
  /** Where it was and where it is now, in points. */
  readonly from: Area;
  readonly to: Area;
  /** Pixels at the new place that differ from the page without the picture. */
  readonly seen: number;
  readonly inside: number;
  readonly isTextSame: boolean;
  /** Other pages looked at, and those that look or read differently. */
  readonly lookedAt: number;
  readonly changedPages: number;
  /** The engine no longer paints it at the old place, and paints it at the new one. */
  readonly isGoneThere: boolean;
  readonly isThere: boolean;
  /** Moved onto empty paper: the share of its pixels that are the same as before. */
  readonly likeness: number | undefined;
  /** What the place looks like after it was removed. */
  readonly isPlainAfter: boolean | undefined;
  /** Letters that lay on it stay, seen and unseen. */
  readonly over: number;
  readonly unseen: number;
  readonly kept: Kept | undefined;
  /** A text for screen readers that describes it, and a small picture of the page, are still there. */
  readonly label: boolean;
  readonly thumb: boolean;
}

interface Counted {
  readonly name: string;
  readonly rows: readonly Row[];
  readonly groups: readonly Group[];
}
interface Job {
  readonly file: Listed;
  readonly counted: Counted;
}

/** The same numbers in every run, as in the study of text. */
export function numbers(seed: string): () => number {
  let state = Array.from(seed).reduce((sum, sign) => (sum * 31 + sign.charCodeAt(0)) >>> 0, 7);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export const opened = (bytes: Uint8Array) => new mupdf.PDFDocument(bytes);
/** Gives the memory back at once: fifteen copies of a file of 47 MB were too much for the engine. */
function taken(buffer: mupdf.Buffer): Uint8Array {
  const bytes = buffer.asUint8Array().slice();
  buffer.destroy();
  return bytes;
}
export const saved = (document: mupdf.PDFDocument): Uint8Array =>
  taken(document.saveToBuffer('garbage,compress,encrypt=none'));

/** A picture of our own: no colour of it is plain, and its halves can be told apart. */
export function ourPicture(): mupdf.Image {
  const [wide, high] = OURS;
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, wide, high], false);
  const pixels = pixmap.getPixels();
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const at = y * pixmap.getStride() + x * 3;
      pixels[at] = 40 + Math.round((180 * x) / wide);
      pixels[at + 1] = y < high / 2 ? 190 : 90;
      pixels[at + 2] = 60 + Math.round((150 * y) / high);
    }
  return new mupdf.Image(pixmap);
}
export const OURS = [300, 200] as const;

/** The entry of the tags that holds a number of a page, as the trial changes it. */
export function tagOf(
  document: mupdf.PDFDocument,
  page: mupdf.PDFObject,
  mcid: number | undefined,
) {
  if (mcid === undefined) return undefined;
  const tree = document.getTrailer().get('Root', 'StructTreeRoot');
  const key = page.get('StructParents');
  if (!tree.isDictionary() || !key.isNumber()) return undefined;
  const find = (node: mupdf.PDFObject, depth: number): mupdf.PDFObject | undefined => {
    const numbers = itemsOf(node.get('Nums'));
    for (let at = 0; at + 1 < numbers.length; at += 2)
      if (numbers[at]?.asNumber() === key.asNumber()) return numbers[at + 1];
    if (depth > 20) return undefined;
    for (const kid of itemsOf(node.get('Kids'))) {
      const [low, high] = itemsOf(kid.get('Limits')).map((one) => one.asNumber());
      if (
        low !== undefined &&
        high !== undefined &&
        (key.asNumber() < low || key.asNumber() > high)
      )
        continue;
      const found = find(kid, depth + 1);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const list = find(tree.get('ParentTree'), 0);
  const tag = list?.isArray() === true ? list.get(mcid) : undefined;
  return tag?.isDictionary() === true ? tag : undefined;
}
const LABELS = ['Alt', 'ActualText', 'T', 'E'];
const hasLabel = (tag: mupdf.PDFObject | undefined): boolean =>
  tag !== undefined &&
  ['Alt', 'ActualText'].some(
    (key) => tag.get(key).isString() && tag.get(key).asString().trim() !== '',
  );

/** The pieces of one picture, as they stand in a copy of the file. */
export function piecesIn(page: mupdf.PDFObject, rows: readonly Row[], group: number): Drawn[] {
  const pieces: Drawn[] = [];
  let nth = 0;
  walkPictures(page, {
    onPicture: (drawn) => {
      if (rows[nth]?.group === group) pieces.push(drawn);
      nth++;
    },
  });
  if (nth !== rows.length) throw new Error('The page reads differently');
  return pieces;
}

export const around = (areas: readonly Area[]): Area => [
  Math.min(...areas.map((one) => one[0])),
  Math.min(...areas.map((one) => one[1])),
  Math.max(...areas.map((one) => one[2])),
  Math.max(...areas.map((one) => one[3])),
];
export function paperOf(page: mupdf.PDFObject): Area {
  const crop = page.getInheritable('CropBox');
  const [x0 = 0, y0 = 0, x1 = 612, y1 = 792] = itemsOf(
    crop.isArray() ? crop : page.getInheritable('MediaBox'),
  ).map((side) => side.asNumber());
  return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
}
const PAGES = path.join(own, 'pages');
function pngOf(document: mupdf.PDFDocument, at: number): Uint8Array {
  const page = document.loadPage(at);
  const pixmap = page.toPixmap(mupdf.Matrix.scale(0.7, 0.7), mupdf.ColorSpace.DeviceRGB);
  const bytes = pixmap.asPNG().slice();
  pixmap.destroy();
  page.destroy();
  return bytes;
}
const half = (value: number) => Math.round(value * 2) / 2;

async function tryFile({ file, counted }: Job): Promise<Trial[]> {
  const bytes = bytesOfFile(file);
  const before = opened(bytes);
  const next = numbers(file.name);
  const ours = ourPicture();
  const trials: Trial[] = [];
  const all = counted.groups.map((group, number) => ({ ...group, number })).filter(isPointed);
  // A copy of the same picture on the next page teaches nothing new.
  const taken = new Set<number>();
  const picked: (typeof all)[number][] = [];
  const objectOf = (group: number) => counted.rows.find((row) => row.group === group)?.object ?? 0;
  for (let tries = 0; picked.length < EACH && tries < 60 && all.length > 0; tries++) {
    const one = all[Math.floor(next() * all.length)];
    if (one === undefined || picked.includes(one)) continue;
    const object = objectOf(one.number);
    if (object !== 0 && taken.has(object)) continue;
    taken.add(object);
    picked.push(one);
  }

  const looks = new Map<string, Look>();
  const lookBefore = (at: number, scale: number) => {
    const key = `${String(at)} ${String(scale)}`;
    const known = looks.get(key) ?? lookAt(before, at, scale);
    looks.set(key, known);
    return known;
  };
  for (const group of picked) {
    const at = group.page;
    const rows = counted.rows.filter((row) => row.page === at);
    const own = rows.filter((row) => row.group === group.number);
    const objects = new Set(own.map(({ object }) => object).filter((object) => object !== 0));
    const sharing = [
      ...new Set(
        counted.rows
          .filter((row) => row.page !== at && objects.has(row.object))
          .map(({ page }) => page),
      ),
    ];
    const others = [...new Set([at - 1, at + 1, 0, ...sharing.slice(0, 2)])].filter(
      (other) => other >= 0 && other < before.countPages() && other !== at,
    );
    const first = lookBefore(at, SCALE);
    const { dx, dy, factor } = chosenChange(before, at, rows, group.number, next, first);

    // The page without the picture comes first: what is seen of it in the others is held against that.
    let bare: Look | undefined;
    for (const way of [
      'remove: drawing alone',
      'move',
      'resize',
      'replace',
      'remove: all',
    ] as const) {
      const document = opened(bytes);
      const page = document.findPage(at);
      const pieces = piecesIn(page, rows, group.number);
      const paper = paperOf(page);
      const area = met(around(pieces.map((one) => one.area)), paper);
      const needle = needleOf(pieces[0]);
      const tag = tagOf(document, page, pieces[0]?.marks.mcid);
      let onPage: Six = [1, 0, 0, 1, 0, 0];
      let target: Six | undefined;
      if (way === 'move') onPage = [1, 0, 0, 1, dx, dy];
      if (way === 'resize')
        onPage = [factor, 0, 0, factor, area[0] * (1 - factor), area[1] * (1 - factor)];
      const firstMatrix = pieces[0]?.matrix ?? onPage;
      if (way === 'move' || way === 'resize') {
        write(document, page, moved(pieces, onPage));
        target = joined(firstMatrix, onPage);
      } else if (way === 'replace') {
        const rotate = page.getInheritable('Rotate');
        const turn = ((rotate.isNumber() ? rotate.asNumber() : 0) + 360) % 360;
        const shown = met(area, unionClip(pieces, paper));
        const { edits, at: place } = replaced(pieces, 'NewPicture', {
          ...{ area: shown, turn, ratio: OURS[0] / OURS[1] },
        });
        target = place;
        write(document, page, edits, {
          pictures: new Map([['NewPicture', document.addImage(ours)]]),
          drops: true,
        });
      } else {
        const isAll = way === 'remove: all';
        write(document, page, removed(pieces), { drops: isAll });
        if (isAll) {
          page.delete('Thumb');
          if (tag !== undefined) for (const key of LABELS) tag.delete(key);
        }
      }
      const result = saved(document);
      document.destroy();
      const after = opened(result);
      const second = lookAt(after, at);
      const isChange = way === 'move' || way === 'resize';
      const newArea: Area = isChange
        ? [
            area[0] * onPage[0] + onPage[4],
            area[1] * onPage[3] + onPage[5],
            area[2] * onPage[0] + onPage[4],
            area[3] * onPage[3] + onPage[5],
          ]
        : area;
      const { outside, inside } = differences(first, second, [area, newArea]);
      if (way === 'remove: drawing alone') bare = second;
      const seen = bare === undefined ? 0 : differences(bare, second, [newArea]).inside;
      const size = first.pictures.find((one) =>
        one.matrix.every((side, nth) => Math.abs(side - (firstMatrix[nth] ?? 0)) < 0.05),
      );
      const isOurs = way === 'replace';
      const oldSize = size === undefined ? undefined : ([size.wide, size.high] as const);
      const onPlain =
        way === 'move' && isPlain(first, newArea) && own.every(({ over }) => over === 0);
      const changedPages = others.filter((other) => {
        const [one, two] = [lookBefore(other, 1), lookAt(after, other, 1)];
        return one.text !== two.text || differences(one, two, []).outside > 0;
      }).length;
      const pageAfter = after.findPage(at);
      const tagAfter = tagOf(after, pageAfter, pieces[0]?.marks.mcid);
      trials.push({
        ...{ file: file.name, set: file.set, page: at + 1, way, pieces: pieces.length },
        where: own[0]?.where ?? '',
        otherPages: sharing.length,
        held: isChange ? heldBy(pieces, area, onPage) : undefined,
        ...{ outside, inside, seen, changedPages },
        ...{ from: area, to: newArea },
        isTextSame: first.text === second.text,
        lookedAt: others.length,
        isGoneThere:
          isPaintedAt(second, firstMatrix, oldSize) < isPaintedAt(first, firstMatrix, oldSize),
        isThere: target !== undefined && isPaintedAt(second, target, isOurs ? OURS : oldSize) > 0,
        likeness: onPlain ? likeness(first, second, area, [dx * SCALE, -dy * SCALE]) : undefined,
        isPlainAfter: way.startsWith('remove') ? isPlain(second, shrunk(area)) : undefined,
        over: Math.max(0, ...own.map((row) => row.over)),
        unseen: Math.max(0, ...own.map((row) => row.unseen)),
        kept:
          needle === undefined || isChange
            ? undefined
            : await lookFor(result, needle.bytes, needle.size).catch(() => undefined),
        label: hasLabel(tagAfter),
        thumb: !pageAfter.get('Thumb').isNull(),
      });
      if (process.argv.includes('--pictures')) {
        const name = `${file.name.slice(0, 50)} ${String(at + 1)}-${String(group.number)}`;
        if (way === 'move') writeFileSync(path.join(PAGES, `${name} 0.png`), pngOf(before, at));
        writeFileSync(
          path.join(PAGES, `${name} ${String(WAYS.indexOf(way) + 1)}.png`),
          pngOf(after, at),
        );
      }
      after.destroy();
    }
  }
  return trials;
}

const shrunk = ([x0, y0, x1, y1]: Area): Area => [x0 + 2, y0 + 2, x1 - 2, y1 - 2];
const unionClip = (pieces: readonly Drawn[], paper: Area): Area =>
  around(pieces.map(({ clip }) => met(clip ?? paper, paper)));

/** Where it goes and how large it gets: within the page, and by whole pixels of the comparison. */
function chosenChange(
  document: mupdf.PDFDocument,
  at: number,
  rows: readonly Row[],
  group: number,
  next: () => number,
  look: Look,
) {
  const page = document.findPage(at);
  const paper = paperOf(page);
  const area = met(around(piecesIn(page, rows, group).map((one) => one.area)), paper);
  const along = (low: number, high: number, from: number, to: number) => {
    const [least, most] = [from - low, to - high];
    const way = least + next() * (most - least);
    // Not where it is already, if there is another place.
    if (Math.abs(way) >= 15) return half(way);
    return half(most > -least ? Math.min(most, 20) : Math.max(least, -20));
  };
  // Empty paper if twelve tries find some: only there can the picture be held against how it was.
  const tries = Array.from({ length: 12 }, () => ({
    dx: along(area[0], area[2], paper[0], paper[2]),
    dy: along(area[1], area[3], paper[1], paper[3]),
  }));
  const isEmpty = ({ dx, dy }: { dx: number; dy: number }) => {
    const to: Area = [area[0] + dx, area[1] + dy, area[2] + dx, area[3] + dy];
    const isBeside = sizeOf(met(area, to)) === 0;
    return isBeside && isPlain(look, to);
  };
  const { dx, dy } = tries.find(isEmpty) ?? tries[0] ?? { dx: 0, dy: 0 };
  return {
    dx,
    dy,
    factor: next() < 0.5 || area[2] * 1.3 > paper[2] || area[3] * 1.3 > paper[3] ? 0.6 : 1.3,
  };
}

/**
 * A limit that stays where it is and cuts off some of what was seen before. It may have cut something off at
 * the old place already, so what counts is the part that was seen, not the whole picture.
 */
function heldBy(pieces: readonly Drawn[], from: Area, onPage: Six): Trial['held'] {
  for (const { clip, hasMaskAround } of pieces.map(unitOf)) {
    if (hasMaskAround) return 'mask';
    if (clip === undefined) continue;
    const now = areaIn(met(from, clip), onPage);
    const isCut =
      now[0] < clip[0] - 1 || now[1] < clip[1] - 1 || now[2] > clip[2] + 1 || now[3] > clip[3] + 1;
    if (isCut) return 'limit';
  }
  return undefined;
}

function needleOf(piece: Drawn | undefined) {
  if (piece === undefined) return undefined;
  const { object, content, start, end } = piece;
  if (object === undefined)
    return { bytes: content.bytes.slice(start, end), size: [0, 0] as const };
  const bytes = object.readRawStream().asUint8Array().slice();
  const size = [object.get('Width').asNumber(), object.get('Height').asNumber()] as const;
  return { bytes, size };
}

const WAYS: readonly Way[] = ['move', 'resize', 'replace', 'remove: drawing alone', 'remove: all'];

function show(trials: readonly Trial[]): void {
  const table: Record<string, Record<string, string | number>> = {};
  for (const way of WAYS) {
    const own = trials.filter((one) => one.way === way);
    const count = (is: (one: Trial) => boolean) => own.filter(is).length;
    const isRemoval = way.startsWith('remove');
    const alone = own.filter(({ otherPages }) => otherPages === 0);
    table[way] = {
      pictures: own.length,
      files: new Set(own.map(({ file }) => file)).size,
      'held by a limit': count(({ held }) => held === 'limit'),
      'held by a mask': count(({ held }) => held === 'mask'),
      'gone from the old place': count(({ isGoneThere }) => isGoneThere),
      'its instruction at the new place': isRemoval ? '-' : count(({ isThere }) => isThere),
      'seen at the new place': isRemoval ? '-' : count(({ seen }) => seen > 0),
      'pixels changed elsewhere': count(({ outside }) => outside > 0),
      'nothing to be seen of it': count(({ inside }) => inside === 0),
      'text of the page differs': count(({ isTextSame }) => !isTextSame),
      'other pages looked at': own.reduce((sum, one) => sum + one.lookedAt, 0),
      'other pages changed': own.reduce((sum, one) => sum + one.changedPages, 0),
      'moved onto empty paper': count(({ likeness }) => likeness !== undefined),
      '- at least 99% alike': count(({ likeness }) => (likeness ?? 0) >= 0.99),
      'plain paper after it': isRemoval ? count(({ isPlainAfter }) => isPlainAfter === true) : '-',
      'letters on it stay': isRemoval ? count(({ over }) => over > 0) : '-',
      'unseen letters stay': isRemoval ? count(({ unseen }) => unseen > 0) : '-',
      'looked for in the bytes': count(({ kept }) => kept !== undefined),
      'bytes still in the file': count(({ kept }) => kept?.bytes === true),
      '- of those on this page alone': `${String(alone.filter(({ kept }) => kept?.bytes === true).length)} of ${String(alone.filter(({ kept }) => kept !== undefined).length)}`,
      'its description is still there': count(({ label }) => label),
      'small picture of the page too': count(({ thumb }) => thumb),
    };
  }
  const turned: typeof table = {};
  for (const [way, cells] of Object.entries(table))
    for (const [name, value] of Object.entries(cells)) (turned[name] ??= {})[way] = value;
  console.table(turned);
  const ways = new Map<string, number>();
  for (const { way, kept } of trials)
    if (kept?.bytes === true && !way.startsWith('remove: drawing'))
      for (const holder of kept.holders)
        ways.set(`${way} ${holder}`, (ways.get(`${way} ${holder}`) ?? 0) + 1);
  console.log('What leads to what is still there:');
  for (const [holder, times] of [...ways].sort((a, b) => b[1] - a[1]).slice(0, 30))
    console.log(`  ${String(times).padStart(4)} ${holder}`);
}

if (process.send && process.argv[1] === import.meta.filename) {
  process.once('message', (job: Job) => {
    void tryFile(job).then((trials) => process.send?.(trials, () => process.exit(0)));
  });
} else if (process.argv[1] === import.meta.filename) {
  const { readFileSync } = await import('node:fs');
  mkdirSync(PAGES, { recursive: true });
  const part = process.argv[2]?.startsWith('--') === false ? process.argv[2] : '';
  const counts = new Map(
    (JSON.parse(readFileSync(path.join(own, 'count.json'), 'utf8')) as Counted[]).map((one) => [
      one.name,
      one,
    ]),
  );
  const queue = listed().flatMap((file) => {
    const counted = counts.get(file.name);
    return file.name.includes(part) && counted !== undefined ? [{ file, counted }] : [];
  });
  const trials: Trial[] = [];
  const failed: string[] = [];
  await Promise.all(
    Array.from({ length: PROCESSES }, async () => {
      for (let job = queue.shift(); job !== undefined; job = queue.shift()) {
        const own = job;
        await new Promise<void>((resolve) => {
          const child = fork(
            import.meta.filename,
            process.argv.slice(2).filter((one) => one.startsWith('--')),
            {
              stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
            },
          );
          let isDone = false;
          child.on('message', (more) => {
            trials.push(...(more as Trial[]));
            isDone = true;
          });
          child.on('exit', () => {
            if (!isDone) failed.push(own.file.name);
            resolve();
          });
          child.send(own);
        });
      }
    }),
  );
  trials.sort((a, b) => a.file.localeCompare(b.file) || a.page - b.page);
  if (part === '') writeFileSync(path.join(own, 'try.json'), JSON.stringify(trials));
  if (process.argv.includes('--list'))
    for (const trial of trials) console.log(JSON.stringify(trial));
  show(trials);
  // Part of the result: a file that is missing above would otherwise not be seen.
  console.log(`Files that could not be tried to the end: ${String(failed.length)}`, failed);
  if (failed.length > 0) process.exitCode = 1;
}
