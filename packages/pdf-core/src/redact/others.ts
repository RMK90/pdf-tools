import type * as mupdf from 'mupdf';
import { withLooks, type Look } from '../compare/pictures.ts';
import { TELLING } from './hidden.ts';
import { bytesOf, entriesOf, itemsOf } from './walk.ts';

type PDFObject = mupdf.PDFObject;

/** What a page takes from the branches above it when it does not say it itself. */
const OF_BRANCHES = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
const OF_PAGE = ['Contents', 'Annots', 'Group', 'UserUnit'];
/**
 * What no page draws: ways to other pages, what a click does, and what repeats or names the letters.
 * The words of a page are compared on their own.
 */
const NOT_DRAWN = new Set([
  ...TELLING,
  ...['Parent', 'P', 'Popup', 'IRT', 'A', 'AA', 'Dest', 'ToUnicode', 'CharSet', 'CIDSet'],
]);
/** How the data of a stream is packed. The data itself is compared. */
const PACKING = ['Filter', 'DecodeParms'];
const OF_STREAM = new Set([...NOT_DRAWN, ...PACKING, 'Length']);

/**
 * Finds out whether a page of a file uses the same things in a copy of it: its content, its fonts,
 * pictures and forms, down to every number and byte. Many pages share these, so each pair of them is
 * compared once.
 */
export function usesIn(
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
): (page: number) => boolean {
  const same = new Set<string>();
  const different = new Set<string>();
  /** Things can hold themselves. Nothing is known to be the same before the whole page is. */
  let seen = new Set<string>();

  const isSame = (one: PDFObject, other: PDFObject): boolean => {
    const [own, now] = [one.asIndirect(), other.asIndirect()];
    if (own === 0 || now === 0) return isAlike(one, other);
    const pair = `${String(own)} ${String(now)}`;
    if (same.has(pair) || seen.has(pair)) return true;
    if (different.has(pair)) return false;
    seen.add(pair);
    if (isAlike(one, other)) return true;
    different.add(pair);
    return false;
  };
  const isAlike = (one: PDFObject, other: PDFObject): boolean => {
    if (one.isStream() || other.isStream())
      return (
        one.isStream() &&
        other.isStream() &&
        hasSameEntries(one, other, OF_STREAM) &&
        hasSameData(one, other)
      );
    if (one.isDictionary()) return other.isDictionary() && hasSameEntries(one, other, NOT_DRAWN);
    if (!one.isArray()) return valueOf(one) === valueOf(other);
    if (!other.isArray() || one.length !== other.length) return false;
    const others = itemsOf(other);
    return itemsOf(one).every((item, at) => {
      const now = others[at];
      return now !== undefined && isSame(item, now);
    });
  };
  const hasSameEntries = (one: PDFObject, other: PDFObject, without: ReadonlySet<string>) => {
    const keys = new Set([...entriesOf(one), ...entriesOf(other)].map(([key]) => key));
    return [...keys].every((key) => without.has(key) || isSame(one.get(key), other.get(key)));
  };
  /** Kept apart from the rest, since pictures are large and a page can differ after them. */
  const data = new Map<string, boolean>();
  const hasSameData = (one: PDFObject, other: PDFObject) => {
    const pair = `${String(one.asIndirect())} ${String(other.asIndirect())}`;
    const known = data.get(pair) ?? isSameData(one, other);
    data.set(pair, known);
    return known;
  };

  return (at) => {
    const [one, other] = [before.findPage(at), after.findPage(at)];
    seen = new Set();
    const isPageSame =
      OF_BRANCHES.every((key) => isSame(one.getInheritable(key), other.getInheritable(key))) &&
      OF_PAGE.every((key) => isSame(one.get(key), other.get(key)));
    if (isPageSame) for (const pair of seen) same.add(pair);
    return isPageSame;
  };
}

/** Also of a value that stands as an object of its own, which is written as its number. */
function valueOf(object: PDFObject): string {
  if (object.isNumber()) return String(object.asNumber());
  if (object.isName()) return `/${object.asName()}`;
  if (object.isString()) return `(${object.asByteString().join()})`;
  if (object.isBoolean()) return String(object.asBoolean());
  return object.isNull() ? 'null' : 'a list';
}

function isSameData(one: PDFObject, other: PDFObject): boolean {
  const isPackedAlike = PACKING.every((key) => String(one.get(key)) === String(other.get(key)));
  const read = isPackedAlike ? rawBytesOf : bytesOf;
  try {
    return isEqual(read(one), read(other));
  } catch {
    // What cannot be read has to be looked at.
    return false;
  }
}

function rawBytesOf(stream: PDFObject): Uint8Array {
  const buffer = stream.readRawStream();
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

function isEqual(one: Uint8Array, other: Uint8Array): boolean {
  if (one.length !== other.length) return false;
  for (let at = 0; at < one.length; at++) if (one[at] !== other[at]) return false;
  return true;
}

/**
 * What a pixel may differ, of 255, by rounding. A full stop of small print that is gone changes a pixel
 * by more than this.
 */
const ROUNDING = 8;

/** Draws a page of both. */
function looksSame(
  mu: typeof mupdf,
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  at: number,
): boolean {
  const pages = [before.loadPage(at), after.loadPage(at)] as const;
  try {
    return withLooks(mu, pages, isSameLook);
  } finally {
    for (const page of pages) page.destroy();
  }
}

function isSameLook(before: Look, after: Look): boolean {
  const { width, height, stride, pixels } = before;
  if (width !== after.width || height !== after.height) return false;
  for (let y = 0; y < height; y++)
    for (let at = 0; at < width * 3; at++)
      if (
        Math.abs((pixels[y * stride + at] ?? 0) - (after.pixels[y * after.stride + at] ?? 0)) >
        ROUNDING
      )
        return false;
  return true;
}

/**
 * Whether these pages look as they did. Only those that use something that was changed are drawn, such
 * as a font that lost letters. They are drawn without colour profiles: the one of the whole file goes
 * with everything else that can hold words, and greys then differ by a shade.
 */
export function lookAsBefore(
  mu: typeof mupdf,
  before: mupdf.PDFDocument,
  after: mupdf.PDFDocument,
  pages: readonly number[],
  onPage: () => void = () => undefined,
): boolean {
  const usesTheSame = usesIn(before, after);
  mu.disableICC();
  try {
    return pages.every((page) => {
      onPage();
      return usesTheSame(page) || looksSame(mu, before, after, page);
    });
  } finally {
    mu.enableICC();
  }
}
