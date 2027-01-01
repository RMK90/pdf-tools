import type * as mupdf from 'mupdf';
import type { Content } from '../../../packages/pdf-core/src/lines/walk.ts';
import {
  edited,
  nameOf,
  readOperators,
  type Edit,
} from '../../../packages/pdf-core/src/redact/content.ts';
import { joined, type Area, type Six } from '../../../packages/pdf-core/src/redact/shapes.ts';
import { entriesOf } from '../../../packages/pdf-core/src/redact/walk.ts';
import { formPlaces, type Block, type Drawn } from './pictures.ts';

type PDFObject = mupdf.PDFObject;

/**
 * The part of the content that can be moved with a picture without moving anything else: its instruction, or
 * the "q … Q" around it, as far out as nothing else is painted there, also out of a form. So the limits that
 * belong to the picture go with it.
 */
export interface Unit {
  readonly content: Content;
  readonly start: number;
  readonly end: number;
  readonly matrix: Six;
  /** What still limits it from outside. */
  readonly clip: Area | undefined;
  readonly hasMaskAround: boolean;
}

export function unitOf(drawn: Drawn): Unit {
  let unit: Unit = drawn;
  let block: Block = drawn.block;
  while (block.paints === 1) {
    const { content } = unit;
    if (block.parent !== undefined) {
      unit = { ...block, content };
      block = block.parent;
      continue;
    }
    const place = formPlaces.get(content);
    if (place === undefined || content.drawnBy === undefined) break;
    unit = { ...place, content: content.drawnBy.content };
    block = place.block;
  }
  return unit;
}

export function inverse([a, b, c, d, e, f]: Six): Six {
  const size = a * d - b * c;
  return [d / size, -b / size, -c / size, a / size, (c * f - d * e) / size, (b * e - a * f) / size];
}

const written = (matrix: Six) => matrix.map((one) => Number(one.toFixed(7)).toFixed(7)).join(' ');

export type Edits = Map<Content, Edit[]>;
const add = (edits: Edits, content: Content, ...more: Edit[]) =>
  edits.set(content, [...(edits.get(content) ?? []), ...more]);

/** "onPage" says what becomes of a point of the page. Pieces of one picture all go the same way. */
export function moved(pieces: readonly Drawn[], onPage: Six): Edits {
  const edits: Edits = new Map();
  const done = new Map<Content, Set<number>>();
  for (const { content, start, end, matrix } of pieces.map(unitOf)) {
    const starts = done.get(content) ?? new Set();
    done.set(content, starts);
    if (starts.has(start)) continue;
    starts.add(start);
    const own = joined(joined(matrix, onPage), inverse(matrix));
    add(
      edits,
      content,
      { start, end: start, text: ` q ${written(own)} cm ` },
      { start: end, end, text: ' Q ' },
    );
  }
  return edits;
}

/** Nothing is painted there any more. The names stay in the lists until "write" drops them. */
export function removed(pieces: readonly Drawn[]): Edits {
  const edits: Edits = new Map();
  for (const { content, start, end } of pieces) add(edits, content, { start, end, text: ' ' });
  return edits;
}

/**
 * Another picture in the same place: as large as fits into the old one, in its middle, and upright for the
 * person who looks at the page, however the old one was turned or mirrored in the file.
 */
export function replaced(
  pieces: readonly Drawn[],
  name: string,
  { area, turn, ratio }: { readonly area: Area; readonly turn: number; readonly ratio: number },
): { edits: Edits; at: Six } {
  const edits = removed(pieces);
  const [first] = pieces;
  if (first === undefined) throw new Error('No picture');
  const at = fitted(area, turn, ratio);
  const own = joined(at, inverse(first.matrix));
  const text = ` q ${written(own)} cm /${name} Do Q `;
  const list = edits.get(first.content) ?? [];
  edits.set(
    first.content,
    list.map((edit) => (edit.start === first.start ? { ...edit, text } : edit)),
  );
  return { edits, at };
}

/** "ratio" is width by height. "turn" is how far the page is turned for the reader, clockwise. */
export function fitted([x0, y0, x1, y1]: Area, turn: number, ratio: number): Six {
  const isAcross = turn % 180 !== 0;
  const [wide, high] = isAcross ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0];
  const width = Math.min(wide, high * ratio);
  const height = width / ratio;
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.round(Math.cos(angle)), Math.round(Math.sin(angle))];
  const [a, b, c, d] = [width * cos, width * sin, 0 - height * sin, height * cos];
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return [a, b, c, d, mx - (a + c) / 2, my - (b + d) / 2];
}

/**
 * Writes the changed content. Forms and lists can be shared with other pages, so this page gets its own.
 * As "writeContents" of packages/pdf-core does for lines, and besides: new pictures get a name in the list, and
 * with "drops" names that the content no longer uses leave it.
 */
export function write(
  document: mupdf.PDFDocument,
  page: PDFObject,
  edits: Edits,
  {
    pictures = new Map(),
    drops = false,
  }: { pictures?: ReadonlyMap<string, PDFObject>; drops?: boolean } = {},
): void {
  const all = new Map(edits);
  const added = new Map<Content, Map<string, PDFObject>>();
  for (const content of all.keys()) added.set(content, new Map(pictures));
  for (;;) {
    const [content] = [...all.keys()].sort((a, b) => depthOf(b) - depthOf(a));
    if (content === undefined) return;
    const own = all.get(content) ?? [];
    all.delete(content);
    const bytes = edited(
      content.bytes,
      own.toSorted((a, b) => a.start - b.start || a.end - b.end),
    );
    const resources = withNames(document, content, added.get(content) ?? new Map(), {
      bytes,
      drops,
    });
    const { drawnBy } = content;
    if (drawnBy === undefined) {
      page.put('Contents', document.addStream(bytes, {}));
      page.put('Resources', resources);
      continue;
    }
    const form = document.newDictionary();
    for (const [key, value] of entriesOf(drawnBy.object))
      if (!['Length', 'Filter', 'DecodeParms', 'DL'].includes(key)) form.put(key, value);
    form.put('Resources', resources);
    const parent = drawnBy.content;
    const known = added.get(parent) ?? new Map<string, PDFObject>();
    added.set(parent, known);
    const name = `Own${String(known.size + depthOf(content) * 1000)}`;
    known.set(name, document.addStream(bytes, form));
    add(all, parent, { start: drawnBy.name.start, end: drawnBy.name.end, text: `/${name}` });
  }
}

const depthOf = ({ drawnBy }: Content): number =>
  drawnBy === undefined ? 0 : 1 + depthOf(drawnBy.content);

function withNames(
  document: mupdf.PDFDocument,
  content: Content,
  more: ReadonlyMap<string, PDFObject>,
  { bytes, drops }: { readonly bytes: Uint8Array; readonly drops: boolean },
): PDFObject {
  const used = new Set<string>();
  readOperators(bytes, (operator, [first]) => {
    if (operator === 'Do' && first?.kind === 'name') used.add(nameOf(bytes, first));
  });
  const isList = content.resources.isDictionary();
  const list = document.newDictionary();
  for (const [name, object] of isList ? entriesOf(content.resources.get('XObject')) : [])
    if (!drops || used.has(name)) list.put(name, object);
  for (const [name, object] of more) if (used.has(name)) list.put(name, object);
  const resources = document.newDictionary();
  for (const [key, value] of isList ? entriesOf(content.resources) : []) resources.put(key, value);
  resources.put('XObject', list);
  return resources;
}
