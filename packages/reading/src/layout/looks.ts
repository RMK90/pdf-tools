import type { PictureBlock, Rule, Section, Table } from '../blocks.ts';
import type { Direction } from '../direction.ts';
import type { Box } from '../letter.ts';
import type { Row } from '../lines.ts';
import type { LooseBlock } from './blocks.ts';
import { ruleOf } from './furniture.ts';
import { isInk } from './lines.ts';
import { round, type DrawnLine, type Ground } from './ground.ts';
import { looseOf, textsIn } from './loose-text.ts';
import type { LooseSection } from './page.ts';
import { withTableLook } from './table-look.ts';

/** In points: a line that parts something, and a bar that is a thick one. */
const LONG = 30;
const BAR = 14;
/** And one that a word stands on. */
const LABEL = 24;
const UPRIGHT = 6;
/** The net of a map or of a chart has more lines than any form. */
const MOST_RULES = 150;

/**
 * What the blocks of a page look like: shades and lines of tables, the shade behind a text, how pictures
 * stand to the text, and the lines that are drawn by themselves.
 */
export function withLooks(
  sections: readonly LooseSection[],
  ground: Ground,
  {
    page,
    direction,
    behind,
    layerOf,
  }: {
    readonly page: Box;
    readonly direction: Direction;
    readonly behind: readonly PictureBlock[];
    readonly layerOf: (block: PictureBlock) => Pick<PictureBlock, 'layer'>;
  },
): LooseSection[] {
  const texts = sections.flatMap(({ blocks }) => blocks.flatMap(linesIn));
  const looked = sections.map((section) => ({
    ...section,
    blocks: section.blocks.flatMap((block): LooseBlock[] => {
      if (block.kind === 'picture')
        return [{ ...block, ...layerOf(block), stands: standsIn(block.box, texts) }];
      if (block.kind !== 'table') return [withFill(block, ground, page)];
      const table = withTableLook(block, ground);
      if (!isFrameless(table)) return [table];
      return table.rows
        .flat()
        .flatMap(({ blocks }) => blocks.map((own) => withFill(own, ground, page)));
    }),
  }));
  const shaded = looked.flatMap(({ blocks }) =>
    blocks.flatMap((block) => (hasShade(block) ? linesIn(block) : [])),
  );
  const lines = [...rulesIn(ground), ...barsIn(ground, texts), ...uprightBarsIn(ground, texts)];
  const rules = [...lines, ...barsUnderWords(ground, texts, shaded)].map(ruleOf);
  const first: Omit<Section, 'blocks'> = { columns: 1, direction };
  const all: LooseSection[] = looked.length === 0 ? [{ ...first, blocks: [] }] : looked;
  if (lines.length <= MOST_RULES)
    for (const rule of rules) {
      const [, top, , bottom] = rule.box;
      if (bottom > page[1] && top < page[3]) insertRule(all, rule);
    }
  return all
    .map((section, at) =>
      at === 0 ? { ...section, blocks: [...behind, ...section.blocks] } : section,
    )
    .filter(({ blocks }) => blocks.length > 0);
}

/** One column without lines or shade: such a table only says that its texts belong together. */
const isFrameless = ({ rows }: Table): boolean =>
  rows.every(
    (cells) =>
      cells.length <= 1 &&
      cells.every(
        ({ look }) =>
          look?.fill === undefined &&
          Object.values(look?.borders ?? {}).every((own) => own === undefined),
      ),
  );

/** The places of the lines of a block. */
function linesIn(block: LooseBlock): Box[] {
  const layouts =
    block.kind === 'item'
      ? [block]
      : block.kind === 'table'
        ? block.rows.flatMap((cells) => cells.flatMap(({ blocks }) => textsIn(blocks)))
        : textsIn([block]);
  return layouts.flatMap((own) =>
    (looseOf(own)?.spans ?? []).map(({ left, right, baseline, size }): Box => [
      left,
      baseline - size * 0.7,
      right,
      baseline,
    ]),
  );
}

function withFill(block: LooseBlock, ground: Ground, page: Box): LooseBlock {
  if (block.kind !== 'paragraph' && block.kind !== 'heading' && block.kind !== 'item') return block;
  const loose = looseOf(block);
  const under = loose === undefined ? undefined : ground.fillAt(loose.box);
  // The colour of the whole page is no shade of a text, unless the text cannot be read without it.
  const isWholePage =
    loose !== undefined &&
    areaOf(ground.shadeUnder(loose.box)?.box ?? [0, 0, 0, 0]) > areaOf(page) * 0.5;
  const letters = block.runs[0]?.colour ?? '000000';
  const fill =
    under !== undefined && isWholePage && lightOf(letters) <= lightOf(under) ? undefined : under;
  return loose === undefined || fill === undefined
    ? block
    : { ...block, layout: { ...loose, fill } };
}

const areaOf = ([left, top, right, bottom]: Box) => (right - left) * (bottom - top);
/** From 0 for black to 1 for white, as the eye sees it. */
const lightOf = (colour: string) =>
  [0.3, 0.59, 0.11].reduce(
    (sum, share, at) => sum + (share * Number.parseInt(colour.slice(at * 2, at * 2 + 2), 16)) / 255,
    0,
  );

/** In sizes of the letters: so far a line runs on, on both sides of an edge. */
const OVER_EDGE = 1.5;

/**
 * Whether a line runs over the side of a picture. Text at the side of a picture ends before it, so this one was
 * drawn first and takes no room. A picture often has white at its sides, which a line may touch.
 */
export function isUnderLines([left, top, right, bottom]: Box, rows: readonly Row[]): boolean {
  return rows.some((parts) =>
    parts.some((part) => {
      const inked = part.filter(isInk);
      const [first, last] = [inked[0], inked.at(-1)];
      if (first === undefined || last === undefined) return false;
      const middle = first.baseline - first.size * 0.35;
      if (middle < top || middle > bottom) return false;
      const least = first.size * OVER_EDGE;
      return [left, right].some((side) => first.left < side - least && last.right > side + least);
    }),
  );
}

function standsIn(
  [left, top, right, bottom]: Box,
  texts: readonly Box[],
): 'line' | 'beside' | 'behind' {
  let isBeside = false;
  for (const [from, above, to, below] of texts) {
    const [x, y] = [(from + to) / 2, (above + below) / 2];
    if (y < top || y > bottom) continue;
    if (x > left && x < right) return 'behind';
    isBeside = true;
  }
  return isBeside ? 'beside' : 'line';
}

/** Lines that belong to nothing else. Pieces of one line are one. */
function rulesIn(ground: Ground): DrawnLine[] {
  // A shade with a frame of its own colour is only a little larger.
  const isFrame = ({ isAcross, at, from, to, colour }: DrawnLine) =>
    ground.fills.some(({ box, colour: own }) => {
      const [low, high] = isAcross ? [box[1], box[3]] : [box[0], box[2]];
      const [start, end] = isAcross ? [box[0], box[2]] : [box[1], box[3]];
      return (
        own === colour &&
        Math.min(Math.abs(at - low), Math.abs(at - high)) < 1.5 &&
        from > start - 2 &&
        to < end + 2
      );
    });
  const lines = ground.unused.filter((line) => !isFrame(line));
  const all = lines.toSorted((a, b) => a.at - b.at || a.from - b.from);
  const out: DrawnLine[] = [];
  for (const line of all) {
    const at = out.findLastIndex(
      (one) =>
        one.isAcross === line.isAcross &&
        Math.abs(one.at - line.at) < 0.6 &&
        one.colour === line.colour &&
        line.from <= one.to + 3 &&
        line.to >= one.from - 3,
    );
    const last = out[at];
    if (last === undefined) out.push(line);
    else
      out[at] = { ...last, from: Math.min(last.from, line.from), to: Math.max(last.to, line.to) };
  }
  return out.filter(({ isAcross, from, to }) => to - from >= (isAcross ? LONG : LONG / 2));
}

/** A thick line that stands upright beside a text. It can have a piece for each line of that. */
function uprightBarsIn(ground: Ground, texts: readonly Box[]): DrawnLine[] {
  const out: DrawnLine[] = [];
  const slim = ground.fills.filter(
    ({ box, colour }) => box[2] - box[0] <= UPRIGHT && box[3] > box[1] && colour !== 'ffffff',
  );
  for (const { box, colour } of slim.toSorted((a, b) => a.box[1] - b.box[1])) {
    const [left, top, right, bottom] = box;
    const [at, width] = [(left + right) / 2, round(right - left)];
    const nth = out.findLastIndex(
      (one) =>
        Math.abs(one.at - at) < 0.6 &&
        Math.abs(one.width - width) < 0.6 &&
        one.colour === colour &&
        top <= one.to + 3,
    );
    const last = out[nth];
    if (last === undefined) out.push({ isAcross: false, at, from: top, to: bottom, width, colour });
    else out[nth] = { ...last, to: Math.max(last.to, bottom) };
  }
  return out.filter(({ at, from, to, width }) => {
    const box: Box = [at - width / 2, from, at + width / 2, to];
    const hasText = texts.some(
      ([left, above, right, below]) =>
        left < box[2] && right > box[0] && (above + below) / 2 > from && (above + below) / 2 < to,
    );
    return to - from >= Math.max(LONG / 2, width * 4) && !hasText && !ground.isInTable(box);
  });
}

/** A low shade without any letter on it is a thick line. */
function barsIn(ground: Ground, texts: readonly Box[]): DrawnLine[] {
  return ground.fills.flatMap(({ box: [left, top, right, bottom], colour }): DrawnLine[] => {
    const height = bottom - top;
    if (height > BAR || right - left < Math.max(LONG, height * 8) || colour === 'ffffff') return [];
    const hasText = texts.some(
      ([from, above, to, below]) =>
        from < right &&
        to > left &&
        (above + below) / 2 > top - 1 &&
        (above + below) / 2 < bottom + 1,
    );
    if (hasText || ground.isInTable([left, top, right, bottom])) return [];
    return [
      {
        isAcross: true,
        at: (top + bottom) / 2,
        from: left,
        to: right,
        width: round(height),
        colour,
      },
    ];
  });
}

const hasShade = (block: LooseBlock): boolean =>
  (block.kind === 'paragraph' || block.kind === 'heading' || block.kind === 'item') &&
  looseOf(block)?.fill !== undefined;

/**
 * A bar behind the first words of a line, as "Part I" of a form has it. In Word a text has one shade over its whole
 * width, so this one is drawn. What stands behind most of a text is its shade ("withFill").
 */
function barsUnderWords(
  ground: Ground,
  texts: readonly Box[],
  shaded: readonly Box[],
): DrawnLine[] {
  const isOn = ([left, top, right, bottom]: Box, box: Box) => {
    const wide = Math.min(right, box[2]) - Math.max(left, box[0]);
    const middle = (top + bottom) / 2;
    return wide > 1 && middle > box[1] && middle < box[3];
  };
  return ground.fills.flatMap(({ box, colour, covers }): DrawnLine[] => {
    const [left, top, right, bottom] = box;
    const height = bottom - top;
    if (height > LABEL || right - left < height || colour === 'ffffff') return [];
    if (covers.length > 0 || ground.isInTable(box) || shaded.some((own) => isOn(own, box)))
      return [];
    const on = texts.filter((own) => isOn(own, box));
    // One line, whose letters all fit on the bar.
    if (on.length !== 1 || !on.every((own) => own[1] > top - 1 && own[3] < bottom + 1)) return [];
    const at = (top + bottom) / 2;
    return [{ isAcross: true, at, from: left, to: right, width: round(height), colour }];
  });
}

/** Before the text that it stands beside: the nearest one, and the first of those that are as near. */
function insertBeside(sections: LooseSection[], rule: Rule): boolean {
  const [left, top, right, bottom] = rule.box;
  let best: { readonly nth: number; readonly at: number; readonly far: number } | undefined;
  for (const [nth, { blocks }] of sections.entries())
    for (const [at, block] of blocks.entries()) {
      const box = block.kind === 'rule' ? undefined : placeOf(block);
      if (box === undefined || box[1] > bottom - 2 || box[3] < top + 2) continue;
      const far = Math.max(0, box[0] - right, left - box[2]);
      if (best === undefined || far < best.far - 1) best = { nth, at, far };
    }
  const own = best === undefined ? undefined : sections[best.nth];
  if (best === undefined || own === undefined) return false;
  sections[best.nth] = { ...own, blocks: own.blocks.toSpliced(best.at, 0, rule) };
  return true;
}

/** Before the first block below it that stands in the same part of the page. */
function insertRule(sections: LooseSection[], rule: Rule): void {
  const [left, y, right, end] = rule.box;
  if (end - y > right - left && insertBeside(sections, rule)) return;
  for (const [nth, section] of sections.entries()) {
    const at = section.blocks.findIndex((block) => {
      const box = placeOf(block);
      // The side of a frame reaches past many texts, and says nothing about where one of them stands.
      const isSide =
        block.kind === 'rule' && box !== undefined && box[3] - box[1] > box[2] - box[0];
      return (
        !isSide &&
        box !== undefined &&
        (box[1] + box[3]) / 2 > y &&
        box[0] <= right &&
        box[2] >= left
      );
    });
    const inside = section.blocks.some((block) => {
      const box = placeOf(block);
      return box !== undefined && box[1] > y;
    });
    if (at < 0 && (inside || nth + 1 < sections.length)) continue;
    const blocks = [...section.blocks];
    blocks.splice(at < 0 ? blocks.length : at, 0, rule);
    sections[nth] = { ...section, blocks };
    return;
  }
  // The side of a frame can stand beyond all texts: then before the first one below it, wherever that is.
  for (const [nth, section] of sections.entries()) {
    const at = section.blocks.findIndex((block) => (placeOf(block)?.[1] ?? -Infinity) > y);
    if (at < 0) continue;
    sections[nth] = { ...section, blocks: section.blocks.toSpliced(at, 0, rule) };
    return;
  }
}

function placeOf(block: LooseBlock): Box | undefined {
  switch (block.kind) {
    case 'picture':
    case 'rule':
      return block.box;
    case 'table':
      return block.layout?.box;
    case 'list':
      return undefined;
    default:
      return looseOf(block)?.box;
  }
}
