import type { PageFont } from './font.ts';
import type { LineLetter, PageLine } from './page-lines.ts';

/** Keys of a keyboard whose sign many fonts have in another shape only. */
const ALIKE: Readonly<Record<string, readonly string[]>> = {
  "'": ['\u2019'],
  '"': ['\u201D', '\u201C'],
  '\u2019': ["'"],
  '-': ['\u00AD', '\u2010', '\u2011'],
};

export interface FoundLetter {
  /** The number that the font has for it. */
  readonly code: number;
  /** What the file will say it is: for "'" it can be "’". */
  readonly letter: string;
}

/** With which numbers of its font a letter can be written on one page. */
export class Letters {
  /** Of several numbers for a letter, the one that the page uses most: others can be small capitals. */
  readonly #used = new Map<PageFont, Map<string, Map<number, number>>>();

  constructor(lines: readonly PageLine[]) {
    for (const { letter, glyph } of lines.flatMap(({ letters }) => letters)) {
      const { font } = glyph.show;
      if (letter === undefined || !font.agrees(glyph.code, letter)) continue;
      const own = this.#used.get(font) ?? new Map<string, Map<number, number>>();
      this.#used.set(font, own);
      const codes = own.get(letter) ?? new Map<number, number>();
      own.set(letter, codes);
      codes.set(glyph.code, (codes.get(glyph.code) ?? 0) + 1);
    }
  }

  /** Undefined where the font lacks it: no drawing, no width, or nothing that says which it is. */
  find(letter: string, { glyph }: LineLetter): FoundLetter | undefined {
    const { font } = glyph.show;
    for (const one of [letter, ...(ALIKE[letter] ?? [])]) {
      const [most] = [...(this.#used.get(font)?.get(one) ?? [])].sort(([, a], [, b]) => b - a);
      const code = most?.[0] ?? font.typed.get(one);
      if (code === undefined || (most === undefined && !font.hasRoom(code))) continue;
      return { code, letter: one };
    }
    return undefined;
  }

  /** All letters that the font has, with the number that the page uses for each. */
  codesOf(font: PageFont): ReadonlyMap<string, number> {
    const codes = new Map([...font.typed].filter(([, code]) => font.hasRoom(code)));
    for (const [letter, own] of this.#used.get(font) ?? []) {
      const [most] = [...own].sort(([, a], [, b]) => b - a);
      if (most !== undefined) codes.set(letter, most[0]);
    }
    return codes;
  }

  /** How wide a letter of this number is on the page, written like another one. */
  widthOf(code: number, { glyph: { show } }: LineLetter): number {
    const space = show.letterSpace + (show.font.step === 1 && code === 32 ? show.wordSpace : 0);
    const width = ((show.font.widthOf(code) / 1000) * show.size + space) * show.stretch;
    return width * Math.hypot(show.matrix[0], show.matrix[1]);
  }
}
