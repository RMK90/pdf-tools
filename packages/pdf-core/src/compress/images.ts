import * as mupdf from 'mupdf';
import { ownImage } from '../own-image.ts';
import { DOWNSAMPLE_THRESHOLD, type ImageStep } from './presets.ts';

/** A picture that the presets may make smaller, with what is known about where pages show it. */
export interface ImageUse {
  /** The number of its object. Stays the same when the same file is opened again. */
  readonly object: number;
  readonly width: number;
  readonly height: number;
  /** Of the largest place a page shows it. Unknown when no page was seen to show it. */
  readonly dpi: number | undefined;
  /** It covers most of a page, alone or with others that stand in one stack with it: a scan. */
  readonly isScan: boolean;
  readonly rawLength: number;
  /** Its soft mask, when no other picture shares it. Brought down with it, without loss. */
  readonly softMask: number | undefined;
}

type Pointed = { readonly pointer: number };

/** How many bytes of pictures are held at a time while the pages are looked at. */
const AT_ONCE = 64_000_000;

/** What is known of a picture before the pages are looked at. */
type Found = Pick<ImageUse, 'object' | 'width' | 'height' | 'rawLength' | 'softMask'>;

/**
 * Finds the pictures that can be recompressed: 8 bits per sample, in grey, RGB or CMYK, with or
 * without an ICC profile. Left alone: 1-bit pictures and stencil masks, indexed and special colour
 * spaces, colour-key masks, soft masks themselves, and anything no page was seen to show.
 *
 * The engine says which picture a page shows only by the place of it in memory. So the pictures are
 * held while the pages are looked at, and in a large file the pages are looked at several times, for
 * some of the pictures each time: all of them at once would take three times the size of the file.
 */
export function surveyImages(pdf: mupdf.PDFDocument, atOnce = AT_ONCE): ImageUse[] {
  const found = recompressible(pdf);
  const dpi = new Map<number, number>();
  /** What each page shows, over all times. */
  const places = new Map<number, Place[]>();
  for (const some of inParts(found, atOnce)) lookAtPages(pdf, some, dpi, places);
  const scans = new Set<number>();
  for (const [index, shown] of places) {
    const page = pdf.loadPage(index);
    for (const number of coveringMost(shown, page.getBounds())) scans.add(number);
    page.destroy();
  }
  return found.map((one) => ({ ...one, dpi: dpi.get(one.object), isScan: scans.has(one.object) }));
}

function inParts(found: readonly Found[], atOnce: number): Found[][] {
  const parts: Found[][] = [];
  let bytes = Infinity;
  for (const one of found) {
    bytes += one.rawLength;
    if (bytes > atOnce) {
      parts.push([]);
      bytes = one.rawLength;
    }
    parts.at(-1)?.push(one);
  }
  return parts;
}

function recompressible(pdf: mupdf.PDFDocument): Found[] {
  const found = new Map<number, Found>();
  const maskUsers = new Map<number, number>();
  for (let number = 1; number < pdf.countObjects(); number++) {
    const object = pdf.newIndirect(number);
    if (!object.isStream() || object.get('Subtype').asName() !== 'Image') continue;
    const mask = object.get('SMask');
    const softMask = mask.isIndirect() ? mask.asIndirect() : undefined;
    if (softMask !== undefined) maskUsers.set(softMask, (maskUsers.get(softMask) ?? 0) + 1);
    if (!isRecompressible(object)) continue;
    try {
      const image = ownImage(pdf, object);
      const [width, height] = [image.getWidth(), image.getHeight()];
      image.destroy();
      const raw = object.readRawStream();
      const rawLength = raw.getLength();
      raw.destroy();
      found.set(number, { object: number, width, height, rawLength, softMask });
    } catch {
      // A picture the engine cannot read is left as it is.
    }
  }
  for (const mask of maskUsers.keys()) found.delete(mask);
  return [...found.values()].map(({ softMask, ...one }) => ({
    ...one,
    softMask: softMask !== undefined && maskUsers.get(softMask) === 1 ? softMask : undefined,
  }));
}

function lookAtPages(
  pdf: mupdf.PDFDocument,
  some: readonly Found[],
  dpi: Map<number, number>,
  places: Map<number, Place[]>,
): void {
  // The engine gives every use of a picture the one image it loaded, so it is known by its pointer.
  const held = new Map<number, { readonly image: mupdf.Image; readonly one: Found }>();
  let index = 0;
  const device = new mupdf.Device({
    fillImage(image, ctm) {
      const { pointer } = image as unknown as Pointed;
      // It was lent for this look, and would stay in memory otherwise.
      image.destroy();
      const one = held.get(pointer)?.one;
      if (one === undefined) return;
      // Points across and down, at 72 to the inch.
      const across = Math.hypot(ctm[0], ctm[1]);
      const down = Math.hypot(ctm[2], ctm[3]);
      if (across === 0 || down === 0) return;
      const here = Math.min((one.width * 72) / across, (one.height * 72) / down);
      dpi.set(one.object, Math.min(here, dpi.get(one.object) ?? Infinity));
      const place = { number: one.object, box: mupdf.Rect.transform([0, 0, 1, 1], ctm) };
      places.set(index, [...(places.get(index) ?? []), place]);
    },
  });
  try {
    for (const one of some) {
      const image = ownImage(pdf, pdf.newIndirect(one.object));
      held.set((image as unknown as Pointed).pointer, { image, one });
    }
    for (; index < pdf.countPages(); index++) {
      const page = pdf.loadPage(index);
      page.run(device, mupdf.Matrix.identity);
      page.destroy();
    }
  } finally {
    device.close();
    device.destroy();
    for (const { image } of held.values()) image.destroy();
  }
}

interface Place {
  readonly number: number;
  readonly box: mupdf.Rect;
}

/** Of a page. Less than that is a page with a picture on it. */
const MOST = 0.5;

/**
 * The pictures that cover most of a page. Many scanners write a page in strips, so pictures with the same
 * sides, one below or beside the other, count as one.
 */
function coveringMost(places: readonly Place[], page: mupdf.Rect): number[] {
  const area = ([x0, y0, x1, y1]: mupdf.Rect) => Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  const onPage = ([x0, y0, x1, y1]: mupdf.Rect): mupdf.Rect => [
    Math.max(x0, page[0]),
    Math.max(y0, page[1]),
    Math.min(x1, page[2]),
    Math.min(y1, page[3]),
  ];
  const stacks = new Map<string, Place[]>();
  for (const place of places) {
    const [x0, y0, x1, y1] = place.box.map(Math.round) as unknown as mupdf.Rect;
    for (const key of [`x ${String(x0)} ${String(x1)}`, `y ${String(y0)} ${String(y1)}`])
      stacks.set(key, [...(stacks.get(key) ?? []), place]);
  }
  return [...stacks.values()]
    .filter((stack) => {
      const covered = stack.reduce((sum, { box }) => sum + area(onPage(box)), 0);
      return covered > area(page) * MOST;
    })
    .flatMap((stack) => stack.map(({ number }) => number));
}

function isRecompressible(object: mupdf.PDFObject): boolean {
  if (object.get('ImageMask').isBoolean() && object.get('ImageMask').asBoolean()) return false;
  if (object.get('BitsPerComponent').asNumber() !== 8) return false;
  // A colour-key mask names exact colours, which lossy compression would no longer match.
  if (object.get('Mask').isArray() || !object.get('SMaskInData').isNull()) return false;
  const space = object.get('ColorSpace');
  if (space.isName()) return ['DeviceGray', 'DeviceRGB', 'DeviceCMYK'].includes(space.asName());
  return space.isArray() && space.get(0).asName() === 'ICCBased';
}

/** The size a picture is brought to: never larger, and only when it is well above the step. */
export function targetSize(use: ImageUse, step: ImageStep | null): [number, number] {
  if (step === null || use.dpi === undefined || use.dpi <= step.dpi * DOWNSAMPLE_THRESHOLD) {
    return [use.width, use.height];
  }
  const scale = step.dpi / use.dpi;
  return [Math.max(1, Math.round(use.width * scale)), Math.max(1, Math.round(use.height * scale))];
}
