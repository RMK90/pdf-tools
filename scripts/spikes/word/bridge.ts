import type {
  Block,
  Direction,
  ItemNumber,
  LeftOut,
  ListItem,
  PageBlocks,
  Run,
} from '../../../packages/reading/src/index.ts';
import { readPages, textOf } from '../../../packages/reading/src/index.ts';
import { textOfBlock, type Block as OldBlock, type Run as OldRun } from './blocks.ts';
import { isFurniture, tidy, type PageParts } from './page.ts';
import type { Plan } from './plan.ts';

/**
 * What the prototype of S38 found on a page, as the blocks of the contract, so that the writer and its
 * check could be tried on real pages before the reader of the product was there (S39).
 */
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const LETTER = /\p{L}/u;

const sideOf = (isRtl: boolean): Direction => (isRtl ? 'rtl' : 'ltr');

const runOf = (run: OldRun, isRtl: boolean): Run => {
  const hasOwn = LETTER.test(run.text);
  const isLatin = hasOwn && !RTL.test(run.text);
  const isArabic = hasOwn && !/[\p{L}--[\p{Script=Arabic}\p{Script=Hebrew}]]/v.test(run.text);
  return {
    text: run.text,
    direction: isLatin ? 'ltr' : isArabic ? 'rtl' : sideOf(isRtl),
    size: Math.max(run.size ?? 11, 1),
    isBold: run.isBold === true,
    isItalic: run.isItalic === true,
    colour: run.colour ?? '000000',
  };
};

const VALUES: readonly (readonly [RegExp, ItemNumber['style']])[] = [
  [/^\W*(\d{1,3})\W*$/u, 'decimal'],
  [/^[^٠-٩]*([٠-٩]{1,3})[^٠-٩]*$/u, 'arabic-indic'],
  [/^\(?([a-z])[.)]$/, 'a'],
  [/^\(?([A-Z])[.)]$/, 'A'],
];
/** One level, and one letter alone: "i" is a letter here, as nobody can tell from a single item. */
function numberOf(label: string): ItemNumber | undefined {
  for (const [pattern, style] of VALUES) {
    const found = pattern.exec(label)?.[1];
    if (found === undefined) continue;
    const digits = found.replace(/[٠-٩]/g, (one) => String(one.charCodeAt(0) - 0x660));
    const value = /^\d+$/.test(digits)
      ? Number(digits)
      : found.toLowerCase().charCodeAt(0) - 'a'.charCodeAt(0) + 1;
    return value < 1 ? undefined : { style, value };
  }
  return undefined;
}

function blocksOf(blocks: readonly OldBlock[]): Block[] {
  const all: Block[] = [];
  for (const block of blocks) {
    const direction = sideOf(block.isRtl);
    if (block.kind === 'table') {
      const count = Math.max(...block.rows.map((cells) => cells.length));
      const rows = block.rows.map((cells) =>
        Array.from({ length: count }, (_, at) => {
          const text = cells[at]?.trim() ?? '';
          // The prototype reads a cell without letters from the left.
          const runs = [runOf({ text }, block.isRtl && LETTER.test(text))];
          return {
            columnSpan: 1,
            rowSpan: 1,
            blocks:
              text === '' ? [] : [{ kind: 'paragraph', direction, align: 'start', runs } as const],
          };
        }),
      );
      const columns = Array.from({ length: count }, () => 1 / count);
      all.push({ kind: 'table', direction, columns, rows, headRows: 0 });
      continue;
    }
    const runs = block.runs.filter(({ text }) => text !== '').map((run) => runOf(run, block.isRtl));
    if (textOfBlock(block).trim() === '') continue;
    const text = { direction, align: 'start', runs } as const;
    if (block.kind === 'heading') {
      const level = Math.min(6, Math.max(1, block.level ?? 1)) as 1;
      all.push({ kind: 'heading', level, ...text });
    } else if (block.kind === 'paragraph' || (block.label ?? '') === '') {
      all.push({ kind: 'paragraph', ...text });
    } else {
      const label = block.label ?? '';
      const number = numberOf(label);
      const item: ListItem = {
        ...text,
        depth: 0,
        label,
        ...(number === undefined ? {} : { number }),
      };
      const last = all.at(-1);
      if (last?.kind === 'list' && last.direction === direction)
        all[all.length - 1] = { ...last, items: [...last.items, item] };
      else all.push({ kind: 'list', direction, items: [item] });
    }
  }
  return all;
}

/** Everything that the page says, as "pdf-to-text" reads it. */
export const textOfPage = ({ letters }: PageParts): string =>
  readPages([letters]).map(textOf).join('\n');

/** The same lines that the prototype takes for headers and footers. */
function leftOutOf({ letters, height, furniture }: PageParts): LeftOut[] {
  const lines = readPages([letters.filter(({ size }) => size < 150)])[0]?.lines ?? [];
  return lines.flatMap((line) => {
    const top = Math.min(...line.cells.flat().map(({ box }) => box[1]));
    const text = textOf({ lines: [line] });
    const isTop = top < height * 0.12;
    if (!isTop && top <= height * 0.88) return [];
    return isFurniture(tidy(text), top, furniture)
      ? [{ text, why: isTop ? 'header' : 'footer' } as const]
      : [];
  });
}

export const pageFrom = (plan: Plan, parts: PageParts, page: number): PageBlocks => ({
  page,
  width: parts.width,
  height: parts.height,
  source: plan.from,
  sections: plan.sections.map(({ columns, blocks }) => ({
    columns,
    direction: sideOf(blocks.filter(({ isRtl }) => isRtl).length > blocks.length / 2),
    blocks: blocksOf(blocks),
  })),
  leftOut: leftOutOf(parts),
  notes: [],
});
