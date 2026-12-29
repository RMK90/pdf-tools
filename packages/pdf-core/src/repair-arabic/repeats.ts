import type * as mupdf from 'mupdf';
import {
  edited,
  latin,
  nameOf,
  readOperators,
  stringBytes,
  type Edit,
  type Token,
} from '../redact/content.ts';
import { widthOf } from '../redact/fonts.ts';
import { bytesOf, entriesOf } from '../redact/walk.ts';
import { codesIn, hasLabels, labelIn } from './labels.ts';
import { isArabic } from './letters.ts';

type PDFObject = mupdf.PDFObject;

/** Forms can draw forms, and files that go round in circles exist. */
const DEEPEST = 12;

/** A piece of what a page draws, and where its fonts are found. */
export interface Piece {
  readonly stream: PDFObject;
  readonly resources: PDFObject;
}

/** The content of a page and of the forms it can draw. Each stream once. */
export function piecesOf(page: PDFObject): Piece[] {
  const pieces = new Map<number, Piece>();
  const add = (stream: PDFObject, resources: PDFObject, depth: number) => {
    const number = stream.asIndirect();
    if (!stream.isStream() || number === 0 || pieces.has(number) || depth > DEEPEST) return;
    pieces.set(number, { stream, resources });
    for (const [, object] of entriesOf(resources.get('XObject'))) {
      if (!object.isStream() || object.get('Subtype').toString() !== '/Form') continue;
      const own = object.get('Resources');
      add(object, own.isDictionary() ? own : resources, depth + 1);
    }
  };
  const resources = page.getInheritable('Resources');
  if (!resources.isDictionary()) return [];
  const contents = page.get('Contents');
  if (contents.isArray())
    contents.forEach((stream) => {
      add(stream, resources, 0);
    });
  else add(contents, resources, 0);
  return [...pieces.values()];
}

/** Whether a table says of this sign what a label says of it. */
export type Repeats = (font: number, code: number, label: string) => boolean;

/**
 * Finds the labels for copying that stand around one sign and say of it what the table of its font says.
 * Chrome turns a word round when its last letter has a label, and Firefox tears it apart, so a label that
 * adds nothing does harm (docs/studies/arabic-printed.md). Leaves alone what is not exactly that.
 */
export function repeatedLabels(
  { stream, resources }: Piece,
  repeats: Repeats,
  onLabel: (font: number, code: number) => void = () => undefined,
): { readonly content: Uint8Array; readonly edits: readonly Edit[] } {
  const content = bytesOf(stream);
  if (!hasLabels(content)) return { content, edits: [] };
  const edits: Edit[] = [];
  const saved: (PDFObject | undefined)[] = [];
  let font: PDFObject | undefined;
  interface Mark {
    readonly start: number;
    readonly end: number;
    readonly label: string | undefined;
    /** It is a label, though perhaps with more in its list. */
    readonly isLabel: boolean;
    readonly signs: { readonly font: number; readonly code: number }[];
    /** Whether anything else than one sign and its place was in it. */
    isMore: boolean;
  }
  const open: Mark[] = [];
  readOperators(content, (operator, operands, start, end) => {
    const mark = open.at(-1);
    if (operator === 'BMC' || operator === 'BDC') {
      if (mark !== undefined) mark.isMore = true;
      const label = operator === 'BDC' ? onlyLabel(content, operands) : undefined;
      const isLabel = labelIn(content, operands) !== undefined;
      open.push({ start, end, label, isLabel, signs: [], isMore: false });
      return;
    }
    if (operator === 'EMC') {
      open.pop();
      const [sign, ...others] = mark?.signs ?? [];
      if (mark?.label === undefined || sign === undefined) return;
      if (mark.isMore || others.length > 0 || !isArabic(mark.label)) return;
      // A label around this one says something of more than this sign.
      if (open.some(({ isLabel }) => isLabel)) return;
      if (!repeats(sign.font, sign.code, mark.label)) return;
      edits.push({ start: mark.start, end: mark.end, text: '' }, { start, end, text: '' });
      onLabel(sign.font, sign.code);
      return;
    }
    if (operator === 'q') saved.push(font);
    // A piece can end what another one began. Then nobody knows the font here.
    if (operator === 'Q') font = saved.pop();
    if (operator === 'Tf') {
      const [name] = operands;
      const own = name?.kind === 'name' ? resources.get('Font', nameOf(content, name)) : undefined;
      font = own?.isDictionary() === true ? own : undefined;
    }
    if (operator === 'gs') font = undefined;
    if (mark === undefined) return;
    if (operator === 'Tj' && font !== undefined && operands[0] !== undefined) {
      const bytes = stringBytes(content, operands[0]);
      for (const code of codesIn(bytes, widthOf(font) ?? 1))
        mark.signs.push({ font: font.asIndirect(), code });
    } else if (!MOVES.has(operator)) mark.isMore = true;
  });
  return { content, edits: edits.sort((one, other) => one.start - other.start) };
}

/** What stands inside a label besides its sign: its font and its place. */
const MOVES = new Set(['Tf', 'Tm', 'Td', 'TD', 'T*']);

/** The label of a list that holds nothing else, as "/Span <</ActualText <FEFF0628>>>". */
function onlyLabel(content: Uint8Array, operands: readonly Token[]): string | undefined {
  const [, open, name, value, close] = operands;
  if (operands.length !== 5 || name?.kind !== 'name' || value?.kind !== 'hex') return undefined;
  const isList =
    latin(content, open?.start, open?.end) === '<<' &&
    latin(content, close?.start, close?.end) === '>>';
  return isList ? labelIn(content, operands) : undefined;
}

/** Takes these labels out of what the pages draw. */
export function forgetRepeats(
  document: mupdf.PDFDocument,
  pages: readonly number[],
  streams: ReadonlySet<number>,
  repeats: Repeats,
): void {
  const left = new Set(streams);
  for (const page of pages)
    for (const piece of piecesOf(document.findPage(page))) {
      if (!left.delete(piece.stream.asIndirect())) continue;
      const { content, edits } = repeatedLabels(piece, repeats);
      piece.stream.writeStream(edited(content, edits));
    }
}
