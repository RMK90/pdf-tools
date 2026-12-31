import type * as mupdf from 'mupdf';
import type {
  Box,
  LayoutReader,
  PageParts,
  PlacedPicture,
  Shape,
  StyledLetter,
} from '@pdf-tools/reading';
import { lettersOfLine, type Drawn } from '../text/letters.ts';
import { drawnOnce } from '../text/drawn-twice.ts';
import { both, type AsDrawn, type SeenPicture } from './as-drawn.ts';
import type { FontStore } from './fonts.ts';
import type { PictureStore } from './pictures.ts';
import type { DrawingStore } from './drawings.ts';
import { tagsOf, type TagSource } from './tags.ts';

/** In points: a line around a cell, a dot of a list, the shade of a row, and the smallest picture. */
const THIN = 2.5;
const DOT = { least: 1.5, most: 8, off: 1 };
const SHADE = 80;
const PICTURE = 12;

interface Look {
  readonly isBold: boolean;
  readonly isItalic: boolean;
  /** Only with the layout: a font for formulas. */
  readonly isMath?: boolean;
}

/**
 * The letters of formulas have numbers above FFFF. Word can write only the lower half of them into a PDF, which
 * says a letter of Korean, and no font for formulas has those.
 */
const mathLetter = (letter: string): string => {
  const code = letter.codePointAt(0) ?? 0;
  return code >= 0xd400 && code <= 0xd7ff ? String.fromCodePoint(0x10000 + code) : letter;
};

/**
 * What the reader needs of a page. The places are those of the page as it shows. With the fonts it also gives
 * what keeps the layout: the font of each letter, and every shape with its colour.
 */
export function pagePartsOf(
  page: mupdf.PDFPage,
  pictures: Pick<PictureStore, 'add'>,
  source: TagSource,
  layout?: LayoutParts,
): PageParts {
  const [x, y, right, bottom] = page.getBounds();
  const [width, height] = [right - x, bottom - y];
  const bounds: mupdf.Rect = [x, y, right, bottom];
  const { letters, vectors, placed } = drawn(page, bounds, pictures, layout);
  const tags = tagsOf(page, placed, source);
  const own = { width, height, letters, pictures: placed };
  const taken = new Set<number>();
  let looks: Partial<PageParts> = {};
  if (layout !== undefined) {
    const { drawingsOn, store } = layout;
    const shapes = vectors.map(({ shape }) => shape);
    const found = drawingsOn({ ...own, shapes });
    for (const at of found.taken) taken.add(at);
    looks = {
      shapes: shapes.filter((_, at) => !taken.has(at)),
      drawings:
        store?.add(
          page,
          found.drawings,
          [x, y],
          vectors.flatMap(({ rules, listed }, at) =>
            taken.has(at) || rules.length !== 1 ? [] : [listed],
          ),
        ) ?? [],
      hasUnseenText: hasUnseenText(page, placed, bounds),
    };
  }
  const kept = vectors.filter((_, at) => !taken.has(at));
  return {
    ...own,
    rules: kept.flatMap(({ rules }) => rules),
    dots: kept.flatMap(({ dot }) => (dot === undefined ? [] : [dot])),
    ...(tags === undefined ? {} : { tags }),
    hasFields: hasFields(page),
    ...looks,
  };
}

/** What a page needs to be read with its layout. */
export interface LayoutParts {
  readonly fonts: FontStore;
  readonly drawingsOn: LayoutReader['drawingsOn'];
  readonly asDrawn: (page: mupdf.PDFPage) => AsDrawn;
  /** Undefined for whoever wants no pictures. */
  readonly store: DrawingStore | undefined;
}

/** Letters that are not drawn: the text layer over a scan. Looked for only where a picture covers the page. */
function hasUnseenText(
  page: mupdf.PDFPage,
  pictures: readonly PlacedPicture[],
  bounds: mupdf.Rect,
): boolean {
  const area = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);
  if (!pictures.some(({ box }) => area(box) > area(bounds) * 0.4)) return false;
  const own = page.getObject();
  const contents = own.get('Contents');
  const parts = contents.isArray()
    ? Array.from({ length: contents.length }, (_, at) => contents.get(at))
    : [contents];
  const forms = own.getInheritable('Resources').get('XObject');
  if (forms.isDictionary())
    forms.forEach((form) => {
      if (form.isStream() && form.get('Subtype').asName() === 'Form') parts.push(form);
    });
  return parts.some((part) => part.isStream() && UNSEEN.test(part.readStream().asString()));
}
const UNSEEN = /(?:^|\s)3\s+Tr\b/;

export function hasFields(page: mupdf.PDFPage): boolean {
  const widgets = page.getWidgets();
  for (const widget of widgets) widget.destroy();
  return widgets.length > 0;
}

function drawn(
  page: mupdf.PDFPage,
  bounds: mupdf.Rect,
  pictures: Pick<PictureStore, 'add'>,
  layout: LayoutParts | undefined,
) {
  const store = layout?.fonts;
  store?.beginPage();
  const seen = layout?.asDrawn(page);
  const covered = [...(seen?.covered ?? [])];
  /** Of the pictures that were looked for already. */
  let count = 0;
  const lines: Drawn[][] = [];
  const looks: Pick<StyledLetter, 'isBold' | 'isItalic' | 'colour' | 'look'>[] = [];
  const vectors: Vector[] = [];
  const placed: PlacedPicture[] = [];
  const fonts = new Map<string, Look>();
  const lookOf = (font: mupdf.Font): Look => {
    const name = font.getName();
    const known = fonts.get(name);
    if (known !== undefined) return known;
    const look: Look =
      store === undefined
        ? {
            isBold: font.isBold() || /bold|black|heavy/i.test(name),
            isItalic: font.isItalic() || /italic|oblique/i.test(name),
          }
        : { ...store.styleOf(font), isMath: /math/i.test(name) };
    fonts.set(name, look);
    return look;
  };
  const text = page.toStructuredText(
    'preserve-whitespace,ignore-actualtext,vectors,preserve-images',
  );
  try {
    text.walk({
      beginLine() {
        lines.push([]);
      },
      onChar(named, [left, top], font, size, quad, colour) {
        const look = lookOf(font);
        const line = lines.at(-1);
        const letter = look.isMath === true ? mathLetter(named) : named;
        // Named again for the same sign of the page.
        const [x0, y0, x1, y1] = quad;
        const isAgain = letter !== named && Math.hypot(x1 - x0, y1 - y0) < 0.01 * size;
        if (isAgain && line?.at(-1)?.text === letter) return;
        line?.push({ text: letter, quad, origin: [left, top], size });
        const own = store?.add(font, look, letter, size, quad);
        const { isBold, isItalic } = look;
        looks.push({
          ...{ isBold, isItalic },
          colour: hex(colour),
          ...(own === undefined ? {} : { look: own }),
        });
      },
      onVector(listed, flags: VectorFlags, colour) {
        // Another line can stand at the same place later, so each is left out once.
        const under = covered.findIndex((box) => isSameBox(box, listed));
        if (flags.isStroked === true && under >= 0) {
          covered.splice(under, 1);
          return;
        }
        const thick =
          flags.isStroked === true
            ? seen?.thick.find(({ box }) => isSameBox(box, listed))
            : undefined;
        const [left, top, right, bottom] = thick?.line ?? listed;
        const isStroked = flags.isStroked === true && thick === undefined;
        const [width, height] = [right - left, bottom - top];
        const style = isStroked
          ? seen?.broken.find(({ box }) => isSameBox(box, listed))?.style
          : undefined;
        const shape: Shape = {
          box: [left, top, right, bottom],
          colour: hex(colour),
          isLine: isStroked,
          isRectangle: flags.isRectangle === true || thick !== undefined,
          picturesBefore: placed.length,
          ...(style === undefined ? {} : { style }),
        };
        const isDot = width > DOT.least && width < DOT.most && Math.abs(width - height) < DOT.off;
        if (isDot) vectors.push({ shape, listed, rules: [], dot: shape.box });
        else if (width <= THIN || height <= THIN)
          vectors.push({ shape, listed, rules: [shape.box] });
        // The four sides of a drawn box, and of a filled one: the shade of a row of a table.
        else if (isStroked || height < SHADE)
          vectors.push({
            ...{ shape, listed },
            rules: [
              [left, top, right, top],
              [left, bottom, right, bottom],
              [left, top, left, bottom],
              [right, top, right, bottom],
            ],
          });
        else vectors.push({ shape, listed, rules: [] });
      },
      onImageBlock(whole, transform, image) {
        const at = seen?.pictures.findIndex((one, nth) => nth >= count && isListedAs(one, whole));
        const own = at === undefined ? undefined : seen?.pictures[at];
        if (at !== undefined && at >= 0) count = at + 1;
        if (own?.isMask === true) {
          image.destroy();
          return;
        }
        const box = own?.seen ?? whole;
        if (own?.isShade === true) {
          const shape = {
            ...{ box, colour: colourOf(image), isLine: false, isRectangle: !own.isCutOut },
            picturesBefore: placed.length,
          };
          image.destroy();
          vectors.push({ shape, listed: whole, rules: [] });
          return;
        }
        const [left, top, right, bottom] = [
          Math.max(box[0], bounds[0]),
          Math.max(box[1], bounds[1]),
          Math.min(box[2], bounds[2]),
          Math.min(box[3], bounds[3]),
        ];
        try {
          if (right - left < PICTURE || bottom - top < PICTURE) return;
          const place: Box = [left, top, right, bottom];
          // Some files draw a picture twice at the same place.
          const isUnder = (other: Box) => {
            const [from, start, to, end] = both(other, place);
            return to - from > PICTURE && end - start > PICTURE;
          };
          const isOver =
            placed.some((other) => isUnder(other.box)) ||
            vectors.some(
              ({ shape }) => !shape.isLine && !isNearlyWhite(shape.colour) && isUnder(shape.box),
            );
          const picture =
            own?.isCutOut === true && layout?.store !== undefined
              ? layout.store.cutOut(page, own.nth, place, isOver)
              : pictures.add(image, transform, place);
          if (picture === undefined) return;
          const isTwice = placed.some(
            (other) =>
              other.picture === picture &&
              other.box.every((side, at) => Math.abs(side - (place[at] ?? 0)) < 0.5),
          );
          if (!isTwice) placed.push({ picture, box: place });
        } finally {
          image.destroy();
        }
      },
    });
  } finally {
    text.destroy();
  }
  const letters = lines
    .flatMap(lettersOfLine)
    .map((letter, at): StyledLetter => ({ ...letter, ...(looks[at] ?? PLAIN) }));
  return { letters: drawnOnce(letters), vectors, placed };
}
/** Something drawn, with the lines or the dot that it is for the reader of tables and lists. */
interface Vector {
  readonly shape: Shape;
  /** Its box as the engine names it. */
  readonly listed: Box;
  readonly rules: readonly Box[];
  readonly dot?: Box;
}
/** In the middle of a picture. */
function colourOf(image: mupdf.Image): string {
  const pixmap = image.toPixmap();
  try {
    const [by, pixels] = [pixmap.getNumberOfComponents() + pixmap.getAlpha(), pixmap.getPixels()];
    const at =
      Math.floor(pixmap.getHeight() / 2) * pixmap.getStride() +
      Math.floor(pixmap.getWidth() / 2) * by;
    const [red = 0, green = red, blue = green] = pixels.slice(at, at + Math.min(3, by));
    return hex([red / 255, green / 255, blue / 255]);
  } finally {
    pixmap.destroy();
  }
}

/** The list gives a picture as far as it is cut, and what is in a group to the next whole point. */
const isListedAs = ({ box, seen, isShade, isMask }: SeenPicture, listed: Box) =>
  isSameBox(box, listed) ||
  isSameBox(seen, listed, isShade === true || isMask === true ? GROUP : undefined);
const GROUP = 2.1;

const isSameBox = (one: Box, other: Box, off = 0.2) =>
  one.every((side, at) => Math.abs(side - (other[at] ?? 0)) < off);

interface VectorFlags {
  readonly isStroked?: boolean;
  readonly isRectangle?: boolean;
}
const isNearlyWhite = (colour: string) => /^(?:f[a-f\d]){3}$/.test(colour);
const PLAIN = { isBold: false, isItalic: false, colour: '000000' };

function hex(colour: mupdf.Color): string {
  const [first = 0, second = first, third = first, black] = colour;
  // The engine gives red, green and blue. Older files can still have four colours of ink.
  const parts =
    black === undefined
      ? [first, second, third]
      : [first, second, third].map((ink) => (1 - ink) * (1 - black));
  return parts
    .map((part) =>
      Math.round(Math.min(1, Math.max(0, part)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
}
