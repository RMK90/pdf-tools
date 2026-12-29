import type * as mupdf from 'mupdf';
import { uprightLetter } from '../../../packages/pdf-core/src/text/letters.ts';
import { readPages, textOf, type Box, type Letter } from '../../../packages/reading/src/index.ts';

/** What the prototype takes from a page: letters with their look, ruled lines, and the tags of the file. */
export interface StyledLetter extends Letter {
  readonly isBold: boolean;
  readonly isItalic: boolean;
  readonly colour: string | undefined;
}

/** A tag of the file with what it holds, in the order of the file. A line of text is only a place. */
export interface Tag {
  readonly name: string;
  readonly children: readonly (Tag | Box)[];
}

export interface PageParts {
  readonly width: number;
  readonly height: number;
  readonly letters: readonly StyledLetter[];
  /** Thin boxes: the lines around the cells of a table, or under a heading. */
  readonly rules: readonly Box[];
  /** Small filled shapes: programs draw the dots of a list so, and they are no letters then. */
  readonly dots: readonly Box[];
  readonly tags: Tag | undefined;
  /** Text of headers and footers, as "furnitureOf" finds it. */
  readonly furniture: ReadonlySet<string>;
}

export const tidy = (text: string): string => text.replace(/\s+/g, ' ').trim();

const THIN = 2.5;

function lettersAndRules(page: mupdf.Page) {
  const letters: StyledLetter[] = [];
  const rules: Box[] = [];
  const dots: Box[] = [];
  let [isFirst, turn] = [true, 0];
  const looks = new Map<string, { isBold: boolean; isItalic: boolean }>();
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,vectors');
  text.walk({
    beginLine() {
      isFirst = true;
    },
    onChar(letter, origin, font, size, quad, colour) {
      const made = uprightLetter(letter, quad, origin, size, { isFirst, before: turn });
      turn = made.turn;
      isFirst = false;
      const name = font.getName();
      let look = looks.get(name);
      if (look === undefined) {
        look = {
          isBold: font.isBold() || /bold|black|heavy/i.test(name),
          isItalic: font.isItalic() || /italic|oblique/i.test(name),
        };
        looks.set(name, look);
      }
      letters.push({ ...made, ...look, colour: hex(colour) });
    },
    onVector([left, top, right, bottom], { isStroked }) {
      const [width, height] = [right - left, bottom - top];
      if (width > 1.5 && width < 8 && Math.abs(width - height) < 1)
        dots.push([left, top, right, bottom]);
      else if (right - left <= THIN || bottom - top <= THIN) rules.push([left, top, right, bottom]);
      // The four sides of a drawn box, and of a filled one: the shade of a row of a table.
      else if (isStroked || bottom - top < 80)
        rules.push(
          [left, top, right, top],
          [left, bottom, right, bottom],
          [left, top, left, bottom],
          [right, top, right, bottom],
        );
    },
  });
  text.destroy();
  return { letters, rules, dots };
}

function hex(colour: mupdf.Color): string | undefined {
  const [red = 0, green = red, blue = red] = colour;
  const all = [red, green, blue].map((part) =>
    Math.round(part * 255)
      .toString(16)
      .padStart(2, '0'),
  );
  return all.join('') === '000000' ? undefined : all.join('');
}

interface JsonBlock {
  readonly type: string;
  readonly raw?: string;
  readonly std?: string;
  readonly contents?: readonly JsonBlock[];
  readonly lines?: readonly { readonly bbox: Record<'x' | 'y' | 'w' | 'h', number> }[];
}
/** The places in the answer are whole numbers, so it is asked for in hundredths of a point. */
const FINE = 100;

/** The tags come only as JSON: the "walk" of the binding passes over them, and over the text in them. */
export function tagsOf(page: mupdf.Page): Tag | undefined {
  const text = page.toStructuredText('preserve-whitespace,ignore-actualtext,structured');
  const { blocks } = JSON.parse(text.asJSON(FINE)) as { blocks: readonly JsonBlock[] };
  text.destroy();
  const childrenOf = (all: readonly JsonBlock[]): (Tag | Box)[] =>
    all.flatMap((block): (Tag | Box)[] =>
      block.type === 'structure'
        ? [{ name: block.std ?? block.raw ?? '', children: childrenOf(block.contents ?? []) }]
        : (block.lines ?? []).map(({ bbox: { x, y, w, h } }): Box => {
            const [left, top] = [x / FINE, y / FINE];
            return [left, top, left + w / FINE, top + h / FINE];
          }),
    );
  const children = childrenOf(blocks);
  return children.some((child) => 'name' in child) ? { name: 'Page', children } : undefined;
}

/** How a line looks without its numbers, with its height on the page, so that "Page 4" is like "Page 5". */
const furnitureKey = (text: string, top: number) =>
  `${String(Math.round(top / 4))} ${tidy(text).replace(/\p{Nd}+/gu, '#')}`;

export const isFurniture = (text: string, top: number, known: ReadonlySet<string>) =>
  [top - 4, top, top + 4].some((at) => known.has(furnitureKey(text, at)));

/** Lines near the upper or lower edge that stand at the same height of a page nearby: headers and footers. */
function furnitureOf(document: mupdf.Document, page: number, height: number): Set<string> {
  const found = new Set<string>();
  for (const near of [page - 2, page - 1, page + 1, page + 2]) {
    if (near < 0 || near >= document.countPages()) continue;
    const { letters } = lettersAndRules(document.loadPage(near));
    for (const line of readPages([letters])[0]?.lines ?? []) {
      const top = Math.min(...line.cells.flat().map(({ box }) => box[1]));
      if (top < height * 0.12 || top > height * 0.88)
        found.add(furnitureKey(textOf({ lines: [line] }), top));
    }
  }
  return found;
}

/** The parts of one page, counted from 1. */
export function partsOf(document: mupdf.Document, number: number): PageParts {
  const page = document.loadPage(number - 1);
  const [left, top, right, bottom] = page.getBounds();
  const [width, height] = [right - left, bottom - top];
  return {
    width,
    height,
    ...lettersAndRules(page),
    tags: tagsOf(page),
    furniture: furnitureOf(document, number - 1, height),
  };
}
