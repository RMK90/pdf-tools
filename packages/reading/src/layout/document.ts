import type {
  Block,
  Cell,
  DocumentBlocks,
  Heading,
  ListItem,
  PageBlocks,
  Paragraph,
  Picture,
  Run,
} from '../blocks.ts';
import { textOfBlock } from '../blocks.ts';
import { asArabic, evidenceIn, isArabic } from '../script.ts';
import { levelFrom, withLists, type Item, type LooseBlock } from './blocks.ts';
import type { TextDraft } from './drafts.ts';
import { widthOf } from './lines.ts';
import type { LoosePage } from './page.ts';
import { goesOnIn, isEntry } from './paragraphs.ts';
import { withWordsWhole } from './parted.ts';
import { textOfRuns } from './runs.ts';

/** What only the whole file can say: which look is a heading, which paragraph goes on, which language it is in. */
export function documentOf(
  loose: readonly LoosePage[],
  pictures: ReadonlyMap<number, Picture>,
): DocumentBlocks {
  const body = bodySize(loose);
  const levels = levelsOf(loose, body);
  const pages = loose.map((page): PageBlocks => {
    const isSilent = saysNoHeadings(page);
    return {
      page: page.page,
      width: page.width,
      height: page.height,
      source: page.source,
      sections: page.sections.map((section) => ({
        ...section,
        blocks: withLists(
          section.blocks.map((block) => (isSilent ? asHeading(block, body, levels) : block)),
        ),
      })),
      leftOut: page.leftOut,
      notes: page.notes,
    };
  });
  return { pages: withLettersOfLanguage(withPagesJoined(withWordsWhole(pages), loose)), pictures };
}

function bodySize(pages: readonly LoosePage[]): number {
  const counts = new Map<number, number>();
  for (const { sizes } of pages)
    for (const [size, count] of sizes) counts.set(size, (counts.get(size) ?? 0) + count);
  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0] ?? 11;
}

/** Many files have tags for paragraphs alone. Then the headings are found by their looks, too. */
const saysNoHeadings = ({ source, sections }: LoosePage) =>
  source === 'places' ||
  !sections.some(({ blocks }) => blocks.some(({ kind }) => kind === 'heading'));

const MOST = 160;
/** How large and bold a block is, if it can be a heading: short, larger than most text, or bold. */
function lookOf(block: LooseBlock, body: number): number | undefined {
  if (block.kind !== 'paragraph' && block.kind !== 'item') return undefined;
  // "3. The third right" in bold is a heading that has a number.
  if (block.kind === 'item' && !/\p{Nd}/u.test(block.label)) return undefined;
  const text = textOfRuns(block.runs);
  if (text.length > MOST || text.includes('\t') || isEntry(text)) return undefined;
  if (!/\p{L}/u.test(text) || /[.،,;؛]$/u.test(text)) return undefined;
  const size = Math.max(...block.runs.map((run) => run.size));
  const isBold = block.runs.every((run) => run.isBold || run.text.trim() === '');
  return size > body * 1.12 || (isBold && size > body * 0.95)
    ? size + (isBold ? 0.25 : 0)
    : undefined;
}

/** The larger, the higher. */
function levelsOf(pages: readonly LoosePage[], body: number): ReadonlyMap<number, number> {
  const looks = pages
    .filter(saysNoHeadings)
    .flatMap(({ sections }) => sections.flatMap(({ blocks }) => blocks))
    .flatMap((block) => lookOf(block, body) ?? []);
  const known = [...new Set(looks)].sort((a, b) => b - a);
  return new Map(known.map((look, at) => [look, at + 1]));
}

function asHeading(
  block: LooseBlock,
  body: number,
  levels: ReadonlyMap<number, number>,
): LooseBlock {
  const look = lookOf(block, body);
  if (look === undefined || (block.kind !== 'paragraph' && block.kind !== 'item')) return block;
  const { direction, align, runs, layout } = block;
  const [first, ...rest] = runs;
  const own = block.kind === 'item' && first !== undefined ? withLabel(block, first, rest) : runs;
  return {
    kind: 'heading',
    level: levelFrom(levels.get(look) ?? 6),
    direction,
    align: align === 'justify' ? 'start' : align,
    runs: own,
    ...(layout === undefined ? {} : { layout }),
  } satisfies Heading;
}

/** The number of a heading is part of its text. */
function withLabel({ label, direction }: Item, first: Run, rest: readonly Run[]): readonly Run[] {
  const text = `${label} `;
  // A label with a letter runs as that letter does.
  const own = /\p{L}/u.test(label)
    ? /[\p{Script=Arabic}]/u.test(label)
      ? 'rtl'
      : 'ltr'
    : direction;
  return own === first.direction
    ? [{ ...first, text: text + first.text }, ...rest]
    : [{ ...first, direction: own, text }, first, ...rest];
}

/** A page with a few words says nothing of where its lines end. */
const isWide = ({ lines }: TextDraft, page: PageBlocks | undefined) =>
  lines.some(({ box }) => widthOf(box) > (page?.width ?? 0) * 0.2);

/** The first paragraph of a page that goes on from the last of the page before. */
function withPagesJoined(pages: readonly PageBlocks[], loose: readonly LoosePage[]): PageBlocks[] {
  return pages.map((page, at) => {
    const [before, next] = [loose[at - 1]?.last, loose[at]?.first];
    const last = pages[at - 1]?.sections.at(-1)?.blocks.at(-1);
    const [section, ...sections] = page.sections;
    const [first, ...blocks] = section?.blocks ?? [];
    if (
      before === undefined ||
      next === undefined ||
      section === undefined ||
      last?.kind !== 'paragraph' ||
      first?.kind !== 'paragraph' ||
      !isWide(before, pages[at - 1]) ||
      !goesOnIn(before, next)
    )
      return page;
    const joined: Paragraph = { ...first, continues: true };
    return { ...page, sections: [{ ...section, blocks: [joined, ...blocks] }, ...sections] };
  });
}

/**
 * Fonts often name the letters of another language that look alike. Each block is judged by itself first,
 * since a file can hold text in Arabic and in Urdu.
 */
function withLettersOfLanguage(pages: readonly PageBlocks[]): PageBlocks[] {
  const all = { arabic: 0, other: 0 };
  const evidence = new Map<Block, ReturnType<typeof evidenceIn>>();
  for (const { sections } of pages)
    for (const { blocks } of sections)
      for (const block of blocks) {
        const own = evidenceIn(textOfBlock(block));
        evidence.set(block, own);
        all.arabic += own.arabic;
        all.other += own.other;
      }
  const isArabicFile = isArabic(all, 1) ?? false;
  return pages.map((page) => ({
    ...page,
    sections: page.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => {
        const own = evidence.get(block) ?? { arabic: 0, other: 0 };
        return (isArabic(own, 3) ?? isArabicFile) ? inArabic(block) : block;
      }),
    })),
    leftOut: page.leftOut.map((own) =>
      (isArabic(evidenceIn(own.text), 3) ?? isArabicFile)
        ? { ...own, text: asArabic(own.text) }
        : own,
    ),
  }));
}

/**
 * For blocks that are found apart from the pages, such as those of a header: gives them in the letters of the
 * document. That is asked for on every page, so the document is looked through once.
 */
export function lettersLike({ pages }: DocumentBlocks) {
  let isArabicFile: boolean | undefined;
  return <B extends Block>(blocks: readonly B[]): B[] =>
    blocks.map((block) => {
      const own = isArabic(evidenceIn(textOfBlock(block)), 3);
      if (own !== undefined) return own ? inArabic(block) : block;
      isArabicFile ??= pages.some(({ sections }) =>
        sections.some(({ blocks: all }) =>
          all.some((one) => isArabic(evidenceIn(textOfBlock(one)), 3) === true),
        ),
      );
      return isArabicFile ? inArabic(block) : block;
    });
}

function inArabic<B extends Block>(block: B): B;
function inArabic(block: Block): Block {
  const runsIn = <T extends { readonly runs: readonly Run[] }>(own: T): T => ({
    ...own,
    runs: own.runs.map((run) => ({ ...run, text: asArabic(run.text) })),
  });
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return runsIn(block);
    case 'list':
      return {
        ...block,
        items: block.items.map((item): ListItem => ({
          ...runsIn(item),
          label: asArabic(item.label),
        })),
      };
    case 'table':
      return {
        ...block,
        rows: block.rows.map((cells) =>
          cells.map((cell): Cell => ({ ...cell, blocks: cell.blocks.map((own) => inArabic(own)) })),
        ),
      };
    case 'picture':
    case 'rule':
      return block;
  }
}
