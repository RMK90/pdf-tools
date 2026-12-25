import * as mupdf from 'mupdf';
import { bytesSource, EngineError, type ByteSource, type RepairFindings } from './engine.ts';

/**
 * Brings back what is left of a damaged file (docs/tools/repair.md). The engine repairs most files
 * while it opens them. For the rest, what usually stops it is taken away first.
 */

export interface Opened {
  readonly pdf: mupdf.PDFDocument;
  readonly neededPassword: boolean;
}
/** Opens a file even if it has no pages. Fails as "encrypted-needs-password" without the right one. */
export type Open = (source: ByteSource) => Opened;

export interface Damaged {
  /** Undefined if nothing could be opened, or if no page was found. */
  readonly opened: (Opened & { readonly source: ByteSource }) | undefined;
  /** It was not as it should be, whatever the engine says: it opened only after a change. */
  readonly wasRescued: boolean;
  /** The pages were searched for, so nobody knows whether these are all, and in which order. */
  readonly isOrderUnsure: boolean;
  /** Whether the end of the file is there. Without it, the download probably stopped. */
  readonly hasEnd: boolean;
}

/** How far the start and the end of a file are searched for whole objects. */
const SEARCHED_BYTES = 4_000_000;
const latin1 = new TextDecoder('latin1');
const FIRST_OBJECT = /(?:^|[\s\0])(\d+ \d+ obj\b)/;

/** Whether this was ever a PDF: the header may be lost, but then objects follow. */
export function wasPdf(source: ByteSource): boolean {
  const start = latin1.decode(source.read(0, Math.min(source.size, SEARCHED_BYTES)));
  return start.slice(0, 1024).includes('%PDF-') || FIRST_OBJECT.test(start);
}

export function openDamaged(source: ByteSource, open: Open): Damaged {
  const tail = latin1.decode(source.read(Math.max(0, source.size - 1024), 1024));
  const hasEnd = tail.includes('%%EOF');
  // The engine reads past what stands before the header. Other programs may not.
  let wasRescued = latin1.decode(source.read(0, 5)) !== '%PDF-';
  for (const candidate of candidates(source)) {
    const opened = attempt(() => open(candidate));
    if (opened !== undefined) {
      if (attempt(() => opened.pdf.countPages() > 0) === true) {
        const found = { ...opened, source: candidate };
        return { opened: found, wasRescued, isOrderUnsure: false, hasEnd };
      }
      const rebuilt = rebuild(opened.pdf, open);
      if (rebuilt !== undefined) return { ...rebuilt, wasRescued: true, hasEnd };
    }
    wasRescued = true;
  }
  return { opened: undefined, wasRescued: true, isOrderUnsure: false, hasEnd };
}

/** A missing password is an answer, not a failure. Anything else means that this way leads nowhere. */
function attempt<Result>(work: () => Result): Result | undefined {
  try {
    return work();
  } catch (error) {
    if (error instanceof EngineError && error.code === 'encrypted-needs-password') throw error;
    return undefined;
  }
}

/** The file as it is, and then without the part that the engine stumbles over. */
function* candidates(source: ByteSource): Generator<ByteSource> {
  yield source;
  // Only now in memory as a whole: most files never come here.
  const file = readAll(source);
  // Cut inside an object: back to the last one that is whole.
  const from = Math.max(0, file.length - SEARCHED_BYTES);
  const end = latin1.decode(file.subarray(from)).lastIndexOf('endobj');
  if (end >= 0) yield bytesSource(file.subarray(0, from + end + 'endobj'.length));
  // The beginning is lost: from the first object that is whole, behind a new header.
  const start = FIRST_OBJECT.exec(latin1.decode(file.subarray(0, SEARCHED_BYTES)));
  if (start?.[1] === undefined) return;
  const header = new TextEncoder().encode('%PDF-1.7\n');
  const rest = file.subarray(start.index + start[0].length - start[1].length);
  const joined = new Uint8Array(header.length + rest.length);
  joined.set(header);
  joined.set(rest, header.length);
  yield bytesSource(joined);
}

function readAll(source: ByteSource): Uint8Array {
  const file = new Uint8Array(source.size);
  for (let at = 0; at < file.length;) {
    const part = source.read(at, file.length - at);
    if (part.length === 0) break;
    file.set(part, at);
    at += part.length;
  }
  return file;
}

/** Gives a document without pages those that are in the file. Ends the document it is given. */
function rebuild(
  pdf: mupdf.PDFDocument,
  open: Open,
): Pick<Damaged, 'opened' | 'isOrderUnsure'> | undefined {
  try {
    const { lists, pages } = findPages(pdf);
    // First the list, if only what leads to it is lost: it knows the order and the number.
    for (const [list, isOrderUnsure] of [
      ...(lists.length === 1 ? ([[lists[0], false]] as const) : []),
      ...(pages.length > 0 ? ([[() => newList(pdf, pages), true]] as const) : []),
    ] as const) {
      const root = typeof list === 'function' ? list() : list;
      if (root === undefined) continue;
      const catalogue = pdf.addObject({ Type: 'Catalog' });
      catalogue.put('Pages', root);
      pdf.getTrailer().put('Root', catalogue);
      // Read again, since the engine remembers how many pages there were.
      const source = bytesSource(savedBytes(pdf, 'garbage'));
      const opened = attempt(() => open(source));
      const count = opened && (attempt(() => opened.pdf.countPages()) ?? 0);
      if (opened !== undefined && count !== undefined && count >= Math.max(pages.length, 1)) {
        return { opened: { ...opened, source }, isOrderUnsure };
      }
      opened?.pdf.destroy();
    }
    return undefined;
  } catch (error) {
    if (error instanceof EngineError) throw error;
    return undefined;
  } finally {
    pdf.destroy();
  }
}

/** The pages in the file, and the lists of pages that belong to no other list. */
function findPages(pdf: mupdf.PDFDocument) {
  const lists: mupdf.PDFObject[] = [];
  const pages: mupdf.PDFObject[] = [];
  for (let at = 1; at < pdf.countObjects(); at++) {
    const type = attempt(() => {
      const object = pdf.newIndirect(at);
      if (!object.isDictionary()) return undefined;
      const name = object.get('Type').toString();
      if (name === '/Page') pages.push(object);
      if (name === '/Pages' && !object.get('Parent').isDictionary()) lists.push(object);
      return name;
    });
    if (type === undefined) continue;
  }
  return { lists, pages };
}

function newList(pdf: mupdf.PDFDocument, pages: readonly mupdf.PDFObject[]): mupdf.PDFObject {
  const list = pdf.addObject({ Type: 'Pages', Count: pages.length });
  const kids = pdf.newArray();
  for (const page of pages) {
    page.put('Parent', list);
    kids.push(page);
  }
  list.put('Kids', kids);
  return list;
}

/** Lists nested deeper than this are taken for a loop. */
const MAX_DEPTH = 50;

/**
 * Puts a blank page where the list of pages names one that is lost. Otherwise the saved file would
 * lead nowhere there. The page has content without anything in it, so that "examine" finds it.
 */
export function fillLostPages(pdf: mupdf.PDFDocument): void {
  const visit = (list: mupdf.PDFObject, depth: number): void => {
    const kids = list.get('Kids');
    if (!kids.isArray() || depth > MAX_DEPTH) return;
    for (let at = 0; at < kids.length; at++) {
      const kid = kids.get(at);
      if (kid.isDictionary()) {
        if (kid.get('Kids').isArray()) visit(kid, depth + 1);
        continue;
      }
      const page = pdf.addObject({ Type: 'Page' });
      page.put('Parent', list);
      page.put('Contents', pdf.addStream(' ', {}));
      if (list.getInheritable('MediaBox').isNull()) page.put('MediaBox', sizeOfFirst(pdf));
      kids.put(at, page);
    }
  };
  visit(pdf.getTrailer().get('Root', 'Pages'), 0);
}

function sizeOfFirst(pdf: mupdf.PDFDocument): number[] {
  const first = pdf.findPage(0);
  const box = first.isDictionary() ? first.getInheritable('MediaBox') : first;
  const sides = box.isArray() ? Array.from({ length: 4 }, (_, at) => box.get(at)) : [];
  return sides.length > 0 && sides.every((side) => side.isNumber())
    ? sides.map((side) => side.asNumber())
    : [0, 0, 595, 842];
}

export function savedBytes(pdf: mupdf.PDFDocument, options: string): Uint8Array {
  const buffer = pdf.saveToBuffer(options);
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

/**
 * Looks at every page: which came back empty, and which have a picture that cannot be read. The
 * engine notices some damage only on the way, so ask it about repairs afterwards.
 */
export function examine(
  pdf: mupdf.PDFDocument,
  onProgress?: (share: number) => void,
): RepairFindings {
  const pages = pdf.countPages();
  const empty: number[] = [];
  const damagedPictures: number[] = [];
  const known = new Map<number, boolean>();
  for (let page = 0; page < pages; page++) {
    const object = pdf.findPage(page);
    if (hasLostContent(pdf, object, page)) empty.push(page);
    if (hasDamagedPicture(pdf, object, known)) damagedPictures.push(page);
    onProgress?.((page + 1) / pages);
  }
  return { pages, empty, damagedPictures };
}

/** Without an entry for its content a page was always empty. With one, there was something. */
function hasLostContent(pdf: mupdf.PDFDocument, object: mupdf.PDFObject, at: number): boolean {
  if (!has(object, 'Contents')) return false;
  let page: mupdf.PDFPage;
  try {
    page = pdf.loadPage(at);
  } catch {
    return true;
  }
  try {
    const text = page.toStructuredText('');
    const hasText = text.asText().trim() !== '';
    text.destroy();
    return !hasText && !hasInk(page);
  } catch {
    return true;
  } finally {
    page.destroy();
  }
}

const LOOK_SIZE = 200;

function hasInk(page: mupdf.PDFPage): boolean {
  const [x0, y0, x1, y1] = page.getBounds();
  const scale = LOOK_SIZE / Math.max(x1 - x0, y1 - y0, 1);
  const pixmap = page.toPixmap(
    mupdf.Matrix.scale(scale, scale),
    mupdf.ColorSpace.DeviceGray,
    false,
  );
  try {
    return pixmap.getPixels().some((value) => value < 250);
  } finally {
    pixmap.destroy();
  }
}

/** Whether a dictionary has a key, even if what it refers to is lost. */
function has(object: mupdf.PDFObject, wanted: string): boolean {
  let isThere = false;
  object.forEach((_, key) => {
    if (key === wanted) isThere = true;
  });
  return isThere;
}

function hasDamagedPicture(
  pdf: mupdf.PDFDocument,
  page: mupdf.PDFObject,
  known: Map<number, boolean>,
): boolean {
  let isDamaged = false;
  // Asking a value that is not there for an entry fails in the engine.
  const resources = page.isDictionary() ? page.getInheritable('Resources') : page;
  if (!resources.isDictionary()) return false;
  resources.get('XObject').forEach((object) => {
    const number = object.isIndirect() ? object.asIndirect() : 0;
    if (number === 0) return;
    let answer = known.get(number);
    if (answer === undefined) {
      answer = isDamagedPicture(pdf, object);
      known.set(number, answer);
    }
    isDamaged ||= answer;
  });
  return isDamaged;
}

/** How many values a pixel has in the colour spaces whose name says so. */
const CHANNELS: Readonly<Record<string, number>> = {
  '/DeviceGray': 1,
  '/DeviceRGB': 3,
  '/DeviceCMYK': 4,
};

function lastFilter(object: mupdf.PDFObject): string {
  const filter = object.get('Filter');
  return (filter.isArray() ? filter.get(filter.length - 1) : filter).toString();
}

/** The engine fills up what is missing without a word, so the bytes are counted. */
function isDamagedPicture(pdf: mupdf.PDFDocument, object: mupdf.PDFObject): boolean {
  // An object that is lost resolves to nothing: the entry leads nowhere.
  if (object.isNull()) return true;
  if (!object.isStream() || object.get('Subtype').toString() !== '/Image') return false;
  try {
    const number = (key: string) => {
      const value = object.get(key);
      return value.isNumber() ? value.asNumber() : 0;
    };
    const [width, height] = [number('Width'), number('Height')];
    if (width <= 0 || height <= 0) return true;
    // Handed out as it is, so its length says nothing. Every loaded image leaves memory behind in
    // the engine, about as much as its data: no reason to load those that can be counted.
    if (lastFilter(object) === '/JPXDecode') {
      const image = pdf.loadImage(object);
      try {
        image.toPixmap().destroy();
        return false;
      } finally {
        image.destroy();
      }
    }
    const isMask = object.get('ImageMask').toString() === 'true';
    const channels = isMask ? 1 : (CHANNELS[object.get('ColorSpace').toString()] ?? 1);
    const bits = isMask ? 1 : number('BitsPerComponent');
    const expected = Math.ceil((width * channels * bits) / 8) * height;
    const buffer = object.readStream();
    try {
      return buffer.getLength() < expected;
    } finally {
      buffer.destroy();
    }
  } catch {
    return true;
  }
}
