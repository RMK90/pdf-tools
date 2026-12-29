import type * as mupdf from 'mupdf';
import type { Box, PlacedPicture, Tag, TagChild } from '@pdf-tools/reading';

/** The tree of the tags in the file, for what the engine does not say of them. Undefined without tags. */
export type TagSource = mupdf.PDFObject | undefined;

export function tagSource(document: mupdf.PDFDocument): TagSource {
  const root = document.getTrailer().get('Root', 'StructTreeRoot');
  return root.isDictionary() ? root : undefined;
}

interface JsonBlock {
  readonly type: string;
  /** Which child of its parent it is, counted from 0. */
  readonly index?: number;
  /** As the file calls it, and as the standard does. */
  readonly raw?: string;
  readonly std?: string;
  readonly contents?: readonly JsonBlock[];
  readonly bbox?: JsonBox;
  readonly lines?: readonly { readonly bbox: JsonBox; readonly text?: string }[];
}
type JsonBox = Readonly<Record<'x' | 'y' | 'w' | 'h', number>>;

/** The places in the answer are whole numbers, so it is asked for in hundredths of a point. */
const FINE = 100;
/** In points. */
const SAME_PLACE = 1;

/** The tags come only as JSON: the "walk" of the binding passes over them, and over the text in them. */
export function tagsOf(
  page: mupdf.PDFPage,
  pictures: readonly PlacedPicture[],
  source: TagSource,
): Tag | undefined {
  if (source === undefined) return undefined;
  const text = page.toStructuredText(
    'preserve-whitespace,ignore-actualtext,structured,preserve-images',
  );
  let blocks: readonly JsonBlock[];
  try {
    ({ blocks } = JSON.parse(text.asJSON(FINE)) as { blocks: readonly JsonBlock[] });
  } finally {
    text.destroy();
  }
  if (!blocks.some(({ type }) => type === 'structure')) return undefined;
  const waiting = [...pictures];
  const childrenOf = (all: readonly JsonBlock[], parent: TagSource): TagChild[] =>
    all.flatMap((block): TagChild[] => {
      if (block.type === 'structure') {
        const own = childAt(parent, block);
        const alt = own?.get('Alt');
        const description = alt?.isString() === true ? alt.asString().trim() : '';
        const children = childrenOf(block.contents ?? [], own).map((child) =>
          description !== '' && 'picture' in child ? { ...child, description } : child,
        );
        return [{ name: block.std ?? block.raw ?? '', children, ...spansOf(block, own) }];
      }
      if (block.type === 'image' && block.bbox !== undefined) {
        const box = boxOf(block.bbox);
        const at = waiting.findIndex((one) => isWithin(one.box, box));
        return at < 0 ? [] : waiting.splice(at, 1);
      }
      // The place of a space alone, as in an empty cell, can lie over the letters of another.
      return (block.lines ?? [])
        .filter(({ text = '' }) => text.trim() !== '')
        .map(({ bbox }) => boxOf(bbox));
    });
  return { name: 'Page', children: childrenOf(blocks, source) };
}

function boxOf({ x, y, w, h }: JsonBox): Box {
  const [left, top] = [x / FINE, y / FINE];
  return [left, top, left + w / FINE, top + h / FINE];
}

/** A picture is cut at the edge of the page, and its place in the answer is not. */
const isWithin = (inner: Box, outer: Box) =>
  inner[0] >= outer[0] - SAME_PLACE &&
  inner[1] >= outer[1] - SAME_PLACE &&
  inner[2] <= outer[2] + SAME_PLACE &&
  inner[3] <= outer[3] + SAME_PLACE &&
  [0, 1, 2, 3].filter((at) => Math.abs((inner[at] ?? 0) - (outer[at] ?? 0)) < SAME_PLACE).length >=
    2;

/** The element of the file that this block is, if it has the same name there. */
function childAt(parent: TagSource, { index = 0, raw }: JsonBlock): TagSource {
  const kids = parent?.get('K');
  const own = kids?.isArray() === true ? kids.get(index) : index === 0 ? kids : undefined;
  if (own?.isDictionary() !== true) return undefined;
  const name = own.get('S');
  return name.isName() && name.asName() === raw ? own : undefined;
}

/** How many columns and rows a cell takes. */
function spansOf({ std }: JsonBlock, own: TagSource) {
  if (own === undefined || (std !== 'TD' && std !== 'TH')) return {};
  const attributes = own.get('A');
  const all = attributes.isArray()
    ? Array.from({ length: attributes.length }, (_, at) => attributes.get(at))
    : [attributes];
  const numberOf = (key: string) => {
    for (const one of all) {
      const value = one.isDictionary() ? one.get(key) : undefined;
      if (value?.isInteger() === true && value.asNumber() > 1 && value.asNumber() < 1000)
        return value.asNumber();
    }
    return undefined;
  };
  const [columnSpan, rowSpan] = [numberOf('ColSpan'), numberOf('RowSpan')];
  return {
    ...(columnSpan === undefined ? {} : { columnSpan }),
    ...(rowSpan === undefined ? {} : { rowSpan }),
  };
}
