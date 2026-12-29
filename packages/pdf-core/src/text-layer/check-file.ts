import type * as mupdf from 'mupdf';
import { withLooks } from '../compare/pictures.ts';

type PDFObject = mupdf.PDFObject;

/** Whether a page looks as it did, to the pixel. */
export function looksTheSame(
  mu: typeof mupdf,
  before: mupdf.PDFPage,
  after: mupdf.PDFPage,
): boolean {
  if (before.getBounds().join() !== after.getBounds().join()) return false;
  return withLooks(
    mu,
    [before, after],
    (one, other) =>
      one.pixels.length === other.pixels.length &&
      one.pixels.every((value, place) => value === other.pixels[place]),
  );
}

/**
 * Whether the finished file holds what the file held, object by object, and nothing more than a layer on
 * the pages that got one: a piece of content before their own, and a font. All other pages are in it as they
 * were. Both documents are changed on the way.
 */
export function onlyLayersDiffer(
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  pages: readonly number[],
): boolean {
  const roots = [before, after].map((document) => {
    const trailer = document.getTrailer();
    return ['Root', 'Info'].map((key) => trailer.get(key).asIndirect()).join();
  });
  if (roots[0] !== roots[1]) return false;

  /** What saving writes anew. */
  const free = new Set(
    [before, after].map((document) => document.getTrailer().get('Encrypt').asIndirect()),
  );
  const layers = new Set<number>();
  for (const at of pages) {
    const [old, own] = [before.findPage(at), after.findPage(at)];
    if (old.asIndirect() !== own.asIndirect() || !hasLayerFirst(old, own, layers)) return false;
    for (const page of [old, own]) for (const key of ['Contents', 'Resources']) page.delete(key);
  }

  const count = Math.max(before.countObjects(), after.countObjects());
  /** Objects that the new file does not have. Nothing in it may lead to one. */
  const gone = new Set<number>();
  const used = new Set<number>();
  for (let at = 1; at < count; at++) {
    const [one, other] = [objectAt(before, at), objectAt(after, at)];
    if (other === undefined) {
      gone.add(at);
      continue;
    }
    if (free.has(at) || (one === undefined && layers.has(at))) continue;
    if (one === undefined || !hasSameData(one, other)) return false;
    // Reading the data needs the length, which "textOf" takes out.
    const text = textOf(other);
    for (const [, number] of text.matchAll(/(\d+) \d+ R\b/g)) used.add(Number(number));
    if (textOf(one) !== text) return false;
  }
  return ![...used].some((number) => gone.has(number));
}

/** Compares content and resources of a page that got a layer, and notes the objects that are new. */
function hasLayerFirst(old: PDFObject, own: PDFObject, layers: Set<number>): boolean {
  const [layer, ...pieces] = piecesOf(own);
  if (layer === undefined || pieces.join() !== piecesOf(old).join()) return false;
  layers.add(layer);
  const [had, has] = [old, own].map((page) => entriesOf(page.getInheritable('Resources')));
  if (had === undefined || has === undefined) return false;
  const [hadFonts, fonts] = [had, has].map((list) => entriesOf(list.get('Font')));
  had.delete('Font');
  has.delete('Font');
  if (textsOf(had) !== textsOf(has)) return false;
  const news = [...(fonts ?? [])].filter(([name]) => hadFonts?.has(name) !== true);
  const [[name, font] = []] = news;
  if (news.length !== 1 || name === undefined || font === undefined) return false;
  addAll(font, layers);
  fonts?.delete(name);
  return textsOf(hadFonts ?? new Map()) === textsOf(fonts ?? new Map());
}

function piecesOf(page: PDFObject): number[] {
  const contents = page.get('Contents');
  if (contents.isStream()) return [contents.asIndirect()];
  const pieces: number[] = [];
  if (contents.isArray())
    contents.forEach((piece) => {
      pieces.push(piece.asIndirect());
    });
  return pieces;
}

function entriesOf(list: PDFObject | undefined): Map<string, PDFObject> {
  const entries = new Map<string, PDFObject>();
  if (list?.isDictionary() === true)
    list.forEach((value, key) => {
      entries.set(String(key), value);
    });
  return entries;
}

const textsOf = (entries: ReadonlyMap<string, PDFObject>) =>
  [...entries]
    .map(([key, value]) => `${key} ${value.toString(true, true)}`)
    .sort()
    .join('\n');

/** An object and everything that it leads to. */
function addAll(object: PDFObject, numbers: Set<number>): void {
  const number = object.asIndirect();
  if (number > 0) {
    if (numbers.has(number)) return;
    numbers.add(number);
  }
  if (object.isArray() || object.isDictionary())
    object.forEach((value) => {
      addAll(value, numbers);
    });
}

function objectAt(document: mupdf.PDFDocument, at: number): PDFObject | undefined {
  if (at >= document.countObjects()) return undefined;
  const object = document.newIndirect(at);
  // Lists of objects hold a file together, and every program packs them its own way.
  const isFrame = object.isStream() && ['/ObjStm', '/XRef'].includes(object.get('Type').toString());
  return isFrame || object.resolve().isNull() ? undefined : object;
}

/** The object itself, not its number. What is locked has another length. */
function textOf(object: PDFObject): string {
  if (object.isStream()) object.delete('Length');
  return object.resolve().toString(true, true);
}

function hasSameData(one: PDFObject, other: PDFObject): boolean {
  if (one.isStream() !== other.isStream()) return false;
  if (!one.isStream()) return true;
  if (isEqual(bytesOf(one, 'readRawStream'), bytesOf(other, 'readRawStream'))) return true;
  // Saving packs what was not packed. Then it is the same once unpacked, and only then.
  if (!one.get('Filter').isNull()) return false;
  if (!isEqual(bytesOf(one, 'readStream'), bytesOf(other, 'readStream'))) return false;
  for (const key of ['Filter', 'DecodeParms']) other.delete(key);
  return true;
}

const isEqual = (one: Uint8Array, other: Uint8Array) =>
  one.length === other.length && one.every((byte, at) => byte === other[at]);

function bytesOf(stream: PDFObject, read: 'readStream' | 'readRawStream'): Uint8Array {
  const buffer = stream[read]();
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}
