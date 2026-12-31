import * as mupdf from 'mupdf';
import { planRepair, writeTables } from '../../packages/pdf-core/src/repair-arabic/plan.ts';
import { writeTable } from '../../packages/pdf-core/src/repair-arabic/table.ts';
import { namedLettersOf } from '../../packages/pdf-core/src/text/letters.ts';
import { readPage, type Box } from '../../packages/reading/src/index.ts';

/**
 * How alike a page of a PDF is to the same page of the PDF that Word makes of our Word file
 * (docs/tools/pdf-to-word.md, "How alike the pages are"). A yardstick for the layout and no proof.
 */
export interface Seen {
  readonly width: number;
  readonly height: number;
  readonly words: readonly SeenWord[];
  /** Filled areas that are not white. */
  readonly shades: readonly Box[];
  /** Drawn lines, those around a cell too. */
  readonly rules: readonly Box[];
  readonly pictures: readonly Box[];
  /** How dark each field of the page is, from 0 to 1. */
  readonly ink: Fields;
}

export interface SeenWord {
  readonly text: string;
  readonly box: Box;
  readonly size: number;
  readonly isBold: boolean;
  readonly isSerif: boolean;
  readonly colour: string;
}

/** Each from 0 to 1. Undefined where neither page has any such thing. */
export interface Alike {
  /** Of the ink that either page has, how much both have at the same place, in fields of 6 points. */
  readonly picture: number;
  /** Words that both pages have, as a share of those of both. */
  readonly words: number;
  /** Words of the PDF in its upper and lower tenth that Word has there, too: headers and footers. */
  readonly edges?: number;
  /** Of the words that both have: how many stand within 12 points of their place. */
  readonly places?: number;
  /** How many have their size, give or take a tenth, and so on for the others. */
  readonly sizes?: number;
  readonly bold?: number;
  readonly serifs?: number;
  readonly colours?: number;
  /** The area that both cover, as a share of the area that either covers. */
  readonly shades?: number;
  readonly rules?: number;
  readonly pictures?: number;
}

/** Fields of six points, row after row. */
interface Fields {
  readonly across: number;
  readonly values: Float32Array;
}
const FIELD = 6;
const NEAR = 12;
const EDGE = 0.1;

export function inkOf(
  width: number,
  height: number,
  darkness: (x: number, y: number) => number,
): Fields {
  const [across, down] = [Math.ceil(width / FIELD), Math.ceil(height / FIELD)];
  const values = new Float32Array(across * down);
  for (let y = 0; y < Math.floor(height); y++)
    for (let x = 0; x < Math.floor(width); x++) {
      const at = Math.floor(y / FIELD) * across + Math.floor(x / FIELD);
      values[at] = (values[at] ?? 0) + darkness(x, y) / FIELD ** 2;
    }
  return { across, values };
}

/** So thick a line counts, whatever its own width: it is compared by where it runs. */
const LINE = 4;
const lineOf = ([left, top, right, bottom]: Box): Box => {
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  return right - left < bottom - top
    ? [x - LINE / 2, top, x + LINE / 2, bottom]
    : [left, y - LINE / 2, right, y + LINE / 2];
};

/** How much of each field these boxes cover, in steps of half a point. What two of them cover counts once. */
function covered(boxes: readonly Box[], { width, height }: Seen): Fields {
  const [across, down] = [Math.ceil(width / FIELD), Math.ceil(height / FIELD)];
  const [wide, high] = [across * FIELD * 2, down * FIELD * 2];
  const seen = new Uint8Array(wide * high);
  const within = (value: number, most: number) =>
    Math.min(most, Math.max(0, Math.round(value * 2)));
  for (const [left, top, right, bottom] of boxes)
    for (let y = within(top, high); y < within(bottom, high); y++)
      seen.fill(1, y * wide + within(left, wide), y * wide + within(right, wide));
  const values = new Float32Array(across * down);
  if (boxes.length === 0) return { across, values: new Float32Array(across * down) };
  for (let at = 0; at < seen.length; at++) {
    if (seen[at] !== 1) continue;
    const field = Math.floor(at / wide / FIELD / 2) * across + Math.floor((at % wide) / FIELD / 2);
    values[field] = (values[field] ?? 0) + 1 / (FIELD * 2) ** 2;
  }
  return { across, values };
}

/** What both have, as a share of what either has. Undefined if there is nothing. */
function inCommon(one: Fields, other: Fields): number | undefined {
  let [both, either] = [0, 0];
  const across = Math.max(one.across, other.across);
  const down = Math.max(one.values.length / one.across, other.values.length / other.across);
  const at = ({ across: own, values }: Fields, x: number, y: number) =>
    x < own ? (values[y * own + x] ?? 0) : 0;
  for (let y = 0; y < down; y++)
    for (let x = 0; x < across; x++) {
      const [a, b] = [at(one, x, y), at(other, x, y)];
      both += Math.min(a, b);
      either += Math.max(a, b);
    }
  return either < 0.01 ? undefined : both / either;
}

const middle = ([left, top, right, bottom]: Box) =>
  [(left + right) / 2, (top + bottom) / 2] as const;

/** The words of the first page, each with the nearest of the same words on the second. */
function pairs(
  one: readonly SeenWord[],
  other: readonly SeenWord[],
): (readonly [SeenWord, SeenWord])[] {
  const left = Map.groupBy(other, ({ text }) => text);
  return one.flatMap((word) => {
    const same = left.get(word.text) ?? [];
    const [x, y] = middle(word.box);
    const far = same.map(({ box }) => {
      const [ownX, ownY] = middle(box);
      return Math.hypot(ownX - x, ownY - y);
    });
    const [found] = same.splice(far.indexOf(Math.min(...far)), 1);
    return found === undefined ? [] : [[word, found] as const];
  });
}

const parts = (colour: string) =>
  [0, 2, 4].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));
const isSameColour = (one: string, other: string) =>
  parts(one).every((part, at) => Math.abs(part - (parts(other)[at] ?? 0)) < 40);

const sharedArea = (one: Box, other: Box) =>
  Math.max(0, Math.min(one[2], other[2]) - Math.max(one[0], other[0])) *
  Math.max(0, Math.min(one[3], other[3]) - Math.max(one[1], other[1]));
const areaOf = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);

/**
 * Marks, charts and boxes to tick are lines and shades in the PDF and pictures in Word. Neither counts as missing
 * or as too much then: how alike they are is said by the ink. Such a picture lies where the PDF draws something
 * and has no picture, and is none of its pictures at another place.
 */
function withoutDrawings(pdf: Seen, word: Seen): readonly [Seen, Seen] {
  const sizeOf = ([left, top, right, bottom]: Box) => [right - left, bottom - top] as const;
  const isAsLarge = (one: Box, other: Box) => {
    const [[wide, high], [w, h]] = [sizeOf(one), sizeOf(other)];
    return Math.abs(wide - w) < 3 && Math.abs(high - h) < 3;
  };
  const isIn = (inner: Box, outer: Box) =>
    inner[0] > outer[0] - 3 &&
    inner[1] > outer[1] - 3 &&
    inner[2] < outer[2] + 3 &&
    inner[3] < outer[3] + 3;
  const drawings = word.pictures.filter(
    (own) =>
      [...pdf.shades, ...pdf.rules].some((drawn) => isIn(drawn, own)) &&
      !pdf.pictures.some(
        (other) =>
          isAsLarge(own, other) ||
          sharedArea(own, other) > 0.2 * Math.min(areaOf(own), areaOf(other)),
      ),
  );
  if (drawings.length === 0) return [pdf, word];
  const outside = (boxes: readonly Box[]) =>
    boxes.filter((box) => !drawings.some((own) => isIn(box, own)));
  return [
    { ...pdf, shades: outside(pdf.shades), rules: outside(pdf.rules) },
    {
      ...word,
      ...{ shades: outside(word.shades), rules: outside(word.rules) },
      pictures: word.pictures.filter((own) => !drawings.includes(own)),
    },
  ];
}

export function alike(before: Seen, after: Seen): Alike {
  const [pdf, word] = withoutDrawings(before, after);
  const both = pairs(pdf.words, word.words);
  const share = (isRight: (one: SeenWord, other: SeenWord) => boolean, among = both) =>
    among.length === 0 ? undefined : among.filter((pair) => isRight(...pair)).length / among.length;
  const atEdge = ({ words, height }: Seen) =>
    words.filter(
      ({ box: [, top, , bottom] }) => bottom < height * EDGE || top > height * (1 - EDGE),
    );
  const edge = atEdge(pdf);
  const area = (of: 'shades' | 'rules' | 'pictures') =>
    inCommon(
      ...([pdf, word].map((page) =>
        covered(of === 'rules' ? page[of].map(lineOf) : page[of], page),
      ) as [Fields, Fields]),
    );
  const all: Record<keyof Alike, number | undefined> = {
    picture: inCommon(pdf.ink, word.ink) ?? 1,
    words:
      pdf.words.length + word.words.length === 0
        ? 1
        : (2 * both.length) / (pdf.words.length + word.words.length),
    edges: edge.length === 0 ? undefined : pairs(edge, atEdge(word)).length / edge.length,
    places: share((one, other) => {
      const [[x, y], [ownX, ownY]] = [middle(one.box), middle(other.box)];
      return Math.hypot(ownX - x, ownY - y) <= NEAR;
    }),
    sizes: share((one, other) => Math.abs(one.size - other.size) <= one.size * 0.1),
    bold: share((one, other) => one.isBold === other.isBold),
    // Arabic letters have none, and their fonts say anything.
    serifs: share(
      (one, other) => one.isSerif === other.isSerif,
      both.filter(([{ text }]) => /\p{Script=Latin}/u.test(text)),
    ),
    colours: share((one, other) => isSameColour(one.colour, other.colour)),
    shades: area('shades'),
    rules: area('rules'),
    pictures: area('pictures'),
  };
  return Object.fromEntries(
    Object.entries(all).filter(([, value]) => value !== undefined),
  ) as unknown as Alike;
}

/** What a page that Word does not have at all is worth. */
export const missing = (pdf: Seen): Alike =>
  alike(pdf, { ...pdf, words: [], shades: [], rules: [], pictures: [], ink: inkOf(6, 6, () => 0) });

export const kinds = [
  ...['picture', 'words', 'edges', 'places', 'sizes', 'bold', 'serifs', 'colours'],
  ...['shades', 'rules', 'pictures'],
] as readonly (keyof Alike)[];

export function meanOf(pages: readonly Alike[]): Partial<Record<keyof Alike, number>> {
  return Object.fromEntries(
    kinds.flatMap((kind) => {
      const own = pages.flatMap((page) => page[kind] ?? []);
      return own.length === 0 ? [] : [[kind, own.reduce((sum, one) => sum + one, 0) / own.length]];
    }),
  );
}

/** Marks over letters, and shapes instead of letters, make no other word. */
const plain = (text: string) =>
  text.normalize('NFKC').replace(/[\p{Mn}\u0640\u00AD\u200C-\u200F]/gu, '');

/** Of a long file, so many pages say how it comes out, and none counts for more than the others together. */
const MOST = 40;
export const looksAt = (pages: number): number[] =>
  pages <= MOST
    ? Array.from({ length: pages }, (_, at) => at)
    : Array.from({ length: MOST }, (_, at) => Math.round((at * (pages - 1)) / (MOST - 1)));

export interface SeenFile {
  readonly count: number;
  /** Undefined where the file has no such page. */
  readonly pages: readonly (Seen | undefined)[];
}

/** Pages of a file. Arabic whose tables are wrong is repaired first, as the tool does it. */
export function pagesOf(bytes: Uint8Array, wanted?: readonly number[]): SeenFile {
  const document = mupdf.PDFDocument.openDocument(bytes, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  try {
    const { fonts } = planRepair(mupdf, document, () => undefined);
    if (fonts.length > 0)
      writeTables(document, fonts, ({ after: table, size }) => writeTable(table, size));
    const count = document.countPages();
    const pages = (wanted ?? looksAt(count)).map((at) => {
      if (at >= count) return undefined;
      const page = document.loadPage(at) as mupdf.PDFPage;
      try {
        return seenOf(page);
      } finally {
        page.destroy();
      }
    });
    return { count, pages };
  } finally {
    document.destroy();
  }
}

function seenOf(page: mupdf.PDFPage): Seen {
  const [left, top, right, bottom] = page.getBounds();
  const [width, height] = [right - left, bottom - top];
  const shades: Box[] = [];
  const rules: Box[] = [];
  const pictures: Box[] = [];
  const letters: (Omit<SeenWord, 'text' | 'box'> & { x: number; y: number })[] = [];
  const text = page.toStructuredText('preserve-whitespace,vectors,preserve-images');
  try {
    text.walk({
      onChar(_letter, _origin, font, size, quad, colour) {
        const xs = [quad[0], quad[2], quad[4], quad[6]];
        const ys = [quad[1], quad[3], quad[5], quad[7]];
        letters.push({
          x: (Math.min(...xs) + Math.max(...xs)) / 2,
          y: (Math.min(...ys) + Math.max(...ys)) / 2,
          size,
          isBold: font.isBold() || /bold|black|heavy/i.test(font.getName()),
          isSerif: font.isSerif() || /times|serif|georgia|cambria/i.test(font.getName()),
          colour: hex(colour),
        });
      },
      onVector([x, y, toX, toY], _flags, colour) {
        const box: Box = [x, y, toX, toY];
        // The box of a line that is drawn with a pen is twice as thick as the line.
        // Nobody sees a white one, or misses it.
        if (parts(hex(colour)).every((part) => part >= 250)) return;
        (toX - x <= 3.6 || toY - y <= 3.6 ? rules : shades).push(box);
      },
      onImageBlock(box, _transform, image) {
        image.destroy();
        if (box[2] - box[0] >= FIELD && box[3] - box[1] >= FIELD) pictures.push([...box]);
      },
    });
  } finally {
    text.destroy();
  }
  const near = Map.groupBy(letters, ({ x, y }) => fieldOf(x, y));
  const words = readPage(namedLettersOf(mupdf, page))
    .lines.flatMap(({ cells }) => cells.flat())
    .flatMap(({ text: own, box }): SeenWord[] => {
      const said = plain(own);
      if (!/[\p{L}\p{N}]/u.test(said)) return [];
      const [x, y] = middle(box);
      const [first] = Array.from(
        { length: 9 },
        (_, at) =>
          near.get(fieldOf(x + ((at % 3) - 1) * 8, y + (Math.floor(at / 3) - 1) * 8)) ?? [],
      )
        .flat()
        .toSorted((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      const { size, isBold, isSerif, colour } = first ?? {
        ...{ size: box[3] - box[1], isBold: false, isSerif: false, colour: '000000' },
      };
      return [{ text: said, box, size, isBold, isSerif, colour }];
    });
  const pixmap = page.toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
  try {
    const [stride, pixels] = [pixmap.getStride(), pixmap.getPixels()];
    const ink = inkOf(
      Math.min(width, pixmap.getWidth()),
      Math.min(height, pixmap.getHeight()),
      (x, y) => 1 - (pixels[y * stride + x] ?? 255) / 255,
    );
    return { width, height, words, shades, rules, pictures, ink };
  } finally {
    pixmap.destroy();
  }
}
const fieldOf = (x: number, y: number) =>
  `${String(Math.floor(x / 8))} ${String(Math.floor(y / 8))}`;

function hex(colour: mupdf.Color): string {
  const [red = 0, green = red, blue = red] = colour;
  return [red, green, blue]
    .map((part) =>
      Math.round(Math.min(1, Math.max(0, part)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
}
