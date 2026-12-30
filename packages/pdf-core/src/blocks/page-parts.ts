import type * as mupdf from 'mupdf';
import type { Box, PageParts, PlacedPicture, StyledLetter } from '@pdf-tools/reading';
import { lettersOfLine, type Drawn } from '../text/letters.ts';
import { drawnOnce } from '../text/drawn-twice.ts';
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

/** What the reader needs of a page. The places are those of the page as it shows. */
export function pagePartsOf(
  page: mupdf.PDFPage,
  pictures: Pick<PictureStore, 'add'>,
  source: TagSource,
): PageParts {
  const [x, y, right, bottom] = page.getBounds();
  const [width, height] = [right - x, bottom - y];
  const { letters, rules, dots, placed } = drawn(page, [x, y, right, bottom], pictures);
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
  };
}

export function hasFields(page: mupdf.PDFPage): boolean {
  const widgets = page.getWidgets();
  for (const widget of widgets) widget.destroy();
  return widgets.length > 0;
}

function drawn(page: mupdf.PDFPage, bounds: mupdf.Rect, pictures: Pick<PictureStore, 'add'>) {
  const lines: Drawn[][] = [];
  const looks: (Look & { readonly colour: string })[] = [];
  const rules: Box[] = [];
  const dots: Box[] = [];
  const placed: PlacedPicture[] = [];
  const fonts = new Map<string, Look>();
  const lookOf = (font: mupdf.Font): Look => {
    const name = font.getName();
    const known = fonts.get(name);
    if (known !== undefined) return known;
    const look = {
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
        looks.push({ ...lookOf(font), colour: hex(colour) });
      },
      onVector([left, top, right, bottom], { isStroked }: { readonly isStroked?: boolean }) {
        const [width, height] = [right - left, bottom - top];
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
  return { letters: drawnOnce(letters), rules, dots, placed };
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
