import type * as mupdf from 'mupdf';
import {
  edited,
  latin,
  nameOf,
  readOperators,
  stringBytes,
  type Edit,
  type Token,
} from './content.ts';
import { widthOf } from './fonts.ts';

type PDFObject = mupdf.PDFObject;

const isString = ({ kind }: Token) => kind === 'string' || kind === 'hex';
/** A string as it is written in a page: plain letters where they need no escaping. */
const inWords = (bytes: readonly number[]): string =>
  bytes.every((byte) => byte >= 32 && byte < 127 && byte !== 40 && byte !== 41 && byte !== 92)
    ? `(${String.fromCharCode(...bytes)})`
    : `<${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}>`;

/**
 * Writes each letter as an instruction of its own. When the engine takes one letter out of a string, it
 * forgets its width, and the rest of the line moves up. In narrow or spaced text it also counts wrongly
 * inside a list of strings, even if nothing goes. Between instructions it writes places, which are right.
 */
export function lettersApart(content: Uint8Array, resources: PDFObject): Uint8Array {
  const edits: Edit[] = [];
  const saved: (1 | 2 | undefined)[] = [];
  /** Bytes of a letter in the font of now, or undefined when nobody can tell. */
  let size: 1 | 2 | undefined;
  const use = (font: PDFObject | undefined) => {
    size = font?.isDictionary() === true ? widthOf(font) : undefined;
  };
  const lettersOf = (token: Token, step: number): string[] => {
    const bytes = stringBytes(content, token);
    return Array.from({ length: Math.ceil(bytes.length / step) }, (_, at) =>
      inWords(bytes.slice(at * step, (at + 1) * step)),
    );
  };
  readOperators(content, (operator, operands, start, end) => {
    const [first, second, third] = operands;
    if (operator === 'q') saved.push(size);
    else if (operator === 'Q') size = saved.pop();
    else if (operator === 'Tf' && first?.kind === 'name')
      use(resources.get('Font', nameOf(content, first)));
    else if (operator === 'gs' && first?.kind === 'name') {
      const font = resources.get('ExtGState', nameOf(content, first), 'Font', 0);
      if (font.isDictionary()) use(font);
    }
    if (size === undefined) return;
    const step = size;
    const show = (token: Token, before = '') => {
      const letters = lettersOf(token, step).map((letter) => `${letter}Tj`);
      edits.push({ start, end, text: `${before}${letters.join('\n')}` });
    };
    const raw = (token: Token) => latin(content, token.start, token.end);
    if (operator === 'Tj' && first !== undefined && isString(first)) show(first);
    else if (operator === "'" && first !== undefined && isString(first)) show(first, 'T*\n');
    else if (operator === '"' && first && second && third !== undefined && isString(third))
      show(third, `${raw(first)} Tw ${raw(second)} Tc T*\n`);
    else if (operator === 'TJ') {
      const shown: string[] = [];
      let gap = '';
      for (const token of operands) {
        if (token.kind === 'number') gap += `${raw(token)} `;
        if (!isString(token)) continue;
        for (const letter of lettersOf(token, step)) {
          shown.push(gap === '' ? `${letter}Tj` : `[${gap}${letter}]TJ`);
          gap = '';
        }
      }
      if (shown.length === 0) return;
      // A gap at the end moves what follows.
      const last = gap === '' ? [] : [`[${gap}]TJ`];
      edits.push({ start, end, text: [...shown, ...last].join('\n') });
    }
  });
  return edits.length === 0 ? content : edited(content, edits);
}

/** Joins strings that are shown one after another, as "lettersApart" and the engine leave them. */
export function joinedStrings(content: Uint8Array): Uint8Array {
  const edits: Edit[] = [];
  interface Run {
    readonly start: number;
    end: number;
    count: number;
    readonly parts: (number[] | string)[];
  }
  let run: Run | undefined;
  const close = () => {
    if (run !== undefined && run.count > 1) {
      const [only, ...others] = run.parts;
      const text =
        typeof only === 'object' && others.length === 0
          ? `${inWords(only)}Tj`
          : `[${run.parts.map((part) => (typeof part === 'string' ? part : inWords(part))).join('')}]TJ`;
      edits.push({ start: run.start, end: run.end, text });
    }
    run = undefined;
  };
  readOperators(content, (operator, operands, start, end) => {
    if (operator !== 'Tj' && operator !== 'TJ') {
      close();
      return;
    }
    run ??= { start, end, count: 0, parts: [] };
    run.end = end;
    run.count++;
    for (const token of operands) {
      const last = run.parts.at(-1);
      if (isString(token)) {
        const bytes = stringBytes(content, token);
        if (typeof last === 'object') last.push(...bytes);
        else run.parts.push(bytes);
      } else if (token.kind === 'number') {
        const number = latin(content, token.start, token.end);
        if (typeof last === 'string') run.parts[run.parts.length - 1] = `${last} ${number}`;
        else run.parts.push(number);
      }
    }
  });
  close();
  return edits.length === 0 ? content : edited(content, edits);
}
