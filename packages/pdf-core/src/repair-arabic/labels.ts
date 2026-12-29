import type * as mupdf from 'mupdf';
import { nameOf, readOperators, stringBytes, type Token } from '../redact/content.ts';
import { widthOf } from '../redact/fonts.ts';
import { bytesOf, contentOf, entriesOf, itemsOf, looksOf } from '../redact/walk.ts';
import { saysNothing } from './letters.ts';

type PDFObject = mupdf.PDFObject;

/** Forms can draw forms, and files that go round in circles exist. */
const DEEPEST = 12;

/**
 * Finds the signs around which a page has a label for copying, `ActualText`, that names letters. Browsers
 * and LibreOffice write one where a table cannot say what a sign is: a font that draws a letter as a shape
 * and its dots uses the same shape for several letters.
 */
export function eachNamedSign(page: PDFObject, onSign: (font: number, code: number) => void): void {
  const start = page.getInheritable('Resources');
  readStream(contentOf(page), start, false, onSign, 0);
  for (const annotation of itemsOf(page.get('Annots')))
    for (const look of looksOf(annotation)) readForm(look, start, false, onSign, 0);
}

function readForm(
  form: PDFObject,
  parent: PDFObject,
  isNamed: boolean,
  onSign: (font: number, code: number) => void,
  depth: number,
): void {
  if (depth > DEEPEST) return;
  const own = form.get('Resources');
  readStream(bytesOf(form), own.isDictionary() ? own : parent, isNamed, onSign, depth);
}

function readStream(
  content: Uint8Array,
  resources: PDFObject,
  isNamed: boolean,
  onSign: (font: number, code: number) => void,
  depth: number,
): void {
  if (!isNamed && !canHaveLabels(content, resources)) return;
  const named: boolean[] = [];
  const saved: (PDFObject | undefined)[] = [];
  let font: PDFObject | undefined;
  const inResources = (kind: string, name: Token | undefined) =>
    name?.kind === 'name' && resources.isDictionary()
      ? resources.get(kind, nameOf(content, name))
      : undefined;
  readOperators(content, (operator, operands) => {
    switch (operator) {
      case 'q':
        saved.push(font);
        return;
      case 'Q':
        if (saved.length > 0) font = saved.pop();
        return;
      case 'Tf':
        font = inResources('Font', operands[0]);
        return;
      case 'gs': {
        const set = inResources('ExtGState', operands[0]);
        const own = set?.isDictionary() === true ? set.get('Font', 0) : undefined;
        if (own?.isDictionary() === true) font = own;
        return;
      }
      case 'BMC':
      case 'BDC': {
        const list = operator === 'BDC' ? inResources('Properties', operands[1]) : undefined;
        const label = labelIn(content, operands) ?? textOf(list);
        named.push(label !== undefined && !saysNothing(label));
        return;
      }
      case 'EMC':
        named.pop();
        return;
      case 'Do': {
        const object = inResources('XObject', operands[0]);
        if (object?.isStream() !== true || object.get('Subtype').toString() !== '/Form') return;
        readForm(object, resources, isNamed || named.includes(true), onSign, depth + 1);
        return;
      }
      case 'Tj':
      case 'TJ':
      case "'":
      case '"': {
        if (font?.isDictionary() !== true || !(isNamed || named.includes(true))) return;
        const size = widthOf(font) ?? 1;
        for (const token of operands)
          if (token.kind === 'string' || token.kind === 'hex')
            for (const code of codesIn(stringBytes(content, token), size))
              onSign(font.asIndirect(), code);
      }
    }
  });
}

export const hasLabels = (content: Uint8Array): boolean =>
  new TextDecoder('latin1').decode(content).includes('/ActualText');

/** Reading the operators takes long, and most files have no labels. */
function canHaveLabels(content: Uint8Array, resources: PDFObject): boolean {
  if (hasLabels(content)) return true;
  if (!resources.isDictionary()) return false;
  return (
    entriesOf(resources.get('Properties')).length > 0 ||
    entriesOf(resources.get('XObject')).some(
      ([, object]) => object.isStream() && object.get('Subtype').toString() === '/Form',
    )
  );
}

/** The label that stands in the content itself. */
export function labelIn(content: Uint8Array, operands: readonly Token[]): string | undefined {
  const at = operands.findIndex(
    (token) => token.kind === 'name' && nameOf(content, token) === 'ActualText',
  );
  const value = operands[at + 1];
  if (at < 0 || (value?.kind !== 'string' && value?.kind !== 'hex')) return undefined;
  const bytes = stringBytes(content, value);
  if (bytes[0] !== 0xfe || bytes[1] !== 0xff) return String.fromCharCode(...bytes);
  const units = Array.from(
    { length: (bytes.length >> 1) - 1 },
    (_, unit) => (bytes[unit * 2 + 2] ?? 0) * 256 + (bytes[unit * 2 + 3] ?? 0),
  );
  return String.fromCharCode(...units);
}

/** The label in a list of properties that the content names. */
function textOf(list: PDFObject | undefined): string | undefined {
  const text = list?.isDictionary() === true ? list.get('ActualText') : undefined;
  return text?.isString() === true ? text.asString() : undefined;
}

export function* codesIn(bytes: readonly number[], size: 1 | 2): Generator<number> {
  for (let at = 0; at + size <= bytes.length; at += size)
    yield size === 1 ? (bytes[at] ?? 0) : (bytes[at] ?? 0) * 256 + (bytes[at + 1] ?? 0);
}
