import type * as mupdf from 'mupdf';
import type { Box, Letter, PageParts } from '@pdf-tools/reading';
import type { OnProgress } from '../engine.ts';
import { planRepair, writeTables } from '../repair-arabic/plan.ts';
import { writeTable } from '../repair-arabic/table.ts';
import type { WordLook, WordPages } from './report.ts';

/** What a page has that a Word file cannot take, from its letters and pictures alone. */
interface Seen {
  /** Without spaces. */
  readonly signs: number;
  /** Whose font does not say what they are, and those that only their font knows. */
  readonly unknown: number;
  readonly own: number;
  /** Share of the page that its pictures cover. */
  readonly pictured: number;
  readonly hasPicture: boolean;
  readonly hasFields: boolean;
}

/** Pictures cover at least this share of a scan. The scans among the public files have 0.69 or more. */
const SCANNED = 0.5;
/** Fewer signs on a picture of a page are a number, a stamp or the title on a cover (D-192). */
const FEW = 100;
/** So few say nothing by themselves. With more, the reader takes the picture for the paper of the text. */
const STAMP = 20;
/** Of the signs. A few that only their font knows are arrows and boxes to tick. */
const OWN = 0.02;

const isScan = ({ signs, pictured, hasPicture }: Seen) =>
  signs === 0 ? hasPicture : pictured >= SCANNED && signs < FEW;
const isReadable = (seen: Seen) => seen.signs > (isScan(seen) ? STAMP : 0);
/** As "packages/reading" notes it for the page. */
const isUnreadable = ({ signs, unknown, own }: Seen) => unknown > 0 || own > signs * OWN;

/** Pages as numbers, from what each of them has. */
export class PagesSeen {
  readonly scans: number[] = [];
  readonly forms: number[] = [];
  readonly unreadable: number[] = [];
  /** Pages that have text to edit. */
  readable = 0;

  add(page: number, seen: Seen): void {
    if (isScan(seen)) this.scans.push(page);
    if (seen.hasFields) this.forms.push(page);
    if (isUnreadable(seen)) this.unreadable.push(page);
    if (isReadable(seen)) this.readable++;
  }

  get found(): WordPages {
    const { scans, forms, unreadable } = this;
    return { scans, forms, unreadable };
  }
}

export function seenIn({ letters, pictures, width, height, hasFields }: PageParts): Seen {
  return {
    ...signsIn(letters),
    pictured: sharesOf(
      pictures.map(({ box }) => box),
      width * height,
    ),
    hasPicture: pictures.length > 0,
    hasFields,
  };
}

function signsIn(letters: Iterable<Pick<Letter, 'text'>>) {
  let [signs, unknown, own] = [0, 0, 0];
  for (const { text } of letters) {
    if (text.trim() === '') continue;
    signs++;
    if (text.includes('\uFFFD')) unknown++;
    else if (/[\uE000-\uF8FF]/.test(text)) own++;
  }
  return { signs, unknown, own };
}

/** Some scanners cut a page into strips, so all of them count. */
const sharesOf = (boxes: readonly Box[], page: number): number =>
  boxes.reduce((sum, [left, top, right, bottom]) => sum + (right - left) * (bottom - top), 0) /
  Math.max(page, 1);

/** The same as "seenIn", without drawing any picture or asking for a tag. */
function lookAt(page: mupdf.PDFPage): Seen {
  const [x0, y0, x1, y1] = page.getBounds();
  const letters: { text: string }[] = [];
  const boxes: Box[] = [];
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,preserve-images');
  try {
    text.walk({
      onChar(letter) {
        letters.push({ text: letter });
      },
      onImageBlock([left, top, right, bottom], _, image) {
        image.destroy();
        const box: Box = [
          Math.max(left, x0),
          Math.max(top, y0),
          Math.min(right, x1),
          Math.min(bottom, y1),
        ];
        if (box[2] - box[0] >= SMALLEST && box[3] - box[1] >= SMALLEST) boxes.push(box);
      },
    });
  } finally {
    text.destroy();
  }
  const widgets = page.getWidgets();
  for (const widget of widgets) widget.destroy();
  return {
    ...signsIn(letters),
    pictured: sharesOf(boxes, (x1 - x0) * (y1 - y0)),
    hasPicture: boxes.length > 0,
    hasFields: widgets.length > 0,
  };
}
/** In points. The reader leaves smaller pictures out. */
const SMALLEST = 12;

function lookAtPage(document: mupdf.PDFDocument, at: number): Seen {
  const page = document.loadPage(at);
  try {
    return lookAt(page);
  } finally {
    page.destroy();
  }
}

/**
 * What a Word file of this document would not have, on pages from one on, for about this many
 * milliseconds. Arabic that "stillUnreadable" can read is among the pages that nobody can.
 */
export function lookForWord(document: mupdf.PDFDocument, from: number, time: number): WordLook {
  const [count, end] = [document.countPages(), performance.now() + time];
  const seen = new PagesSeen();
  let at = from;
  while (at < count && (at === from || performance.now() < end)) {
    seen.add(at, lookAtPage(document, at));
    at++;
  }
  return { ...seen.found, readable: seen.readable, next: at };
}

/** Which of these pages nobody can read, not even after the repair that the tool begins with. */
export function stillUnreadable(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  pages: readonly number[],
  onProgress?: OnProgress,
): number[] {
  const document = open();
  try {
    const { fonts } = planRepair(mu, document, onProgress ?? (() => undefined));
    if (fonts.length === 0) return [...pages];
    writeTables(document, fonts, ({ after, size }) => writeTable(after, size));
    return pages.filter((page) => isUnreadable(lookAtPage(document, page)));
  } finally {
    document.destroy();
  }
}
