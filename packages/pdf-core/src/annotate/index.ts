import * as mupdf from 'mupdf';
import { EngineError, type OnProgress } from '../engine.ts';
import { pageFrame, seenToPage } from '../page-frame.ts';
import { drawAll, placeMatrix, type Color, type Drawn, type StampContent } from '../stamp/index.ts';
import { number } from '../text/font-sheet.ts';
import type { TextFonts } from '../text/fonts.ts';
import {
  areaOf,
  boxWay,
  cornersOf,
  FILL_OPACITY,
  FILLS,
  HIGHLIGHTS,
  lineWays,
  MAX_LINE,
  NOTE_LINE,
  NOTE_SIZE,
  noteWays,
  ovalWay,
  wordLine,
  type Area,
  type Fill,
  type Spot,
  type Way,
  type WordArea,
} from './shapes.ts';

/** What a stamp shows, as the file names it. Readers have pictures of their own for the first two. */
export type StampName = 'Approved' | 'Draft' | 'Paid' | 'Date' | 'Image' | 'Code';

/** Places are in points from the top left corner of the page as people see it. */
export type PageAnnotation = { readonly page: number } & (
  | {
      readonly kind: 'ink';
      readonly color: Color;
      readonly line: number;
      readonly strokes: readonly Way[];
    }
  | {
      readonly kind: 'line' | 'arrow';
      readonly color: Color;
      readonly line: number;
      readonly from: Spot;
      readonly to: Spot;
    }
  | {
      readonly kind: 'box' | 'oval';
      readonly color: Color;
      readonly line: number;
      /** The middle of its line. */
      readonly area: Area;
      readonly fill?: Fill;
    }
  | {
      readonly kind: 'note';
      readonly color: Color;
      readonly at: Spot;
      /** Degrees clockwise, around that point. */
      readonly rotation?: number;
      readonly text: string;
    }
  | {
      readonly kind: 'stamp';
      /** Its position in the list of contents. */
      readonly content: number;
      readonly at: Spot;
      readonly size: readonly [width: number, height: number];
      readonly rotation?: number;
      readonly name: StampName;
    }
  | {
      readonly kind: 'highlight';
      /** Its color is in HIGHLIGHTS. */
      readonly fill: Fill;
      /** One for each line of words. */
      readonly areas: readonly WordArea[];
      /** What somebody says about the words. */
      readonly text?: string;
    }
  | {
      readonly kind: 'underline' | 'strike';
      readonly color: Color;
      readonly areas: readonly WordArea[];
      readonly text?: string;
    }
);

type Box = readonly [x0: number, y0: number, x1: number, y1: number];

/** What readers draw, and what an annotation says of itself besides that. */
interface Look {
  readonly type: string;
  /** On the page. */
  readonly rect: Box;
  readonly appearance: mupdf.PDFObject;
  readonly entries: Readonly<Record<string, unknown>>;
}

/** It is printed as it is seen. */
const PRINTS = 4;

/**
 * Puts annotations on pages, over those that are there. They are written as plain entries of the file, each
 * with a picture of its own, and not by the engine's own calls for it: so nothing gets in that nobody
 * asked for, such as a name, a date or a number of its own (docs/tools/edit-pdf-draw.md).
 */
export function annotatePages(
  document: mupdf.PDFDocument,
  contents: readonly StampContent[],
  annotations: readonly PageAnnotation[],
  fonts: () => TextFonts,
  onProgress?: OnProgress,
): void {
  const { drawn, finish } = drawAll(document, contents, fonts);
  const artist = new Artist(document, drawn);
  const byPage = Map.groupBy(annotations, ({ page }) => page);
  let done = 0;
  for (const [index, here] of byPage) {
    if (!Number.isInteger(index) || index < 0 || index >= document.countPages()) {
      throw new EngineError('engine-failure');
    }
    const page = document.findPage(index);
    // The list may be the one of another page, so this page gets its own.
    const list = document.newArray();
    const own = page.get('Annots');
    if (own.isArray()) {
      own.forEach((one) => {
        list.push(one);
      });
    }
    const toPage = seenToPage(pageFrame(page));
    for (const annotation of here) {
      const { type, rect, appearance, entries } = artist.draw(annotation, toPage);
      list.push(
        document.addObject({
          Type: 'Annot',
          Subtype: type,
          Rect: rect.map(rounded),
          F: PRINTS,
          AP: { N: appearance },
          ...entries,
        }),
      );
    }
    page.put('Annots', list);
    onProgress?.(++done / byPage.size);
  }
  finish();
}

class Artist {
  readonly #document: mupdf.PDFDocument;
  readonly #drawn: readonly Drawn[];
  #light: mupdf.PDFObject | undefined;
  #ink: mupdf.PDFObject | undefined;

  constructor(document: mupdf.PDFDocument, drawn: readonly Drawn[]) {
    this.#document = document;
    this.#drawn = drawn;
  }

  draw(annotation: PageAnnotation, toPage: mupdf.Matrix): Look {
    switch (annotation.kind) {
      case 'ink': {
        const { strokes } = annotation;
        if (strokes.length === 0) throw new EngineError('engine-failure');
        // The points that the line goes through. Its curves are in the picture.
        const lists = strokes.map(({ start, curves }) =>
          [start, ...curves.map(([, , , , x, y]) => [x, y] as const)].flatMap((spot) =>
            onPage(spot, toPage),
          ),
        );
        return {
          type: 'Ink',
          ...this.#lines(strokes, annotation, toPage),
          entries: { ...styleOf(annotation), InkList: lists },
        };
      }
      case 'line':
      case 'arrow': {
        const { from, to, line, kind } = annotation;
        const isArrow = kind === 'arrow';
        return {
          type: 'Line',
          ...this.#lines(lineWays(from, to, line, isArrow), annotation, toPage),
          entries: {
            ...styleOf(annotation),
            L: [...onPage(from, toPage), ...onPage(to, toPage)],
            LE: ['None', isArrow ? 'OpenArrow' : 'None'],
          },
        };
      }
      case 'box':
      case 'oval': {
        const { area, kind, fill } = annotation;
        const way = kind === 'box' ? boxWay(area) : ovalWay(area);
        return {
          type: kind === 'box' ? 'Square' : 'Circle',
          ...this.#lines([way], annotation, toPage),
          entries: {
            ...styleOf(annotation),
            // A program that draws it again after a change takes both from here, so the fill stays as light.
            // It makes the line as pale as that, which the picture made here does not.
            ...(fill === undefined ? {} : { IC: FILLS[fill], CA: FILL_OPACITY }),
          },
        };
      }
      case 'note':
        return this.#note(annotation, toPage);
      case 'stamp':
        return this.#stamp(annotation, toPage);
      case 'highlight':
      case 'underline':
      case 'strike':
        return this.#words(annotation, toPage);
    }
  }

  /** Along words. Readers find them by four corners for each line, in the order that Acrobat writes. */
  #words(
    annotation: Extract<PageAnnotation, { kind: 'highlight' | 'underline' | 'strike' }>,
    toPage: mupdf.Matrix,
  ): Look {
    const { kind, areas, text = '' } = annotation;
    if (areas.length === 0) throw new EngineError('engine-failure');
    const color = kind === 'highlight' ? HIGHLIGHTS[annotation.fill] : annotation.color;
    const lines = kind === 'highlight' ? [] : areas.map((area) => wordLine(area, kind));
    const { x, y, width, height } = areaOf(areas.map(boxWay));
    const half = Math.max(0, ...lines.map(({ line }) => line)) / 2;
    const rect = boxOn([x - half, y - half, x + width + half, y + height + half], toPage);
    const operators = [
      `${toPage.map(number).join(' ')} cm`,
      // All lines as one shape, so that it is no darker where two of them meet.
      ...(kind === 'highlight'
        ? [`/Ink gs ${colour(color)} rg ${areas.map((area) => pathOf(boxWay(area))).join(' ')} f`]
        : [
            `${colour(color)} RG`,
            ...lines.map(({ way, line }) => `${number(line)} w ${pathOf(way)} S`),
          ]),
    ].join('\n');
    return {
      type: { highlight: 'Highlight', underline: 'Underline', strike: 'StrikeOut' }[kind],
      rect,
      appearance: this.#form(rect, operators, kind === 'highlight' ? this.#seeInk() : {}),
      entries: {
        C: color,
        QuadPoints: areas.flatMap((area) =>
          cornersOf(area).flatMap((corner) => onPage(corner, toPage)),
        ),
        ...(text === '' ? {} : { Contents: this.#document.newString(text) }),
      },
    };
  }

  /** Lines in the coordinates of the page itself, so that readers find box and picture alike. */
  #lines(
    ways: readonly Way[],
    { color, line, fill }: { readonly color: Color; readonly line: number; readonly fill?: Fill },
    toPage: mupdf.Matrix,
  ): Pick<Look, 'rect' | 'appearance'> {
    if (!(line > 0 && line <= MAX_LINE)) throw new EngineError('engine-failure');
    const { x, y, width, height } = areaOf(ways);
    const half = line / 2;
    const rect = boxOn([x - half, y - half, x + width + half, y + height + half], toPage);
    const operators = [
      `${toPage.map(number).join(' ')} cm 1 J 1 j ${number(line)} w ${colour(color)} RG`,
      ...(fill === undefined
        ? []
        : [`q /Light gs ${colour(FILLS[fill])} rg ${ways.map(pathOf).join(' ')} f Q`]),
      ...ways.map((way) => `${pathOf(way)} S`),
    ].join('\n');
    return { rect, appearance: this.#form(rect, operators, fill === undefined ? {} : this.#see()) };
  }

  #note(
    { color, at, rotation = 0, text }: Extract<PageAnnotation, { kind: 'note' }>,
    toPage: mupdf.Matrix,
  ): Look {
    const size = [NOTE_SIZE, NOTE_SIZE] as const;
    const [bubble, ...lines] = noteWays;
    if (bubble === undefined) throw new EngineError('engine-failure');
    const operators = [
      `1 0 0 -1 0 ${number(NOTE_SIZE)} cm 1 J 1 j ${number(NOTE_LINE)} w`,
      `q /Light gs ${colour(FILLS.yellow)} rg ${pathOf(bubble)} f Q`,
      `${colour(color)} RG`,
      ...[bubble, ...lines].map((way) => `${pathOf(way)} S`),
    ].join('\n');
    return {
      type: 'Text',
      ...this.#placed({ at, size, rotation }, size, operators, this.#see(), toPage),
      entries: { C: color, Name: 'Comment', Contents: this.#document.newString(text) },
    };
  }

  #stamp(
    { content, at, size, rotation = 0, name }: Extract<PageAnnotation, { kind: 'stamp' }>,
    toPage: mupdf.Matrix,
  ): Look {
    const own = this.#drawn[content];
    if (own === undefined) throw new EngineError('engine-failure');
    const resources = { XObject: { Stamp: own.form } };
    return {
      type: 'Stamp',
      ...this.#placed({ at, size, rotation }, own.size, '/Stamp Do', resources, toPage),
      entries: {
        // No "Contents": Edge puts a sign of its own on everything that has a text.
        Name: name,
      },
    };
  }

  /** Something with a box of its own, which may be turned. */
  #placed(
    place: {
      readonly at: Spot;
      readonly size: readonly [number, number];
      readonly rotation: number;
    },
    own: readonly [number, number],
    operators: string,
    resources: object,
    toPage: mupdf.Matrix,
  ): Pick<Look, 'rect' | 'appearance'> {
    const matrix = mupdf.Matrix.concat(placeMatrix(place, own), toPage);
    const box = [0, 0, ...own] as const;
    return {
      rect: boxOn(box, matrix),
      appearance: this.#form(box, operators, resources, matrix),
    };
  }

  #form(box: Box, operators: string, resources: object, matrix?: mupdf.Matrix): mupdf.PDFObject {
    return this.#document.addStream(operators, {
      Type: 'XObject',
      Subtype: 'Form',
      BBox: box.map(rounded),
      Resources: resources,
      ...(matrix === undefined ? {} : { Matrix: matrix.map(rounded) }),
    });
  }

  /** Light, and darker where something is below it, like a highlighter. */
  #see(): object {
    this.#light ??= this.#document.addObject({
      Type: 'ExtGState',
      BM: 'Multiply',
      ca: FILL_OPACITY,
      CA: FILL_OPACITY,
    });
    return { ExtGState: { Light: this.#light } };
  }

  /** As ink on paper: what is below it stays as dark as it is. */
  #seeInk(): object {
    this.#ink ??= this.#document.addObject({ Type: 'ExtGState', BM: 'Multiply' });
    return { ExtGState: { Ink: this.#ink } };
  }
}

const styleOf = ({ color, line }: { readonly color: Color; readonly line: number }) => ({
  C: color,
  BS: { W: line },
});

const pathOf = ({ start, curves, isClosed = false }: Way) =>
  [
    `${start.map(number).join(' ')} m`,
    ...curves.map((curve) => `${curve.map(number).join(' ')} c`),
    ...(isClosed ? ['h'] : []),
  ].join(' ');

const colour = (color: Color) => color.map(number).join(' ');
const rounded = (value: number) => Number(number(value));

const onPage = ([x, y]: Spot, [a, b, c, d, e, f]: mupdf.Matrix): [number, number] => [
  rounded(a * x + c * y + e),
  rounded(b * x + d * y + f),
];

function boxOn([x0, y0, x1, y1]: Box, matrix: mupdf.Matrix): Box {
  const corners = (
    [
      [x0, y0],
      [x1, y0],
      [x0, y1],
      [x1, y1],
    ] as const
  ).map((corner) => onPage(corner, matrix));
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
