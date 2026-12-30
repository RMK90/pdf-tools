import type { Furniture, LeftOut, PageLayout, PictureBlock, Rule, Run } from '../blocks.ts';
import type { Cluster } from '../clusters.ts';
import type { Row } from '../lines.ts';
import type { Box } from '../letter.ts';
import type { LooseBlock } from './blocks.ts';
import { blockOf } from './blocks.ts';
import { round, type DrawnLine, type Ground } from './ground.ts';
import { isInk, type Line } from './lines.ts';
import { looseOf } from './loose-text.ts';
import { edgeAt, type UprightPage } from './page.ts';
import { around, boxOf, holdsBox, mostCommon, sizeKey } from './parts.ts';
import { textOfRuns } from './runs.ts';
import { pictureBlock } from './tables.ts';

/**
 * What stands at the top and at the foot of the pages: found on each page while it is read, and compared over
 * all of them at the end, so that the same one stands once and the numbers of the pages are known.
 */

type Why = Furniture['why'];

/** On one page, with places that nobody has put in order yet. */
export interface LooseFurniture {
  readonly why: Why;
  readonly blocks: readonly LooseBlock[];
  readonly box: Box;
}

/** Shares of the height of a page. A logo or a line can reach further in than a line of text. */
const ZONE = { picture: 0.25, line: 0.2 };
/** In points. */
const SAME = 2;

const areaOf = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);
const isSameBox = (one: Box, other: Box, by = SAME) =>
  one.every((side, at) => Math.abs(side - (other[at] ?? 0)) < by);

function zoneOf([, top, , bottom]: Box, height: number, share: number): Why | undefined {
  if (bottom < height * share) return 'header';
  return top > height * (1 - share) ? 'footer' : undefined;
}

export interface Drawn {
  readonly pictures: readonly (UprightPage['pictures'][number] & { readonly why: Why })[];
  readonly lines: readonly (DrawnLine & { readonly why: Why })[];
}

/** Pictures and lines that come again at the same place on a page near this one. */
export function drawnAgain(
  page: UprightPage,
  near: readonly UprightPage[],
  tables: readonly Box[],
): Drawn {
  const { height } = page.parts;
  const pictures = page.pictures.flatMap((picture) => {
    const why = zoneOf(picture.box, height, ZONE.picture);
    const isAgain = near.some((other) =>
      other.pictures.some(
        ({ own, box }) => own.picture === picture.own.picture && isSameBox(box, picture.box),
      ),
    );
    return why !== undefined && isAgain ? [{ ...picture, why }] : [];
  });
  const lines = (page.look?.ground.lines ?? []).flatMap((line) => {
    const why = zoneOf(boxOfLine(line), height, ZONE.line);
    if (why === undefined || !line.isAcross || line.to - line.from < 20) return [];
    // A table that goes on over pages begins at the same place on each.
    const isInTable = tables.some(
      ([left, top, right, bottom]) =>
        line.at > top - 3 && line.at < bottom + 3 && line.from < right && line.to > left,
    );
    const isAgain = near.some((other) =>
      other.look?.ground.lines.some(
        (own) => own.isAcross && isSameBox(boxOfLine(own), boxOfLine(line)),
      ),
    );
    return isAgain && !isInTable ? [{ ...line, why }] : [];
  });
  return { pictures, lines };
}

/**
 * What is drawn in the header and the footer of a page: nothing of the text stands between it and the edge of
 * the page. What stands at their height belongs to them, also if no other page has it.
 */
export function drawnAtEdges(
  { pictures, lines }: Drawn,
  page: UprightPage,
  edges: readonly { readonly box: Box; readonly why: Why }[],
  body: readonly Box[],
): Drawn {
  const first = Math.min(...body.map(([, top]) => top));
  const last = Math.max(...body.map(([, , , bottom]) => bottom));
  const isOut = ([, top, , bottom]: Box, why: Why) =>
    why === 'header' ? bottom < first + 1 : top > last - 1;
  const own = {
    pictures: pictures.filter(({ box, why }) => isOut(box, why)),
    lines: lines.filter((line) => isOut(boxOfLine(line), line.why)),
  };
  const known = [
    ...edges,
    ...own.pictures,
    ...own.lines.map((line) => ({ box: boxOfLine(line), why: line.why })),
  ];
  const low = Math.max(...known.filter(({ why }) => why === 'header').map(({ box }) => box[3]));
  const high = Math.min(...known.filter(({ why }) => why === 'footer').map(({ box }) => box[1]));
  const whyOf = (box: Box): Why | undefined =>
    box[3] < low + 3 && isOut(box, 'header')
      ? 'header'
      : box[1] > high - 3 && isOut(box, 'footer')
        ? 'footer'
        : undefined;
  const isSameLine = (one: DrawnLine) => (other: DrawnLine) =>
    one.at === other.at && one.from === other.from;
  /**
   * Word sets the text over the header, with its pictures: one behind the text would hide what the header says.
   * The scan that a page was read from is in no header, since its words would show twice.
   */
  const whyUnder = ({ box, stands }: UprightPage['pictures'][number]): Why | undefined => {
    const isLarge = areaOf(box) > areaOf(page.box) / 2;
    if (page.parts.hasUnseenText === true || (stands !== 'behind' && !isLarge)) return undefined;
    return edges.find((edge) => holdsBox(box, edge.box))?.why;
  };
  return {
    pictures: page.pictures.flatMap((picture) => {
      const why =
        own.pictures.find((one) => one.own === picture.own)?.why ??
        whyOf(picture.box) ??
        whyUnder(picture);
      return why === undefined ? [] : [{ ...picture, why }];
    }),
    lines: (page.look?.ground.lines ?? []).flatMap((line) => {
      if (!line.isAcross || line.to - line.from < 20) return [];
      const why = own.lines.find(isSameLine(line))?.why ?? whyOf(boxOfLine(line));
      return why === undefined ? [] : [{ ...line, why }];
    }),
  };
}

export const boxOfLine = ({ isAcross, at, from, to }: DrawnLine): Box =>
  isAcross ? [from, at, to, at] : [at, from, at, to];

export const ruleOf = (line: DrawnLine): Rule => ({
  kind: 'rule',
  box: boxOfLine(line).map(round) as unknown as Box,
  width: round(line.width),
  colour: line.colour,
  ...(line.style === undefined ? {} : { style: line.style }),
});

/**
 * Of the lines of text that come again at the edge of a page, those that are a header or a footer. A title that
 * two pages share is none: it stands close to its text, or is larger than it.
 */
export function trueEdges<T extends { readonly row: Row; readonly why: Why }>(
  known: readonly T[],
  page: UprightPage,
  timesNear: (one: T) => number,
  isDrawn: (why: Why) => boolean,
): T[] {
  const rows = new Set(known.map(({ row }) => row));
  const body = mostCommon(
    page.clusters.filter((one) => isInk(one)).map(({ size }) => sizeKey(size)),
  );
  return (['header', 'footer'] as const).flatMap((why) => {
    const own = known.filter((one) => one.why === why);
    if (own.length === 0 || own.some((one) => timesNear(one) > 1) || isDrawn(why)) return own;
    const hasNumber = own.some(({ row }) => row.flat().some(({ text }) => /\p{Nd}/u.test(text)));
    if (hasNumber) return own;
    const lineOf = (row: Row) => {
      const [first] = row.flat();
      return { baseline: first?.baseline ?? 0, size: first?.size ?? 0 };
    };
    const lines = own.map(({ row }) => lineOf(row));
    const others = page.rows.filter((row) => !rows.has(row)).map(lineOf);
    const size = Math.max(...lines.map((line) => line.size), body ?? 0);
    const gap =
      why === 'header'
        ? Math.min(...others.map(({ baseline }) => baseline)) -
          Math.max(...lines.map(({ baseline }) => baseline))
        : Math.min(...lines.map(({ baseline }) => baseline)) -
          Math.max(...others.map(({ baseline }) => baseline));
    const isTitle = lines.length === 1 && size > (body ?? size) * 1.3;
    return gap > size * 2.4 && !isTitle ? own : [];
  });
}

function furnitureOf(
  why: Why,
  lines: readonly Line[],
  pictures: readonly PictureBlock[],
  rules: readonly Rule[],
  fillAt: (box: Box) => string | undefined,
): LooseFurniture | undefined {
  const texts = lines.flatMap((line): { top: number; box: Box; block: LooseBlock }[] => {
    const block = blockOf({ kind: 'text', lines: [line], isFull: false, says: 'paragraph' });
    if (block?.kind !== 'paragraph') return [];
    const loose = looseOf(block);
    const fill = fillAt(line.box);
    const layout =
      loose === undefined ? undefined : { ...loose, ...(fill === undefined ? {} : { fill }) };
    return [
      {
        top: line.box[1],
        box: line.box,
        block: { ...block, ...(layout === undefined ? {} : { layout }) },
      },
    ];
  });
  const isUnder = (box: Box) => texts.some((own) => holdsBox(box, own.box));
  const isBeside = ([, top, , bottom]: Box) =>
    texts.some(({ box }) => (box[1] + box[3]) / 2 > top && (box[1] + box[3]) / 2 < bottom);
  const all = [
    ...texts,
    ...pictures.map((block, layer) => ({
      top: block.box[1],
      box: block.box,
      block: {
        ...block,
        layer,
        stands:
          block.stands ??
          (isUnder(block.box)
            ? ('behind' as const)
            : isBeside(block.box)
              ? ('beside' as const)
              : ('line' as const)),
      },
    })),
    ...rules.map((block) => ({ top: block.box[1], box: block.box, block })),
  ].toSorted((a, b) => a.top - b.top);
  if (all.length === 0) return undefined;
  // What lies behind can reach over the whole page.
  const front = all.filter(({ block }) => block.kind !== 'picture' || block.stands !== 'behind');
  return {
    why,
    blocks: all.map(({ block }) => block),
    box: around((front.length > 0 ? front : all).map(({ box }) => box)),
  };
}

/** What stands in the header and the footer of a page: lines of text, and what is drawn there. */
export function furnitureHere(
  ground: Ground,
  lines: readonly { readonly line: Line; readonly why: LeftOut['why'] }[],
  drawn: Drawn,
): PageFurniture {
  ground.use((line) => drawn.lines.some((one) => one.at === line.at && one.from === line.from));
  const [header, footer] = (['header', 'footer'] as const).map((why) =>
    furnitureOf(
      why,
      lines.flatMap((one) => (one.why === why ? [one.line] : [])),
      drawn.pictures
        .filter((one) => one.why === why)
        .map(({ own, stands }) => ({
          ...pictureBlock(own),
          ...(stands === undefined ? {} : { stands }),
        })),
      drawn.lines.filter((one) => one.why === why).map(ruleOf),
      (area) => ground.fillAt(area),
    ),
  );
  return {
    ...(header === undefined ? {} : { header }),
    ...(footer === undefined ? {} : { footer }),
  };
}

/** The lines of text that a header or a footer has, and all others. */
export function edgesAndBody(
  { rows, box }: UprightPage,
  edge: readonly { readonly row: Row; readonly why: LeftOut['why'] }[],
  artifacts: readonly Cluster[],
) {
  const known = new Map(edge.map(({ row, why }) => [row, why]));
  const aside = new Set(artifacts.map(({ letter }) => letter));
  const edges: { box: Box; why: 'header' | 'footer' }[] = [];
  const body: Box[] = [];
  for (const row of rows) {
    const inked = row.flat().filter(isInk);
    if (inked.length === 0) continue;
    const own = around(inked.map(boxOf));
    const isAside = inked.every(({ letter }) => aside.has(letter));
    const why = known.get(row) ?? (isAside ? edgeAt(own[1], box) : undefined);
    if (why === 'header' || why === 'footer') edges.push({ box: own, why });
    else body.push(own);
  }
  return [edges, body] as const;
}

/* ---- Over all pages ---- */

interface Token {
  readonly from: number;
  readonly to: number;
  readonly value: number;
  readonly style: NonNullable<PageLayout['number']>['style'];
}

const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 } as const;
function romanValue(text: string): number {
  const values = Array.from(text.toLowerCase(), (sign) => ROMAN[sign as keyof typeof ROMAN]);
  return values.reduce<number>(
    (sum, value, at) => sum + (value < (values[at + 1] ?? 0) ? -value : value),
    0,
  );
}

function tokensIn(text: string): Token[] {
  const numbers = [...text.matchAll(/\p{Nd}+/gu)].map((match): Token => {
    const digits = Array.from(match[0], (digit) => (digit.codePointAt(0) ?? 0) & 0xf);
    const isArabic = /[\u0660-\u0669\u06F0-\u06F9]/.test(match[0]);
    // ٠ ends in 0 in its code as "0" does, and so on up to nine.
    return {
      from: match.index,
      to: match.index + match[0].length,
      value: Number(digits.join('')),
      style: isArabic ? 'arabic-indic' : 'decimal',
    };
  });
  const romans = [...text.matchAll(/(?<![\p{L}\p{N}])[ivxlc]+(?![\p{L}\p{N}])/giu)].flatMap(
    (match): Token[] => {
      const [own] = match;
      if (own !== own.toLowerCase() && own !== own.toUpperCase()) return [];
      return [
        {
          from: match.index,
          to: match.index + own.length,
          value: romanValue(own),
          style: own === own.toLowerCase() ? 'i' : 'I',
        },
      ];
    },
  );
  return [...numbers, ...romans].toSorted((a, b) => a.from - b.from);
}
const keyOf = (text: string) =>
  text
    .replace(/\p{Nd}+/gu, '#')
    .replace(/(?<![\p{L}\p{N}])[ivxlc]+(?![\p{L}\p{N}])/giu, '#')
    .replace(/\s+/g, ' ');

type Field = NonNullable<Run['field']>;
/** Between the number of a page and how many there are, in the languages of the site and with a stroke. */
const OF = /^\s*(?:\/|\||of|von|de|di|sur|da|من)\s*$/iu;

export interface PageFurniture {
  readonly header?: LooseFurniture;
  readonly footer?: LooseFurniture;
}

/** Marks the numbers of the pages, and says what each page calls itself. */
export function withFields(pages: readonly PageFurniture[]): {
  readonly pages: readonly PageFurniture[];
  readonly numbers: readonly PageLayout['number'][];
} {
  const numbers: PageLayout['number'][] = pages.map(() => undefined);
  const textsOf = (own: PageFurniture | undefined) =>
    [own?.header, own?.footer].flatMap((one) =>
      (one?.blocks ?? []).flatMap((block) =>
        block.kind === 'paragraph' ? [textOfRuns(block.runs)] : [],
      ),
    );
  const known = pages.map((own) =>
    textsOf(own).map((text) => ({ text, key: keyOf(text), tokens: tokensIn(text) })),
  );
  const mark = (text: string, page: number): Map<Token, Field> => {
    const [key, tokens] = [keyOf(text), tokensIn(text)];
    const found = new Map<Token, Field>();
    for (const [nth, token] of tokens.entries()) {
      const goesUp = [-1, 1, -2, 2].some((by) =>
        known[page + by]?.some((other) => {
          const own = other.key === key ? other.tokens[nth] : undefined;
          return own !== undefined && own.style === token.style && own.value - token.value === by;
        }),
      );
      const [before, after] = [tokens[nth - 1], tokens[nth + 1]];
      const isOf = (one: Token | undefined, other: Token | undefined) =>
        one !== undefined && other !== undefined && OF.test(text.slice(one.to, other.from));
      if (
        goesUp ||
        (isOf(token, after) && token.value === page + 1 && after?.value === pages.length)
      )
        found.set(token, 'page');
      else if (
        isOf(before, token) &&
        token.value === pages.length &&
        before !== undefined &&
        found.get(before) === 'page'
      )
        found.set(token, 'pages');
    }
    return found;
  };
  const marked = pages.map((own, page): PageFurniture => {
    const one = (furniture: LooseFurniture | undefined): LooseFurniture | undefined =>
      furniture === undefined
        ? undefined
        : {
            ...furniture,
            blocks: furniture.blocks.map((block) => {
              if (block.kind !== 'paragraph') return block;
              const fields = mark(textOfRuns(block.runs), page);
              for (const [token, field] of fields) {
                const { value, style } = token;
                if (field === 'page') numbers[page] ??= { value, style };
                // Another number that goes up with the pages, such as one that counts from the chapter.
                if (field === 'page' && numbers[page]?.value !== value) fields.delete(token);
              }
              return fields.size === 0 ? block : { ...block, runs: parted(block.runs, fields) };
            }),
          };
    const [header, footer] = [one(own.header), one(own.footer)];
    return {
      ...(header === undefined ? {} : { header }),
      ...(footer === undefined ? {} : { footer }),
    };
  });
  return { pages: marked, numbers };
}

/** A number that is counted anew becomes a run of its own. */
function parted(runs: readonly Run[], fields: ReadonlyMap<Token, Field>): Run[] {
  let at = 0;
  return runs.flatMap((run) => {
    const start = at;
    at += run.text.length;
    const out: Run[] = [];
    let from = start;
    for (const [token, field] of fields) {
      if (token.from < start || token.to > at) continue;
      if (token.from > from)
        out.push({ ...run, text: run.text.slice(from - start, token.from - start) });
      out.push({ ...run, text: run.text.slice(token.from - start, token.to - start), field });
      from = token.to;
    }
    if (from < at) out.push({ ...run, text: run.text.slice(from - start) });
    return out;
  });
}

/** Whether two pages have the same one: the numbers that are counted anew may differ, and nothing else. */
export function isSameFurniture(one: Furniture, other: Furniture): boolean {
  if (one.why !== other.why || one.blocks.length !== other.blocks.length) return false;
  return one.blocks.every((block, at) => {
    const own = other.blocks[at];
    if (own === undefined || own.kind !== block.kind) return false;
    if (block.kind === 'picture')
      return (
        own.kind === 'picture' && own.picture === block.picture && isSameBox(own.box, block.box)
      );
    if (block.kind === 'rule')
      return own.kind === 'rule' && own.colour === block.colour && isSameBox(own.box, block.box);
    if (block.kind !== 'paragraph' || own.kind !== 'paragraph') return false;
    const said = (runs: readonly Run[]) =>
      runs
        .map(({ text, field, size, isBold }) => `${field ?? text}|${String(size)}${String(isBold)}`)
        .join('\n');
    return (
      block.align === own.align &&
      said(block.runs) === said(own.runs) &&
      Math.abs((block.layout?.box[1] ?? 0) - (own.layout?.box[1] ?? 0)) < SAME
    );
  });
}
