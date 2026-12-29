import { latin, readOperators, stringBytes, type Token } from '../redact/content.ts';

/** What a font says about its signs: letters by the number that a page writes for a sign. */
export type Letters = ReadonlyMap<number, string>;

/** A table can name every number of two bytes many times over. More is not read. */
const MOST_ENTRIES = 200_000;
/** More letters than the standard allows for one sign. */
const LONGEST = 256;

/**
 * Reads a table "ToUnicode". Undefined for one that builds on another, which we do not know, and for one
 * that no program would write.
 */
export function readTable(table: Uint8Array, size: 1 | 2): Map<number, string> | undefined {
  const letters = new Map<number, string>();
  const highest = size === 1 ? 0xff : 0xffff;
  const state = { left: MOST_ENTRIES, isKnown: true };
  const number = (token: Token | undefined) =>
    token?.kind === 'hex'
      ? stringBytes(table, token).reduce((sum, byte) => sum * 256 + byte, 0)
      : undefined;
  const signs = (token: Token | undefined) =>
    token?.kind === 'hex' ? unitsOf(stringBytes(table, token)) : undefined;
  const add = (code: number, units: readonly number[] | undefined) => {
    if (units === undefined || code > highest) return;
    if (state.left-- <= 0 || units.length > LONGEST) state.isKnown = false;
    else letters.set(code, String.fromCharCode(...units));
  };
  readOperators(table, (operator, operands) => {
    if (operator === 'usecmap') state.isKnown = false;
    if (operator === 'endbfchar')
      for (let at = 0; at + 1 < operands.length; at += 2) {
        const code = number(operands[at]);
        if (code !== undefined) add(code, signs(operands[at + 1]));
      }
    if (operator !== 'endbfrange') return;
    for (let at = 0; at + 2 < operands.length;) {
      const [first, last] = [number(operands[at]), number(operands[at + 1])];
      const next = operands[at + 2];
      at += 3;
      if (first === undefined || last === undefined || next === undefined) continue;
      if (latin(table, next.start, next.end) === '[') {
        for (let code = first; operands[at]?.kind === 'hex'; code++)
          add(code, signs(operands[at++]));
        // The bracket that closes the list.
        at++;
        continue;
      }
      const start = signs(next);
      if (start === undefined || start.length === 0) continue;
      const end = start.at(-1) ?? 0;
      for (let code = first; code <= Math.min(last, highest) && state.isKnown; code++)
        add(code, [...start.slice(0, -1), (end + code - first) & 0xffff]);
    }
  });
  return state.isKnown ? letters : undefined;
}

/** Two bytes for each unit. Some programs write a Latin letter as one. */
const unitsOf = (bytes: readonly number[]): number[] =>
  bytes.length === 1
    ? [...bytes]
    : Array.from(
        { length: bytes.length >> 1 },
        (_, at) => (bytes[at * 2] ?? 0) * 256 + (bytes[at * 2 + 1] ?? 0),
      );

const hex = (value: number, digits: number) =>
  value.toString(16).toUpperCase().padStart(digits, '0');

/** A table as the standard describes it, with one line for each sign. */
export function writeTable(letters: Letters, size: 1 | 2): Uint8Array<ArrayBuffer> {
  const digits = size * 2;
  const lines = [...letters].map(([code, text]) => {
    const units = Array.from({ length: text.length }, (_, at) => hex(text.charCodeAt(at), 4));
    return `<${hex(code, digits)}> <${units.join('')}>`;
  });
  // A block holds a hundred at most.
  const blocks = Array.from({ length: Math.ceil(lines.length / 100) }, (_, at) => {
    const block = lines.slice(at * 100, at * 100 + 100);
    return `${String(block.length)} beginbfchar\n${block.join('\n')}\nendbfchar`;
  });
  return new TextEncoder().encode(
    [
      '/CIDInit /ProcSet findresource begin',
      '12 dict begin',
      'begincmap',
      '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
      '/CMapName /Adobe-Identity-UCS def',
      '/CMapType 2 def',
      '1 begincodespacerange',
      `<${'0'.repeat(digits)}> <${'F'.repeat(digits)}>`,
      'endcodespacerange',
      ...blocks,
      'endcmap',
      'CMapName currentdict /CMap defineresource pop',
      'end',
      'end',
    ].join('\n'),
  );
}
