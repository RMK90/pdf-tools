import type * as mupdf from 'mupdf';
import { latin, numberOf, readOperators } from '../../redact/content.ts';
import type { Color } from '../../stamp/index.ts';

/**
 * Gives a mark another colour without drawing it anew, since nobody but the program that made it knows how: its
 * picture stays, and only where it takes the colour that the mark names, it takes the new one. So dashes, clouds and
 * the way it is seen through stay as they are.
 */

const PAINTS: Readonly<Record<string, number>> = { g: 1, G: 1, rg: 3, RG: 3, k: 4, K: 4 };
/** How far two writings of one colour are apart. */
const NEAR = 0.012;
/** Forms in forms. Nobody draws a mark with more. */
const DEEP = 4;

export function rgbOf(parts: readonly number[]): Color | undefined {
  const [a = 0, b = 0, c = 0, d = 0] = parts;
  if (parts.length === 1) return [a, a, a];
  if (parts.length === 3) return [a, b, c];
  return parts.length === 4 ? [(1 - a) * (1 - d), (1 - b) * (1 - d), (1 - c) * (1 - d)] : undefined;
}
export function colorIn(from: mupdf.PDFObject, key: string): Color | undefined {
  const list = from.get(key);
  if (!list.isArray()) return undefined;
  return rgbOf(Array.from({ length: list.length }, (_, at) => list.get(at).asNumber()));
}

const isSame = (one: Color, other: Color) =>
  one.every((part, at) => Math.abs(part - (other[at] ?? 0)) <= NEAR);

/** The content with the new colour, or undefined where the old one is not in it. */
export function recoloured(content: Uint8Array, from: Color, to: Color): Uint8Array | undefined {
  const pieces: Uint8Array[] = [];
  let kept = 0;
  readOperators(content, (operator, operands, start, end) => {
    const isAny =
      operator === 'sc' || operator === 'SC' || operator === 'scn' || operator === 'SCN';
    const count = isAny ? operands.length : PAINTS[operator];
    const own = operands.slice(-(count ?? 0));
    if (count === undefined || own.length !== count || own.some(({ kind }) => kind !== 'number'))
      return;
    const color = rgbOf(own.map((token) => numberOf(content, token)));
    if (color === undefined || !isSame(color, from)) return;
    const isLine = operator === operator.toUpperCase();
    pieces.push(
      content.subarray(kept, start),
      bytesOf(`${to.map(number).join(' ')} ${isLine ? 'RG' : 'rg'}`),
    );
    kept = end;
  });
  if (pieces.length === 0) return undefined;
  return joined([...pieces, content.subarray(kept)]);
}

/** The one of "font-sheet.ts" comes with the engine, for which the worker has to wait first. */
const number = (value: number) => String(Number(value.toFixed(3)));
const bytesOf = (text: string) => new TextEncoder().encode(text);
function joined(pieces: readonly Uint8Array[]): Uint8Array {
  const all = new Uint8Array(pieces.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length;
  }
  return all;
}

/**
 * The picture of a mark in another colour, as a new one: several marks can share theirs. Undefined where the
 * colour is not in it.
 */
export function recolouredForm(
  document: mupdf.PDFDocument,
  form: mupdf.PDFObject,
  from: Color,
  to: Color,
  depth = 0,
): mupdf.PDFObject | undefined {
  if (!form.isStream() || depth > DEEP) return undefined;
  const content = contentOf(form);
  const own = recoloured(content, from, to);
  const used = namesDrawn(content);
  const resources = form.get('Resources');
  const inner: [string, mupdf.PDFObject][] = [];
  const forms = form.get('Resources', 'XObject');
  if (forms.isDictionary()) {
    forms.forEach((one, name) => {
      if (typeof name !== 'string' || !used.has(name) || one.get('Subtype').asName() !== 'Form')
        return;
      const after = recolouredForm(document, one, from, to, depth + 1);
      if (after !== undefined) inner.push([name, after]);
    });
  }
  if (own === undefined && inner.length === 0) return undefined;
  const entries = document.newDictionary();
  form.forEach((value, name) => {
    if (!['Length', 'Filter', 'DecodeParms', 'Resources'].includes(String(name)))
      entries.put(name, value);
  });
  if (inner.length === 0) {
    if (resources.isDictionary()) entries.put('Resources', resources);
  } else {
    const now = shallow(document, resources);
    const drawn = shallow(document, forms);
    for (const [name, one] of inner) drawn.put(name, one);
    now.put('XObject', drawn);
    entries.put('Resources', now);
  }
  return document.addStream(own ?? content, entries);
}

export function shallow(document: mupdf.PDFDocument, of: mupdf.PDFObject): mupdf.PDFObject {
  const copy = document.newDictionary();
  of.forEach((value, name) => {
    copy.put(name, value);
  });
  return copy;
}

/** Whether a picture takes this colour anywhere, so that it can have another. */
export function hasColour(form: mupdf.PDFObject, color: Color, depth = 0): boolean {
  if (!form.isStream() || depth > DEEP) return false;
  const content = contentOf(form);
  if (recoloured(content, color, color) !== undefined) return true;
  const forms = form.get('Resources', 'XObject');
  return [...namesDrawn(content)].some((name) => {
    const type = form.get('Resources', 'XObject', name, 'Subtype').asName();
    return type === 'Form' && hasColour(forms.get(name), color, depth + 1);
  });
}

function contentOf(form: mupdf.PDFObject): Uint8Array {
  const buffer = form.readStream();
  try {
    return new Uint8Array(buffer.asUint8Array());
  } finally {
    buffer.destroy();
  }
}

function namesDrawn(content: Uint8Array): Set<string> {
  const names = new Set<string>();
  readOperators(content, (operator, operands) => {
    const [name] = operands.slice(-1);
    if (operator === 'Do' && name !== undefined)
      names.add(latin(content, name.start + 1, name.end));
  });
  return names;
}
