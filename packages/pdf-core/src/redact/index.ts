import type * as mupdf from 'mupdf';
import { blobOf } from '../blob.ts';
import type { Elsewhere, Mark, OnProgress, RedactColour, Redacted, ShareBox } from '../engine.ts';
import { jpegWritten, qualityFor } from '../pictures/jpeg-steps.ts';
import { drawingStates } from '../stamp/balance.ts';
import { wordsOf, type Word } from '../text/words.ts';
import { hasDrawingIn, hasLetterIn, isClean, type CutPage } from './check.ts';
import { isUnder, lettersOf, lettersUnder, type Letter } from './letters.ts';
import { withoutIdlePatterns } from './content.ts';
import { fontsOf, forgetLetters } from './fonts.ts';
import {
  clearDocument,
  forgetFields,
  forgetSignatures,
  forgetUnused,
  ownResources,
  pagesOf,
} from './hidden.ts';
import { lookAsBefore } from './others.ts';
import { keepingParts } from './parts.ts';
import { markedRuns, rarestFirst, saysAny, searchFor, type Spot } from './search.ts';
import { areaIn, cutShapes, meet, type Area, type Six } from './shapes.ts';
import { spotsOf } from './spots.ts';
import { bytesOf, contentOf, itemsOf, walkPage } from './walk.ts';

/**
 * Takes out what is under the marks, and what the rest of the file still says about it. See
 * docs/tools/redact.md. The engine cuts text, pictures and drawings. Everything around that is here,
 * and nothing is handed over before the saved file was opened again and searched.
 */
export interface RedactInput {
  /** Opens a copy of its own each time. */
  readonly open: () => mupdf.PDFDocument;
  readonly reopen: (bytes: Uint8Array) => mupdf.PDFDocument;
  /** How to save, with the password of the file. */
  readonly saveOptions: string;
}

/** More places than these are only counted. */
const MOST_PLACES = 1000;
const PDF_TYPE = 'application/pdf';
/** Shares of the work: reading the file, cutting, reading the result, looking at the other pages. */
const [READ, CUT, READ_AGAIN, LOOK] = [0.3, 0.4, 0.2, 0.1];

export function redactPdf(
  mu: typeof mupdf,
  { open, reopen, saveOptions }: RedactInput,
  marks: readonly Mark[],
  colour: RedactColour,
  onProgress: OnProgress = () => undefined,
): Redacted {
  const document = open();
  try {
    const count = document.countPages();
    const reading = (from: number, share: number) => {
      let read = 0;
      return () => {
        onProgress(from + (++read / count) * share);
      };
    };
    const byPage = new Map<number, ShareBox[]>();
    for (const { page, box } of marks)
      if (page >= 0 && page < count) byPage.set(page, [...(byPage.get(page) ?? []), box]);
    if (byPage.size === 0) throw new Error('Nothing is marked');

    const hasLayers = showAllLayers(document);
    const before = wordsOf(document, reading(0, READ));
    const runs: string[][] = [];

    const pages = pagesOf(document);
    ownResources(pages);
    const touched = new Set<number>();
    const fonts = new Set([...byPage.keys()].flatMap((page) => [...fontsOf(pageAt(pages, page))]));
    const changed = new Set<number>();
    const cuts: CutPage[] = [];
    for (const [page, boxes] of byPage) {
      const { cut, middles, lost, under, isLeft } = cutPage(
        mu,
        document,
        pages,
        page,
        boxes,
        colour,
      );
      if (isLeft) return { outcome: 'refused', reason: 'left' };
      cuts.push(cut);
      runs.push(...markedRuns(before[page] ?? [], middles));
      for (const one of lost) changed.add(one);
      for (const one of under) touched.add(one);
      onProgress(READ + (cuts.length / byPage.size) * CUT);
    }
    const pictures = stillShown(pages, touched);
    forgetUnused(document, pages);
    const cleared = clearDocument(document, pages);
    for (const page of cleared.pages) changed.add(page);
    forgetLetters(document, pages, fonts);
    document.subsetFonts();
    if (hasLayers) restoreLayers(document);

    const bytes = saved(document, `garbage,compress,${saveOptions}`);
    const result = reopen(bytes);
    try {
      showAllLayers(result);
      const after = wordsOf(result, reading(READ + CUT, READ_AGAIN));
      const isSame = (page: number) => textOf(before[page]) === textOf(after[page]);
      // Those that lost a field look different, and should.
      const others = Array.from({ length: count }, (_, page) => page).filter(
        (page) => !byPage.has(page) && !changed.has(page),
      );
      if (!others.every(isSame)) return { outcome: 'refused', reason: 'changed' };
      if (!isClean(mu, result, cuts, colour)) return { outcome: 'refused', reason: 'left' };
      const looked = reading(READ + CUT + READ_AGAIN, LOOK);
      if (!isSeenAsBefore(mu, open, result, others, looked))
        return { outcome: 'refused', reason: 'changed' };
      const found = [...placesIn(after, runs), ...placesInNotes(result, runs)];
      return {
        outcome: 'done',
        file: blobOf(bytes, PDF_TYPE),
        pages: [...byPage.keys()].sort((a, b) => a - b),
        elsewhere: rarestFirst(found).slice(0, MOST_PLACES),
        total: found.length,
        pictures,
        wasSigned: cleared.wasSigned,
      };
    } finally {
      result.destroy();
    }
  } finally {
    document.destroy();
  }
}

/**
 * Compares with the file as it came, since the one in work is changed by now. Signatures go from every
 * file, and the engine draws an empty field in their place, so they go here first.
 */
function isSeenAsBefore(
  mu: typeof mupdf,
  open: RedactInput['open'],
  result: mupdf.PDFDocument,
  pages: readonly number[],
  onPage: () => void,
): boolean {
  if (pages.length === 0) return true;
  const original = open();
  try {
    showAllLayers(original);
    forgetSignatures(original.getTrailer().get('Root', 'AcroForm'));
    return lookAsBefore(mu, original, result, pages, onPage);
  } finally {
    original.destroy();
  }
}

const textOf = (words: readonly Word[] | undefined) =>
  (words ?? []).map(({ key }) => key).join(' ');

const pageAt = (pages: readonly mupdf.PDFObject[], at: number) => {
  const page = pages[at];
  if (page === undefined) throw new Error('No such page');
  return page;
};

function saved(document: mupdf.PDFDocument, options: string): Uint8Array {
  const buffer = document.saveToBuffer(options);
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

/** What is on a hidden layer has to go too, and the engine only finds what can be seen. */
const LAYERS = 'OCProperties';
const ASIDE = 'OCPropertiesAside';
function showAllLayers(document: mupdf.PDFDocument): boolean {
  const root = document.getTrailer().get('Root');
  const layers = root.get(LAYERS);
  if (!layers.isDictionary()) return false;
  for (const set of [layers.get('D'), ...itemsOf(layers.get('Configs'))]) {
    if (!set.isDictionary()) continue;
    for (const key of ['OFF', 'BaseState', 'AS']) {
      const value = set.get(key);
      if (value.isNull()) continue;
      set.put(`${ASIDE}${key}`, value);
      set.delete(key);
    }
  }
  return true;
}
function restoreLayers(document: mupdf.PDFDocument): void {
  const layers = document.getTrailer().get('Root', LAYERS);
  for (const set of [layers.get('D'), ...itemsOf(layers.get('Configs'))]) {
    if (!set.isDictionary()) continue;
    for (const key of ['OFF', 'BaseState', 'AS']) {
      const value = set.get(`${ASIDE}${key}`);
      if (value.isNull()) continue;
      if (key !== 'AS') set.put(key, value);
      set.delete(`${ASIDE}${key}`);
    }
  }
}

function cutPage(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  pages: readonly mupdf.PDFObject[],
  at: number,
  shares: readonly ShareBox[],
  colour: RedactColour,
): {
  readonly cut: CutPage;
  /** Where the letters were that each mark took, in shares of the page. */
  readonly middles: readonly (readonly Spot[])[];
  readonly lost: ReadonlySet<number>;
  readonly under: ReadonlySet<number>;
  readonly isLeft: boolean;
} {
  const dictionary = pageAt(pages, at);
  let page = document.loadPage(at);
  const [x0, y0, x1, y1] = page.getBounds();
  const marks = shares.map(({ x, y, width, height }): mupdf.Rect => [
    x0 + x * (x1 - x0),
    y0 + y * (y1 - y0),
    x0 + (x + width) * (x1 - x0),
    y0 + (y + height) * (y1 - y0),
  ]);
  const letters = lettersOf(mu, page);
  const byMark = marks.map((mark) => lettersUnder(letters, mark));
  const lost = forgetNotes(document, pages, page, marks);
  const toPage = mu.Matrix.invert(page.getTransform()) as Six;
  const areas = marks.map((box) => areaIn(box, toPage));
  page.destroy();

  const under = picturesUnder(dictionary, areas);
  const pictures = jpegsOn(dictionary);
  dictionary.put('Contents', document.addStream(cutShapes(contentOf(dictionary), areas), {}));
  page = document.loadPage(at);
  try {
    const { REDACT_IMAGE_PIXELS, REDACT_LINE_ART_REMOVE_IF_TOUCHED, REDACT_TEXT_NONE } = mu.PDFPage;
    page.createAnnotation('Redact').setQuadPoints(marks.map(quadOf));
    // The engine only knows black boxes, so they are painted below.
    keepingParts(document, dictionary, () => {
      page.applyRedactions(
        false,
        REDACT_IMAGE_PIXELS,
        REDACT_LINE_ART_REMOVE_IF_TOUCHED,
        REDACT_TEXT_NONE,
      );
    });
    forgetText(mu, document, page, touching(new Set(byMark.flat()), letters));
    // A font that says something else than the file about its widths has its middle elsewhere.
    const rest = lettersOf(mu, page).filter((letter) =>
      marks.some((mark) => isUnder(letter, mark)),
    );
    forgetText(
      mu,
      document,
      page,
      rest.flatMap(({ place, start }) => (start === undefined ? [place] : [place, start])),
    );
  } finally {
    page.destroy();
  }
  forgetPatterns(document, dictionary);
  // Once without any allowance, before pictures are packed again and boxes hide the rest.
  page = document.loadPage(at);
  const isLeft =
    hasLetterIn(mu, page, marks) ||
    hasDrawingIn(mu, document, page, { page: at, marks, isPainted: false, jpegs: 0 });
  page.destroy();
  const jpegs = makeJpegs(mu, document, dictionary, pictures);
  paint(document, dictionary, areas, colour);
  const middles = byMark.map((own) =>
    own.map(({ middle: [a, b, c, d] }) => ({
      x: ((a + c) / 2 - x0) / (x1 - x0),
      y: ((b + d) / 2 - y0) / (y1 - y0),
    })),
  );
  return { cut: { page: at, marks, isPainted: true, jpegs }, middles, lost, under, isLeft };
}

/** Where to touch the letters that go, so that no letter beside or below them goes too. */
function touching(going: ReadonlySet<Letter>, letters: readonly Letter[]): Area[] {
  const stays = letters.flatMap((one) =>
    one.touch === undefined || going.has(one) ? [] : [one.touch],
  );
  return spotsOf(
    // A space has no ink, and is known by its place in the line alone.
    [...going].map(
      ({ touch, middle, around }) => touch ?? { middle, place: around ?? middle, size: 0 },
    ),
    stays,
  );
}

/** Takes out the letters in which these places are, and nothing else. */
function forgetText(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  page: mupdf.PDFPage,
  places: readonly Area[],
): void {
  if (places.length === 0) return;
  const { REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE } = mu.PDFPage;
  const mark = page.createAnnotation('Redact');
  mark.setQuadPoints(places.map(quadOf));
  keepingParts(document, page.getObject(), () => {
    page.applyRedactions(false, REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE);
  });
}

const quadOf = ([a, b, c, d]: Area): mupdf.Quad => [a, b, c, b, a, d, c, d];

/** Notes, links and fields that a mark touches, with the answers to them. Returns pages that lost one. */
function forgetNotes(
  document: mupdf.PDFDocument,
  pages: readonly mupdf.PDFObject[],
  page: mupdf.PDFPage,
  marks: readonly mupdf.Rect[],
): Set<number> {
  const isMarked = ([x0, y0, x1, y1]: mupdf.Rect) =>
    marks.some((mark) => meet([x0, y0, x1, y1], mark));
  const fields = page.getWidgets().filter((field) => isMarked(field.getBounds()));
  const lost = forgetFields(
    document,
    pages,
    fields.map((field) => field.getObject()),
  );
  const gone = page
    .getAnnotations()
    .filter((note) => note.getType() !== 'Widget' && isMarked(note.getBounds()))
    .map((note) => note.getObject());
  const dictionary = page.getObject();
  const links = itemsOf(dictionary.get('Annots')).filter((note) => {
    if (note.get('Subtype').toString() !== '/Link') return false;
    const [a = 0, b = 0, c = 0, d = 0] = itemsOf(note.get('Rect')).map((side) => side.asNumber());
    const place: Area = [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
    return isMarked([...areaIn(place, page.getTransform())]);
  });
  const numbers = new Set([...gone, ...links].map((note) => note.asIndirect()));
  numbers.delete(0);
  // A note that answers one that went, and the window that belongs to it.
  let isMore = numbers.size > 0;
  while (isMore) {
    isMore = false;
    for (const note of itemsOf(dictionary.get('Annots'))) {
      const own = note.asIndirect();
      if (numbers.has(own) || own === 0) continue;
      if (!['IRT', 'Parent'].some((key) => numbers.has(note.get(key).asIndirect()))) continue;
      numbers.add(own);
      isMore = true;
    }
  }
  const written = [...gone, ...links].filter((note) => note.asIndirect() === 0).map(String);
  const kept = itemsOf(dictionary.get('Annots')).filter(
    (note) => !numbers.has(note.asIndirect()) && !written.includes(String(note)),
  );
  if (dictionary.get('Annots').isArray()) dictionary.put('Annots', kept);
  return lost;
}

/** Pictures of which a mark takes something, by the number of the object. */
function picturesUnder(page: mupdf.PDFObject, areas: readonly Area[]): Set<number> {
  const found = new Set<number>();
  walkPage(page, {
    onDraw(object, kind, area) {
      if (kind === 'picture' && areas.some((one) => meet(one, area)))
        found.add(object.asIndirect());
    },
  });
  found.delete(0);
  return found;
}

/** Pages that still show one of these. The engine cuts a copy, for the place that was marked. */
function stillShown(pages: readonly mupdf.PDFObject[], pictures: ReadonlySet<number>): number[] {
  if (pictures.size === 0) return [];
  const shown = new Set<number>();
  for (const [at, page] of pages.entries())
    walkPage(page, {
      onDraw(object) {
        if (pictures.has(object.asIndirect())) shown.add(at);
      },
    });
  return [...shown];
}

/** Also in the forms of the page. */
function forgetPatterns(document: mupdf.PDFDocument, page: mupdf.PDFObject): void {
  const forms = new Map<number, mupdf.PDFObject>();
  walkPage(page, {
    onDraw(object, kind) {
      if (kind === 'form') forms.set(object.asIndirect(), object);
    },
  });
  const content = contentOf(page);
  const clean = withoutIdlePatterns(content);
  if (clean !== content) page.put('Contents', document.addStream(clean, {}));
  for (const form of forms.values()) {
    const [own, shorter] = [bytesOf(form), withoutIdlePatterns(bytesOf(form))];
    if (shorter.length !== own.length) form.writeStream(shorter);
  }
}

/** Which pictures of a page are JPEG files, by their size and place, and how finely to write each. */
function jpegsOn(page: mupdf.PDFObject): Map<string, number> {
  const jpegs = new Map<string, number>();
  walkPage(page, {
    onDraw(object, kind, area) {
      if (kind === 'picture' && /DCTDecode|JPXDecode/.test(object.get('Filter').toString()))
        jpegs.set(keyOf(object, area), qualityOf(object));
    },
  });
  return jpegs;
}
/** No coarser than it came. JPEG 2000 says nothing that could be compared. */
function qualityOf(picture: mupdf.PDFObject): number {
  const buffer = picture.readRawStream();
  try {
    return qualityFor(jpegWritten(buffer.asUint8Array())?.steps);
  } finally {
    buffer.destroy();
  }
}

const keyOf = (object: mupdf.PDFObject, area: Area) =>
  [object.get('Width').toString(), object.get('Height').toString(), ...area.map(Math.round)].join();

/** The engine stores a picture that it cut without loss, which is several times as large. */
function makeJpegs(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  page: mupdf.PDFObject,
  jpegs: ReadonlyMap<string, number>,
): number {
  const cut = new Map<number, readonly [picture: mupdf.PDFObject, quality: number]>();
  walkPage(page, {
    onDraw(object, kind, area) {
      const isPacked = /DCTDecode|JPXDecode/.test(object.get('Filter').toString());
      const quality = jpegs.get(keyOf(object, area));
      if (kind === 'picture' && !isPacked && quality !== undefined)
        cut.set(object.asIndirect(), [object, quality]);
    },
  });
  cut.delete(0);
  let made = 0;
  for (const [object, quality] of cut.values()) if (makeJpeg(mu, document, object, quality)) made++;
  return made;
}

function makeJpeg(
  mu: typeof mupdf,
  document: mupdf.PDFDocument,
  object: mupdf.PDFObject,
  quality: number,
): boolean {
  if (object.get('BitsPerComponent').asNumber() !== 8) return false;
  const image = document.loadImage(object);
  const pixmap = image.toPixmap();
  // With a colour profile the engine writes three colours, whatever the picture has.
  const isGrey = pixmap.getColorSpace()?.isGray() === true;
  const space = isGrey ? mu.ColorSpace.DeviceGray : mu.ColorSpace.DeviceRGB;
  const plain = pixmap.convertToColorSpace(space, false);
  try {
    const jpeg = plain.asJPEG(quality).slice();
    object.put('ColorSpace', document.newName(isGrey ? 'DeviceGray' : 'DeviceRGB'));
    object.put('Filter', document.newName('DCTDecode'));
    object.delete('DecodeParms');
    object.delete('Decode');
    object.writeRawStream(jpeg);
    return true;
  } finally {
    plain.destroy();
    pixmap.destroy();
    image.destroy();
  }
}

/** Boxes in the colour, over everything. What the page draws before must not move them. */
function paint(
  document: mupdf.PDFDocument,
  page: mupdf.PDFObject,
  areas: readonly Area[],
  colour: RedactColour,
): void {
  const content = contentOf(page);
  const { surplus, open } = drawingStates(content);
  const before = 'q '.repeat(surplus.length + 1);
  const after = ' Q'.repeat(open + 1);
  const boxes = areas.map(([x0, y0, x1, y1]) =>
    [x0, y0, x1 - x0, y1 - y0]
      .map((side) => side.toFixed(3))
      .join(' ')
      .concat(' re f'),
  );
  const text = `${after}\nq ${colour === 'black' ? '0' : '1'} g ${boxes.join(' ')} Q`;
  page.put('Contents', [
    document.addStream(before, {}),
    document.addStream(content, {}),
    document.addStream(text, {}),
  ]);
}

function placesIn(
  pages: readonly (readonly Word[])[],
  runs: readonly (readonly string[])[],
): Elsewhere[] {
  const search = searchFor(runs);
  return pages.flatMap((words, page) => search(page, words));
}

/** Words that a note or link holds and the page does not show. */
function placesInNotes(
  document: mupdf.PDFDocument,
  runs: readonly (readonly string[])[],
): Elsewhere[] {
  if (runs.length === 0) return [];
  const places: Elsewhere[] = [];
  for (const [at, dictionary] of pagesOf(document).entries()) {
    const notes = itemsOf(dictionary.get('Annots'));
    if (notes.length === 0) continue;
    const page = document.loadPage(at);
    try {
      const [x0, y0, x1, y1] = page.getBounds();
      for (const note of notes) {
        const said = [
          ...['Contents', 'V', 'TU', 'T'].map((key) => note.get(key)),
          note.get('Parent', 'V'),
          note.get('A', 'URI'),
        ].flatMap((value) => (value.isString() ? [value.asString()] : []));
        // A field that shows its value was found by its words.
        const isShown = note.get('Subtype').toString() === '/Widget';
        if (isShown || !said.some((text) => saysAny(text, runs))) continue;
        const [a = 0, b = 0, c = 0, d = 0] = itemsOf(note.get('Rect')).map((side) =>
          side.asNumber(),
        );
        const [left, top, right, bottom] = areaIn(
          [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)],
          page.getTransform(),
        );
        const [width, height] = [x1 - x0, y1 - y0];
        const box = {
          x: (left - x0) / width,
          y: (top - y0) / height,
          width: (right - left) / width,
          height: (bottom - top) / height,
        };
        places.push({ page: at, text: '', boxes: [box] });
      }
    } finally {
      page.destroy();
    }
  }
  return places;
}
