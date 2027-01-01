import * as mupdf from 'mupdf';
import {
  EngineError,
  type ByteSource,
  type DrawnStamp,
  type OnProgress,
  type RenderedPage,
} from '../engine.ts';
import { pageFrame, seenToPage } from '../page-frame.ts';
import { loadPicture, type PicturePixels } from '../pictures/index.ts';
import { FontSheet, number } from '../text/font-sheet.ts';
import type { TextFonts } from '../text/fonts.ts';
import { shapeText, type TextStyle } from '../text/shape.ts';
import { drawingStates } from './balance.ts';

/** Red, green and blue, each from 0 to 1. */
export type Color = readonly [red: number, green: number, blue: number];

/** A line drawn with a pen. Points count from the top left corner of its box. */
export interface Stroke {
  readonly width: number;
  readonly start: readonly [x: number, y: number];
  /** Two points that pull the curve, then where it goes. */
  readonly curves: readonly (readonly [number, number, number, number, number, number])[];
}

/** Something to put on pages. Written once, however many places it goes to. */
export type StampContent =
  | ({
      readonly type: 'text';
      readonly text: string;
      readonly color: Color;
      /** Fills the box of the text, which hides what is under it and does not remove it. */
      readonly background?: Color;
      /** A line around it in the colour of the text, with room between, as on a stamp. */
      readonly frame?: { readonly line: number; readonly space: readonly [x: number, y: number] };
    } & TextStyle)
  | { readonly type: 'picture'; readonly picture: ByteSource | PicturePixels }
  | {
      readonly type: 'strokes';
      readonly size: readonly [width: number, height: number];
      readonly color: Color;
      readonly strokes: readonly Stroke[];
    }
  | {
      /** Black squares on white paper, with the room around them that a camera needs. */
      readonly type: 'code';
      /** From the top, and in each row from the left. */
      readonly rows: readonly (readonly boolean[])[];
      /** What the squares say, in letters below them. */
      readonly text: string;
    };

/** Of a code: the side of its picture, in points, and what is below it. */
const CODE = { side: 120, letters: 7, quiet: 4 } as const;

/** Where content goes, in points from the top left corner of the page as people see it. */
export interface StampPlace {
  /** Its position in the list of contents. */
  readonly content: number;
  /** Counted from 0. */
  readonly page: number;
  readonly at: readonly [x: number, y: number];
  /** Which point of its box lies there, from 0 for left and top to 1. The top left if not said. */
  readonly anchor?: readonly [x: number, y: number];
  /** Its own size if not said. */
  readonly size?: readonly [width: number, height: number];
  /** Degrees clockwise, around that point. */
  readonly rotation?: number;
  readonly opacity?: number;
  /** Under what the page shows, instead of on top of it. */
  readonly below?: boolean;
  /** Something that people wrote, which programs read aloud. Decoration if not said. */
  readonly isContent?: boolean;
}

export interface Drawn {
  readonly form: mupdf.PDFObject;
  readonly size: readonly [width: number, height: number];
}

export function stampPages(
  document: mupdf.PDFDocument,
  contents: readonly StampContent[],
  places: readonly StampPlace[],
  fonts: () => TextFonts,
  onProgress?: OnProgress,
): void {
  const { drawn, finish } = drawAll(document, contents, fonts);
  const byPage = Map.groupBy(places, ({ page }) => page);
  const writer = new PageWriter(document);
  let done = 0;
  for (const [page, here] of byPage) {
    if (!Number.isInteger(page) || page < 0 || page >= document.countPages()) {
      throw new EngineError('engine-failure');
    }
    writer.add(document.findPage(page), here, drawn);
    onProgress?.(++done / byPage.size);
  }
  finish();
}

/** Every content once in the document, for any number of places. Call "finish" when all are placed. */
export function drawAll(
  document: mupdf.PDFDocument,
  contents: readonly StampContent[],
  fonts: () => TextFonts,
): { readonly drawn: readonly Drawn[]; readonly finish: () => void } {
  const sheet = contents.some(hasText) ? new FontSheet(document, fonts()) : undefined;
  return {
    drawn: contents.map((content) => draw(document, content, fonts, sheet)),
    finish: () => {
      sheet?.finish();
    },
  };
}

const hasText = ({ type }: StampContent) => type === 'text' || type === 'code';

/** For the screen: exactly what will be in the document. */
export const drawStamp = (content: StampContent, fit: number, fonts: () => TextFonts): DrawnStamp =>
  byItself(content, fonts, (page, size) => ({
    ...seeThrough(page, fit / Math.max(...size)),
    size,
  }));

/** As a PNG that is see-through around it, with "scale" pixels for each unit of its size. */
export const stampPicture = (
  content: StampContent,
  scale: number,
  fonts: () => TextFonts,
): Uint8Array =>
  byItself(content, fonts, (page) => {
    const pixmap = pixmapOf(page, scale);
    try {
      // A copy, before the engine uses that memory again. A PNG holds colours that are not darkened.
      return pixmap.asPNG().slice();
    } finally {
      pixmap.destroy();
    }
  });

/** Draws a content on a page of its own size. */
function byItself<Made>(
  content: StampContent,
  fonts: () => TextFonts,
  make: (page: mupdf.Page, size: Drawn['size']) => Made,
): Made {
  const document = new mupdf.PDFDocument();
  try {
    const sheet = hasText(content) ? new FontSheet(document, fonts()) : undefined;
    const { form, size } = draw(document, content, fonts, sheet);
    sheet?.finish();
    const page = document.addPage([0, 0, ...size], 0, { XObject: { Stamp: form } }, '/Stamp Do');
    document.insertPage(-1, page);
    const loaded = document.loadPage(0);
    try {
      return make(loaded, size);
    } finally {
      loaded.destroy();
    }
  } finally {
    document.destroy();
  }
}

const pixmapOf = (page: mupdf.Page, scale: number) =>
  page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, true);

function seeThrough(page: mupdf.Page, scale: number): RenderedPage {
  const pixmap = pixmapOf(page, scale);
  try {
    const [width, height] = [pixmap.getWidth(), pixmap.getHeight()];
    const pixels = new Uint8ClampedArray(pixmap.getPixels());
    // The engine darkens colours by their opacity, which a canvas does by itself.
    for (let at = 0; at < pixels.length; at += 4) {
      const opacity = pixels[at + 3] ?? 0;
      if (opacity === 0 || opacity === 255) continue;
      for (let part = at; part < at + 3; part++) {
        pixels[part] = ((pixels[part] ?? 0) * 255) / opacity;
      }
    }
    return { width, height, pixels };
  } finally {
    pixmap.destroy();
  }
}

function draw(
  document: mupdf.PDFDocument,
  content: StampContent,
  fonts: () => TextFonts,
  sheet: FontSheet | undefined,
): Drawn {
  switch (content.type) {
    case 'text': {
      const shaped = shapeText(fonts(), content.text, content);
      const size = [shaped.width, shaped.height] as const;
      if (sheet === undefined) throw new Error('Text needs fonts');
      const { background, frame } = content;
      const operators = [
        ...(background === undefined
          ? []
          : [`${rgb(background)} rg 0 0 ${size.map(number).join(' ')} re f`]),
        `${rgb(content.color)} rg`,
        sheet.draw(shaped, content.size),
      ].join('\n');
      const resources = { Font: sheet.dictionary() };
      if (frame === undefined) return { form: form(document, size, operators, resources), size };
      const { line, space } = frame;
      const around = [size[0] + 2 * space[0], size[1] + 2 * space[1]] as const;
      const framed = [
        `q 1 0 0 1 ${space.map(number).join(' ')} cm`,
        operators,
        `Q ${rgb(content.color)} RG ${number(line)} w 1 j`,
        `${[line / 2, line / 2, around[0] - line, around[1] - line].map(number).join(' ')} re S`,
      ].join('\n');
      return { form: form(document, around, framed, resources), size: around };
    }
    case 'picture': {
      const { image, size, matrixFor } = loadPicture(content.picture);
      try {
        const operators = `${matrixFor([0, 0, ...size])
          .map(number)
          .join(' ')} cm /Picture Do`;
        const resources = { XObject: { Picture: document.addImage(image) } };
        return { form: form(document, size, operators, resources), size };
      } finally {
        image.destroy();
      }
    }
    case 'strokes': {
      const { size, color, strokes } = content;
      const lines = strokes.map(({ width, start, curves }) =>
        [
          `${number(width)} w 1 J ${start.map(number).join(' ')} m`,
          ...curves.map((curve) => `${curve.map(number).join(' ')} c`),
          'S',
        ].join(' '),
      );
      // Strokes count from the top, a PDF from the bottom.
      const operators = [`1 0 0 -1 0 ${number(size[1])} cm 1 j ${rgb(color)} RG`, ...lines];
      return { form: form(document, size, operators.join('\n'), {}), size };
    }
    case 'code': {
      const { rows, text } = content;
      const { side, letters, quiet } = CODE;
      const unit = side / (rows.length + 2 * quiet);
      const style = { size: letters, direction: 'ltr', align: 'center' } as const;
      const shaped = shapeText(fonts(), text, { ...style, maxWidth: side - 2 * quiet * unit });
      if (sheet === undefined) throw new Error('Text needs fonts');
      const below = shaped.height + unit;
      const size = [side, side + below] as const;
      // One path, or thin white lines would show between squares that touch.
      const squares = rows.flatMap((row, down) =>
        runsOf(row).map(([from, count]) =>
          [(from + quiet) * unit, size[1] - (down + quiet + 1) * unit, count * unit, unit]
            .map((part) => part.toFixed(4))
            .join(' '),
        ),
      );
      const operators = [
        `1 g 0 0 ${size.map(number).join(' ')} re f 0 g`,
        ...squares.map((square) => `${square} re`),
        `f q 1 0 0 1 ${number((side - shaped.width) / 2)} ${number(unit)} cm`,
        sheet.draw(shaped, letters),
        'Q',
      ].join('\n');
      return { form: form(document, size, operators, { Font: sheet.dictionary() }), size };
    }
  }
}

/** Where dark squares follow each other in a row, and how many. */
function runsOf(row: readonly boolean[]): (readonly [from: number, count: number])[] {
  const runs: [number, number][] = [];
  for (const [at, isDark] of row.entries()) {
    const last = runs.at(-1);
    if (!isDark) continue;
    if (last !== undefined && last[0] + last[1] === at) last[1]++;
    else runs.push([at, 1]);
  }
  return runs;
}

/** A drawing that pages can use any number of times. */
function form(
  document: mupdf.PDFDocument,
  [width, height]: readonly [number, number],
  operators: string,
  resources: object,
): mupdf.PDFObject {
  return document.addStream(operators, {
    Type: 'XObject',
    Subtype: 'Form',
    BBox: [0, 0, width, height],
    Resources: resources,
    // Lines that cross are not darker there when the whole is see-through.
    Group: { S: 'Transparency' },
  });
}

const rgb = (color: Color) => color.map(number).join(' ');

/** Adds drawings to pages without changing what is on them. */
class PageWriter {
  readonly #document: mupdf.PDFDocument;
  /** Short pieces of content that many pages have in common. */
  readonly #pieces = new Map<string, mupdf.PDFObject>();
  readonly #opacities = new Map<number, mupdf.PDFObject>();

  constructor(document: mupdf.PDFDocument) {
    this.#document = document;
  }

  add(page: mupdf.PDFObject, places: readonly StampPlace[], drawn: readonly Drawn[]): void {
    // The page may share its resources and content with others, so it gets its own.
    const resources = this.#copyOf(page.getInheritable('Resources'));
    const drawings = this.#copyOf(resources.get('XObject'));
    const states = this.#copyOf(resources.get('ExtGState'));
    const toPage = seenToPage(pageFrame(page));

    const operators = (wanted: readonly StampPlace[]) =>
      wanted.map((place) => {
        const content = drawn[place.content];
        if (content === undefined) throw new EngineError('engine-failure');
        const name = nameFor(drawings, content.form, 'Stamp');
        const { opacity = 1 } = place;
        const state =
          opacity < 1 ? `/${nameFor(states, this.#opacity(opacity), 'StampState')} gs ` : '';
        const matrix = mupdf.Matrix.concat(placeMatrix(place, content.size), toPage);
        const drawing = `q ${state}${matrix.map(number).join(' ')} cm /${name} Do Q`;
        // Not part of what the document says, for programs that read it aloud.
        return place.isContent === true ? drawing : `/Artifact BMC ${drawing} EMC`;
      });
    const below = operators(places.filter((place) => place.below === true));
    const above = operators(places.filter((place) => place.below !== true));

    const own = this.#contentOf(page);
    const pieces = this.#document.newArray();
    pieces.push(this.#piece([...below, 'q'].join('\n')));
    for (const piece of own.pieces) pieces.push(piece);
    pieces.push(
      this.#piece(['', ...Array.from({ length: own.open + 1 }, () => 'Q'), ...above].join('\n')),
    );

    resources.put('XObject', drawings);
    resources.put('ExtGState', states);
    page.put('Resources', resources);
    page.put('Contents', pieces);
  }

  #copyOf(dictionary: mupdf.PDFObject): mupdf.PDFObject {
    const copy = this.#document.newDictionary();
    if (dictionary.isDictionary()) {
      dictionary.forEach((value, key) => {
        copy.put(key, value);
      });
    }
    return copy;
  }

  #piece(content: string): mupdf.PDFObject {
    const piece = this.#pieces.get(content) ?? this.#document.addStream(content, {});
    this.#pieces.set(content, piece);
    return piece;
  }

  #opacity(value: number): mupdf.PDFObject {
    const state =
      this.#opacities.get(value) ??
      this.#document.addObject({ Type: 'ExtGState', ca: value, CA: value });
    this.#opacities.set(value, state);
    return state;
  }

  /** What the page shows now, and how many drawing states it leaves open. */
  #contentOf(page: mupdf.PDFObject): {
    readonly pieces: readonly mupdf.PDFObject[];
    readonly open: number;
  } {
    const contents = page.get('Contents');
    const pieces: mupdf.PDFObject[] = [];
    if (contents.isStream()) pieces.push(contents);
    else if (contents.isArray()) {
      contents.forEach((piece) => {
        if (piece.isStream()) pieces.push(piece);
      });
    }
    const bytes = pieces.map(readPiece);
    const { surplus, open } = drawingStates(join(bytes));
    if (surplus.length === 0) return { pieces, open };
    // Readers ignore these. With the content in a state of its own they would end that one.
    const all = join(bytes);
    for (const at of surplus) all[at] = 32;
    return { pieces: [this.#document.addStream(all, {})], open };
  }
}

/** A piece that cannot be read is left as it is. The page then shows as much as it did before. */
function readPiece(piece: mupdf.PDFObject): Uint8Array {
  try {
    const buffer = piece.readStream();
    try {
      return buffer.asUint8Array().slice();
    } finally {
      buffer.destroy();
    }
  } catch {
    return new Uint8Array();
  }
}

/** Pieces are read as one, with white space between them. */
function join(pieces: readonly Uint8Array[]): Uint8Array {
  const all = new Uint8Array(pieces.reduce((sum, { length }) => sum + length + 1, 0)).fill(10);
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length + 1;
  }
  return all;
}

/** The name of a resource of the page. One that is there already keeps its name. */
function nameFor(names: mupdf.PDFObject, value: mupdf.PDFObject, prefix: string): string {
  let known: string | undefined;
  names.forEach((other, key) => {
    if (other.isIndirect() && other.asIndirect() === value.asIndirect()) known = String(key);
  });
  if (known !== undefined) return known;
  let count = 1;
  while (!names.get(`${prefix}${String(count)}`).isNull()) count++;
  const name = `${prefix}${String(count)}`;
  names.put(name, value);
  return name;
}

/** From the box of the content, which grows up, to the page as people see it, which grows down. */
export function placeMatrix(
  {
    at,
    anchor = [0, 0],
    size,
    rotation = 0,
  }: Pick<StampPlace, 'at' | 'anchor' | 'size' | 'rotation'>,
  own: readonly [number, number],
): mupdf.Matrix {
  const [width, height] = size ?? own;
  const angle = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const inBox: mupdf.Matrix = [
    width / own[0],
    0,
    0,
    -height / own[1],
    -anchor[0] * width,
    (1 - anchor[1]) * height,
  ];
  return mupdf.Matrix.concat(inBox, [cos, sin, -sin, cos, at[0], at[1]]);
}
