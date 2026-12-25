import * as mupdf from 'mupdf';
import { writeProperties } from '../../../packages/pdf-core/src/properties.ts';

export interface Area {
  readonly page: number;
  readonly rect: mupdf.Rect;
}

interface Letter {
  readonly text: string;
  readonly box: mupdf.Rect;
}

const { REDACT_IMAGE_PIXELS, REDACT_LINE_ART_REMOVE_IF_TOUCHED, REDACT_TEXT_REMOVE } =
  mupdf.PDFPage;

const touches = (a: mupdf.Rect, b: mupdf.Rect, by = 0) =>
  Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > by &&
  Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > by;

export function lettersOf(page: mupdf.PDFPage): Letter[] {
  const letters: Letter[] = [];
  const text = page.toStructuredText('preserve-whitespace');
  text.walk({
    onChar(letter, _origin, _font, _size, quad) {
      const xs = [quad[0], quad[2], quad[4], quad[6]];
      const ys = [quad[1], quad[3], quad[5], quad[7]];
      letters.push({
        text: letter,
        box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      });
    },
  });
  text.destroy();
  return letters;
}

/** Removes what is under the areas, and what the rest of the file still says about it. */
export function redact(document: mupdf.PDFDocument, areas: readonly Area[]): { removed: string } {
  let removed = '';
  for (const [index, own] of Map.groupBy(areas, ({ page }) => page)) {
    const page = document.loadPage(index);
    for (const { rect } of own) {
      // The engine keeps a letter that is less than about half inside. Its whole box is marked instead.
      const cut = lettersOf(page).filter(({ box }) => touches(box, rect, 0.01));
      removed += `${cut.map(({ text }) => text).join('')}\n`;
      const mark = page.createAnnotation('Redact');
      mark.setQuadPoints(
        [rect, ...cut.map(({ box }) => box)].map(([x0, y0, x1, y1]) => [
          x0,
          y0,
          x1,
          y0,
          x0,
          y1,
          x1,
          y1,
        ]),
      );
      for (const item of [...page.getWidgets(), ...page.getAnnotations()]) {
        if (item.getType() !== 'Redact' && touches(item.getBounds(), rect)) {
          if (item.getType() === 'Widget') forgetField(item.getObject());
          page.deleteAnnotation(item);
        }
      }
    }
    page.applyRedactions(
      true,
      REDACT_IMAGE_PIXELS,
      REDACT_LINE_ART_REMOVE_IF_TOUCHED,
      REDACT_TEXT_REMOVE,
    );
    const dictionary = document.findPage(index);
    dictionary.delete('Thumb');
    dictionary.delete('B');
    silence(dictionary, new Set());
    page.destroy();
  }
  clean(document);
  return { removed };
}

/** Labels that repeat the text of a page for readers and for copying. */
function silence(owner: mupdf.PDFObject, seen: Set<number>): void {
  const contents = owner.isStream() ? owner : owner.get('Contents');
  const streams: mupdf.PDFObject[] = [];
  if (contents.isArray()) contents.forEach((part) => streams.push(part));
  else if (contents.isStream()) streams.push(contents);
  for (const stream of streams) {
    const before = fromBytes(stream.readStream().asUint8Array());
    const after = withoutLabels(before);
    if (after !== before)
      stream.writeStream(Uint8Array.from(after, (letter) => letter.charCodeAt(0)));
  }
  const resources = owner.getInheritable('Resources');
  const properties = resources.get('Properties');
  if (properties.isDictionary())
    properties.forEach((value) => {
      for (const key of LABELS) value.delete(key);
    });
  const forms = resources.get('XObject');
  if (!forms.isDictionary()) return;
  forms.forEach((form) => {
    const id = form.asIndirect();
    if (seen.has(id) || form.get('Subtype').toString() !== '/Form') return;
    seen.add(id);
    silence(form, seen);
  });
}

/** One letter for each byte. "latin1" of TextDecoder is another table. */
function fromBytes(bytes: Uint8Array): string {
  let text = '';
  for (let at = 0; at < bytes.length; at += 8192)
    text += String.fromCharCode(...bytes.subarray(at, at + 8192));
  return text;
}

const LABELS = ['ActualText', 'Alt', 'E'] as const;

/** Drops "/ActualText (…)" and its like from the operators of a page. Strings are never searched. */
export function withoutLabels(content: string): string {
  const token =
    /\((?:[^()\\]|\\[^]|\((?:[^()\\]|\\[^]|\((?:[^()\\]|\\[^])*\))*\))*\)|<<|>>|<[0-9A-Fa-f\s]*>|%[^\r\n]*|\bID\s[^]*?\sEI\b|\/[^\s/<>()[\]{}%]*|[^\s/<>()[\]{}%]+|[^]/g;
  let out = '';
  let isLabel = false;
  for (const [part] of content.matchAll(token)) {
    if (isLabel && /^\s$/.test(part)) continue;
    if (isLabel && (part.startsWith('(') || (part.startsWith('<') && part !== '<<'))) {
      isLabel = false;
      continue;
    }
    isLabel = LABELS.some((label) => part === `/${label}`);
    if (!isLabel) out += part;
  }
  return out;
}

/** A field without its widget would keep its value, and so would its parents. */
function forgetField(widget: mupdf.PDFObject): void {
  for (let field = widget; field.isDictionary(); field = field.get('Parent'))
    for (const key of ['V', 'DV', 'RV', 'TU', 'Opt', 'MK', 'AA', 'A']) field.delete(key);
}

/** Everything that can repeat the text of a page without being part of it. */
function clean(document: mupdf.PDFDocument): void {
  writeProperties(document, 'remove');
  const root = document.getTrailer().get('Root');
  for (const key of [
    'Outlines',
    'StructTreeRoot',
    'MarkInfo',
    'OpenAction',
    'AA',
    'Names',
    'Dests',
    'AF',
    'Threads',
    'PageLabels',
    'Collection',
    'SpiderInfo',
  ])
    root.delete(key);
  if (root.get('AcroForm').isDictionary()) root.get('AcroForm').delete('XFA');
}

export const SAVE = 'garbage=deduplicate,compress,clean=no,sanitize=no';
