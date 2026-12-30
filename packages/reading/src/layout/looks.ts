import type { PictureBlock, Rule, Section } from '../blocks.ts';
import type { Direction } from '../direction.ts';
import type { Box } from '../letter.ts';
import type { LooseBlock } from './blocks.ts';
import { ruleOf } from './furniture.ts';
import { round, type DrawnLine, type Ground } from './ground.ts';
import { looseOf, textsIn } from './loose-text.ts';
import type { LooseSection } from './page.ts';
import { withTableLook } from './table-look.ts';

/** In points: a line that parts something, and a bar that is a thick one. */
const LONG = 30;
const BAR = 14;
/** The net of a chart is no line of the text. */
const MOST_RULES = 40;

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
  }: {
    readonly page: Box;
    readonly direction: Direction;
    readonly behind: readonly PictureBlock[];
  },
): LooseSection[] {
  const texts = sections.flatMap(({ blocks }) => blocks.flatMap(linesIn));
  const looked = sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block): LooseBlock => {
      if (block.kind === 'table') return withTableLook(block, ground);
      if (block.kind === 'picture') return { ...block, stands: standsIn(block.box, texts) };
      return withFill(block, ground);
    }),
  }));
  const rules = [...rulesIn(ground), ...barsIn(ground, texts)].map(ruleOf);
  const first: Omit<Section, 'blocks'> = { columns: 1, direction };
  const all: LooseSection[] = looked.length === 0 ? [{ ...first, blocks: [] }] : looked;
  if (rules.length <= MOST_RULES)
    for (const rule of rules) {
      const [, top, , bottom] = rule.box;
      if (bottom > page[1] && top < page[3]) insertRule(all, rule);
    }
  const back = behind.map((block): PictureBlock => ({ ...block, stands: 'behind' }));
  return all
    .map((section, at) =>
      at === 0 ? { ...section, blocks: [...back, ...section.blocks] } : section,
    )
    .filter(({ blocks }) => blocks.length > 0);
}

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

function withFill(block: LooseBlock, ground: Ground): LooseBlock {
  if (block.kind !== 'paragraph' && block.kind !== 'heading' && block.kind !== 'item') return block;
  const loose = looseOf(block);
  const fill = loose === undefined ? undefined : ground.fillAt(loose.box);
  return loose === undefined || fill === undefined
    ? block
    : { ...block, layout: { ...loose, fill } };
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

/** Lines that belong to nothing else and touch no other. Pieces of one line are one. */
function rulesIn(ground: Ground): DrawnLine[] {
  const all = ground.unused.toSorted((a, b) => a.at - b.at || a.from - b.from);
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
  return out.filter(
    ({ isAcross, at, from, to }) =>
      to - from >= LONG &&
      !all.some(
        (own) =>
          own.isAcross !== isAcross &&
          own.at > from - 2 &&
          own.at < to + 2 &&
          own.from < at + 2 &&
          own.to > at - 2 &&
          own.to - own.from > 6,
      ),
  );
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

/** Before the first block below it that stands in the same part of the page. */
function insertRule(sections: LooseSection[], rule: Rule): void {
  const [left, y, right] = rule.box;
  for (const [nth, section] of sections.entries()) {
    const at = section.blocks.findIndex((block) => {
      const box = placeOf(block);
      return box !== undefined && (box[1] + box[3]) / 2 > y && box[0] <= right && box[2] >= left;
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
