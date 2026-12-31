import type * as mupdf from 'mupdf';
import { itemsOf } from '../redact/walk.ts';

/** The names that a font gives to numbers. */
export function namesIn(encoding: mupdf.PDFObject): Map<number, string> {
  const names = new Map<number, string>();
  if (!encoding.isDictionary()) return names;
  let code = 0;
  for (const item of itemsOf(encoding.get('Differences'))) {
    if (item.isNumber()) code = item.asNumber();
    else if (item.isName()) names.set(code++, item.asName());
  }
  return names;
}
