import type * as mupdf from 'mupdf';
import { latin, nameOf, numberOf, readOperators, stringBytes } from './content.ts';
import { bytesOf, entriesOf, itemsOf, walkPage } from './walk.ts';

type PDFObject = mupdf.PDFObject;

/** The numbers of the letters that are still shown, by the number of the object of the font. */
type Shown = Map<number, Set<number>>;

/** Fonts of letters, by object number, that the content of a page uses. */
export function fontsOf(page: PDFObject): Set<number> {
  const fonts = new Set<number>();
  walkPage(page, { onText: (font) => fonts.add(font.asIndirect()) });
  fonts.delete(0);
  return fonts;
}

/** Whether the letters of a font are two bytes, one byte, or something this code cannot tell. */
export function widthOf(font: PDFObject): 1 | 2 | undefined {
  if (font.get('Subtype').toString() !== '/Type0') return 1;
  return /^\/Identity-[HV]$/.test(font.get('Encoding').toString()) ? 2 : undefined;
}

/**
 * A font lists the letters that a document uses, with their names, widths and drawings. After letters
 * were taken out it would still tell which ones. Keeps only what is still shown somewhere.
 */
export function forgetLetters(
  document: mupdf.PDFDocument,
  pages: readonly PDFObject[],
  fonts: ReadonlySet<number>,
): void {
  const shown: Shown = new Map([...fonts].map((font) => [font, new Set<number>()]));
  /** By the font inside it, which several fonts can share, with its list of widths. */
  const inside: Shown = new Map();
  const unclear = new Set<number>();
  for (const page of pages)
    walkPage(page, {
      onText(font, bytes) {
        const inner = innerOf(font)?.asIndirect() ?? 0;
        const size = widthOf(font);
        if (size === undefined) unclear.add(inner);
        if (inner !== 0 && !inside.has(inner)) inside.set(inner, new Set());
        const lists = [shown.get(font.asIndirect()), inside.get(inner)];
        const step = size ?? 1;
        for (let at = 0; at + step <= bytes.length; at += step) {
          const code = step === 1 ? bytes[at] : (bytes[at] ?? 0) * 256 + (bytes[at + 1] ?? 0);
          for (const codes of lists) codes?.add(code ?? 0);
        }
      },
    });
  for (const [number, codes] of shown) {
    const font = document.newIndirect(number);
    if (widthOf(font) === undefined) continue;
    const inner = innerOf(font)?.asIndirect() ?? 0;
    cutLists(document, font, codes, unclear.has(inner) ? undefined : (inside.get(inner) ?? codes));
  }
}

const innerOf = (font: PDFObject): PDFObject | undefined => itemsOf(font.get('DescendantFonts'))[0];

/** "inside" are the letters that all fonts show which share the one inside, if that is clear. */
function cutLists(
  document: mupdf.PDFDocument,
  font: PDFObject,
  codes: ReadonlySet<number>,
  inside: ReadonlySet<number> | undefined,
): void {
  const names = font.get('ToUnicode');
  if (names.isStream())
    font.put('ToUnicode', document.addStream(shorterMap(bytesOf(names), codes, widthOf(font)), {}));

  const inner = innerOf(font);
  const described = inner ?? font;
  const descriptor = described.get('FontDescriptor');
  // The names of all its letters.
  if (descriptor.isDictionary()) for (const key of ['CharSet', 'CIDSet']) descriptor.delete(key);

  if (inner !== undefined) {
    const widths = inside && widthsOf(inner.get('W'), inside);
    if (widths !== undefined) inner.put('W', widths);
    return;
  }
  const first = font.get('FirstChar');
  const widths = font.get('Widths');
  if (widths.isArray() && first.isNumber())
    font.put(
      'Widths',
      itemsOf(widths).map((width, at) =>
        codes.has(first.asNumber() + at) && width.isNumber() ? width.asNumber() : 0,
      ),
    );
  cutNames(document, font, codes);
}

/** The names of letters by their number, and the drawings of a font that is made of drawings. */
function cutNames(document: mupdf.PDFDocument, font: PDFObject, codes: ReadonlySet<number>): void {
  const encoding = font.get('Encoding');
  if (!encoding.isDictionary() || !encoding.get('Differences').isArray()) return;
  const kept: PDFObject[] = [];
  const names = new Set<string>();
  let code = 0;
  for (const item of itemsOf(encoding.get('Differences'))) {
    if (item.isNumber()) {
      code = item.asNumber();
      continue;
    }
    if (codes.has(code)) {
      kept.push(document.newInteger(code), item);
      names.add(item.asName());
    }
    code++;
  }
  const base = encoding.get('BaseEncoding');
  const shorter = document.newDictionary();
  shorter.put('Type', document.newName('Encoding'));
  if (base.isName()) shorter.put('BaseEncoding', base);
  shorter.put('Differences', kept);
  font.put('Encoding', shorter);
  const drawings = font.get('CharProcs');
  if (!drawings.isDictionary()) return;
  const left = document.newDictionary();
  for (const [name, drawing] of entriesOf(drawings)) if (names.has(name)) left.put(name, drawing);
  font.put('CharProcs', left);
}

/** Widths by number: "7 [500 600]" or "7 9 500". Undefined when there are none. */
function widthsOf(list: PDFObject, codes: ReadonlySet<number>): unknown[] | undefined {
  if (!list.isArray()) return undefined;
  const items = itemsOf(list);
  const kept: unknown[] = [];
  for (let at = 0; at < items.length;) {
    const first = items[at]?.asNumber() ?? 0;
    const second = items[at + 1];
    if (second?.isArray() === true) {
      for (const [more, width] of itemsOf(second).entries())
        if (codes.has(first + more)) kept.push(first + more, [width.asNumber()]);
      at += 2;
      continue;
    }
    const [last, width] = [second?.asNumber() ?? 0, items[at + 2]?.asNumber() ?? 0];
    for (const code of codes) if (code >= first && code <= last) kept.push(code, [width]);
    at += 3;
  }
  return kept;
}

/** The table from numbers to letters, with only the numbers that are still shown. */
export function shorterMap(
  map: Uint8Array,
  codes: ReadonlySet<number>,
  bytes: 1 | 2 | undefined,
): string {
  const letters = new Map<number, string>();
  readOperators(map, (operator, operands) => {
    const code = (at: number) => {
      const token = operands[at];
      if (token === undefined) return 0;
      if (token.kind === 'number') return numberOf(map, token);
      return stringBytes(map, token).reduce((sum, byte) => sum * 256 + byte, 0);
    };
    const letter = (at: number) => {
      const token = operands[at];
      if (token?.kind === 'hex') return stringBytes(map, token);
      return token?.kind === 'name'
        ? Array.from(nameOf(map, token), (sign) => sign.charCodeAt(0))
        : [];
    };
    const keep = (at: number, value: readonly number[]) => {
      if (codes.has(at) && value.length > 0)
        letters.set(at, value.map((byte) => byte.toString(16).padStart(2, '0')).join(''));
    };
    if (operator === 'endbfchar')
      for (let at = 0; at + 1 < operands.length; at += 2) keep(code(at), letter(at + 1));
    if (operator !== 'endbfrange') return;
    for (let at = 0; at + 2 < operands.length;) {
      const [first, last] = [code(at), code(at + 1)];
      const next = operands[at + 2];
      if (next !== undefined && latin(map, next.start, next.end) === '[') {
        at += 3;
        for (let own = first; operands[at] !== undefined && operands[at]?.kind !== 'mark'; own++)
          keep(own, letter(at++));
        at++;
        continue;
      }
      const start = letter(at + 2);
      for (const own of codes) {
        if (own < first || own > last) continue;
        // Counting goes on in the last sign, two bytes long.
        const end = (start.at(-2) ?? 0) * 256 + (start.at(-1) ?? 0) + own - first;
        keep(own, [...start.slice(0, -2), (end >> 8) & 255, end & 255]);
      }
      at += 3;
    }
  });
  const digits = bytes === 1 ? 2 : 4;
  const lines = [...letters].map(
    ([code, letter]) => `<${code.toString(16).padStart(digits, '0')}> <${letter}>`,
  );
  const blocks = Array.from({ length: Math.ceil(lines.length / 100) }, (_, at) => {
    const block = lines.slice(at * 100, at * 100 + 100);
    return `${String(block.length)} beginbfchar\n${block.join('\n')}\nendbfchar`;
  });
  return [
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap',
    '/CMapName /Letters def /CMapType 2 def',
    `1 begincodespacerange <${'0'.repeat(digits)}> <${'F'.repeat(digits)}> endcodespacerange`,
    ...blocks,
    'endcmap end end',
  ].join('\n');
}
