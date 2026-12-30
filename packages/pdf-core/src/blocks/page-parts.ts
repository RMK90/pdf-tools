import type * as mupdf from 'mupdf';
import type { Box, PageParts, PlacedPicture, Shape, StyledLetter } from '@pdf-tools/reading';
import { lettersOfLine, type Drawn } from '../text/letters.ts';
import { drawnOnce } from '../text/drawn-twice.ts';
import type { FontStore } from './fonts.ts';
import type { PictureStore } from './pictures.ts';
import { tagsOf, type TagSource } from './tags.ts';

/** In points: a line around a cell, a dot of a list, the shade of a row, and the smallest picture. */
const THIN = 2.5;
const DOT = { least: 1.5, most: 8, off: 1 };
const SHADE = 80;
const PICTURE = 12;

interface Look {
  readonly isBold: boolean;
  readonly isItalic: boolean;
}

/**
 * What the reader needs of a page. The places are those of the page as it shows. With the fonts it also gives
 * what keeps the layout: the font of each letter, and every shape with its colour.
 */
export function pagePartsOf(
  page: mupdf.PDFPage,
  pictures: Pick<PictureStore, 'add'>,
  source: TagSource,
  fonts?: FontStore,
): PageParts {
  const [x, y, right, bottom] = page.getBounds();
  const [width, height] = [right - x, bottom - y];
  const bounds: mupdf.Rect = [x, y, right, bottom];
  const { letters, rules, dots, placed, shapes } = drawn(page, bounds, pictures, fonts);
  const tags = tagsOf(page, placed, source);
  return {
    width,
    height,
    letters,
    rules,
    dots,
    pictures: placed,
    ...(tags === undefined ? {} : { tags }),
    hasFields: hasFields(page),
    ...(fonts === undefined ? {} : { shapes, hasUnseenText: hasUnseenText(page, placed, bounds) }),
  };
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
  store: FontStore | undefined,
) {
  store?.beginPage();
  const lines: Drawn[][] = [];
  const looks: Pick<StyledLetter, 'isBold' | 'isItalic' | 'colour' | 'look'>[] = [];
  const rules: Box[] = [];
  const dots: Box[] = [];
  const placed: PlacedPicture[] = [];
  const shapes: Shape[] = [];
  const fonts = new Map<string, Look>();
  const lookOf = (font: mupdf.Font): Look => {
    const name = font.getName();
    const known = fonts.get(name);
    if (known !== undefined) return known;
    const look = store?.styleOf(font) ?? {
      isBold: font.isBold() || /bold|black|heavy/i.test(name),
      isItalic: font.isItalic() || /italic|oblique/i.test(name),
    };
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
      onChar(letter, [left, top], font, size, quad, colour) {
        lines.at(-1)?.push({ text: letter, quad, origin: [left, top], size });
        const look = lookOf(font);
        const own = store?.add(font, look, letter, size, quad);
        looks.push({ ...look, colour: hex(colour), ...(own === undefined ? {} : { look: own }) });
      },
      onVector([left, top, right, bottom], flags: VectorFlags, colour) {
        const { isStroked } = flags;
        const [width, height] = [right - left, bottom - top];
        if (store !== undefined)
          shapes.push({
            box: [left, top, right, bottom],
            colour: hex(colour),
            isLine: isStroked === true,
            isRectangle: flags.isRectangle === true,
            picturesBefore: placed.length,
          });
        const isDot = width > DOT.least && width < DOT.most && Math.abs(width - height) < DOT.off;
        if (isDot) dots.push([left, top, right, bottom]);
        else if (width <= THIN || height <= THIN) rules.push([left, top, right, bottom]);
        // The four sides of a drawn box, and of a filled one: the shade of a row of a table.
        else if (isStroked === true || height < SHADE)
          rules.push(
            [left, top, right, top],
            [left, bottom, right, bottom],
            [left, top, left, bottom],
            [right, top, right, bottom],
          );
      },
      onImageBlock(box, transform, image) {
        const [left, top, right, bottom] = [
          Math.max(box[0], bounds[0]),
          Math.max(box[1], bounds[1]),
          Math.min(box[2], bounds[2]),
          Math.min(box[3], bounds[3]),
        ];
        try {
          if (right - left < PICTURE || bottom - top < PICTURE) return;
          const own: Box = [left, top, right, bottom];
          // Some files draw a picture twice at the same place.
          const picture = pictures.add(image, transform, own);
          if (picture === undefined) return;
          const isTwice = placed.some(
            (other) =>
              other.picture === picture &&
              other.box.every((side, at) => Math.abs(side - (own[at] ?? 0)) < 0.5),
          );
          if (!isTwice) placed.push({ picture, box: own });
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
  return { letters: drawnOnce(letters), rules, dots, placed, shapes };
}
interface VectorFlags {
  readonly isStroked?: boolean;
  readonly isRectangle?: boolean;
}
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
