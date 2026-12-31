import type * as mupdf from 'mupdf';
import type { FontFacts, LetterLook } from '@pdf-tools/reading';

interface Known {
  readonly look: LetterLook;
  /** How far each letter moves on, added up, and how often it was seen. */
  readonly widths: Map<string, { sum: number; count: number }>;
}

/** The fonts of a file, for the layout. Parts of one font are one. */
export class FontStore {
  readonly #known = new Map<string, Known>();
  readonly #facts: Omit<FontFacts, 'widths'>[] = [];
  /** By their place in memory, for one page: asking for a name costs time, and later pages use a place again. */
  readonly #onPage = new Map<number, Known>();

  beginPage(): void {
    this.#onPage.clear();
  }

  /** Also from the short names of weights, which the text alone does not know. */
  styleOf(font: mupdf.Font): { readonly isBold: boolean; readonly isItalic: boolean } {
    const name = font.getName();
    return {
      isBold: font.isBold() || isBoldName(name),
      isItalic: font.isItalic() || isItalicName(name),
    };
  }

  add(
    font: mupdf.Font,
    { isBold, isItalic }: { readonly isBold: boolean; readonly isItalic: boolean },
    letter: string,
    size: number,
    quad: readonly number[],
  ): LetterLook {
    const pointer = font.pointer as unknown as number;
    const known = this.#onPage.get(pointer) ?? this.#find(font, isBold, isItalic);
    this.#onPage.set(pointer, known);
    const width = Math.hypot((quad[2] ?? 0) - (quad[0] ?? 0), (quad[3] ?? 0) - (quad[1] ?? 0));
    if (size > 0) {
      const own = known.widths.get(letter);
      if (own === undefined) known.widths.set(letter, { sum: width / size, count: 1 });
      else {
        own.sum += width / size;
        own.count++;
      }
    }
    return known.look;
  }

  #find(font: mupdf.Font, isBold: boolean, isItalic: boolean): Known {
    const name = plainName(font.getName());
    const isSerif = isSerifName(name, font.isSerif());
    const isMono = font.isMono() || MONO.test(name);
    const key = [name, isBold, isItalic, isSerif, isMono].join(' ');
    const known = this.#known.get(key);
    if (known !== undefined) return known;
    const own: Known = { look: { font: this.#facts.length }, widths: new Map() };
    this.#facts.push({ name, isSerif, isMono });
    this.#known.set(key, own);
    return own;
  }

  get fonts(): ReadonlyMap<number, FontFacts> {
    return new Map(
      [...this.#known.values()].flatMap(({ look, widths }, at) => {
        const facts = this.#facts[at];
        return facts === undefined || look.font === undefined
          ? []
          : [
              [
                look.font,
                {
                  ...facts,
                  isMono: facts.isMono || isEven(widths),
                  isSerif: facts.isSerif && (SERIF.test(facts.name) || !isArabicFont(widths)),
                  widths: typedWidths(widths),
                },
              ] as const,
            ];
      }),
    );
  }
}

/** Whether every letter is as wide as the next, also the narrow ones: many files do not say it of their font. */
function isEven(widths: Known['widths']): boolean {
  const latin = [...widths].filter(([sign]) => /^[a-z]$/i.test(sign));
  if (latin.length < 5 || !latin.some(([sign]) => /[fijlrtI]/.test(sign))) return false;
  const wide = latin.map(([, { sum, count }]) => sum / count);
  return Math.min(...wide) > Math.max(...wide) * 0.98;
}

/** The engine says of every font whose file is silent that it has serifs. In Arabic that says nothing. */
function isArabicFont(widths: Known['widths']): boolean {
  let [arabic, all] = [0, 0];
  for (const [sign, { count }] of widths) {
    if (/\p{L}/u.test(sign)) all += count;
    if (/\p{Script=Arabic}/u.test(sign)) arabic += count;
  }
  return arabic > all / 2;
}

/**
 * By the letters that people type. Fonts can name the shapes of an Arabic letter instead: they count as often
 * as they stand in the text, and a sign for two letters gives each of them its half.
 */
function typedWidths(widths: Known['widths']): Map<string, number> {
  const typed = new Map<string, { sum: number; count: number }>();
  for (const [sign, { sum, count }] of widths) {
    const letters = SHAPE.test(sign) ? Array.from(sign.normalize('NFKC')) : [sign];
    for (const letter of letters) {
      const own = typed.get(letter) ?? { sum: 0, count: 0 };
      typed.set(letter, { sum: own.sum + sum / letters.length, count: own.count + count });
    }
  }
  return new Map(
    [...typed].map(([letter, { sum, count }]) => [letter, Math.round((sum / count) * 1000) / 1000]),
  );
}
const SHAPE = /^[\uFB00-\uFDFF\uFE70-\uFEFC]$/u;

/** A part of a font has a sign of six letters before its name. */
const plainName = (name: string) => name.replace(/^(?:[A-Z]{6}\+)+/, '');
const SERIF =
  /times|(?<!sans[ -]?)serif|roman|georgia|garamond|cambria|palatino|bookman|century|minion/i;
const SANS =
  /arial|helvetica|sans|calibri|verdana|tahoma|gothic|grotes[kq]|futura|univers|frutiger|segoe/i;
const MONO = /courier|consol|mono(?!type)|typewriter/i;
/** The engine says it of every font whose file is silent. "Roman" is also what the plain style is called. */
export const isSerifName = (name: string, isSaid: boolean): boolean =>
  !SANS.test(name) && (isSaid || SERIF.test(name));

/** Families that number their weights write them short: "75Bd", "95Blk", "76BdIt". */
export const isBoldName = (name: string): boolean =>
  /bold|black|heavy/i.test(name) ||
  /(?:[-,\d]|Cn|Cd|Ex)(?:Bd|Blk|Hv|Heav|Dm|Demi)(?![a-z])/.test(name);
export const isItalicName = (name: string): boolean =>
  /italic|oblique/i.test(name) || /(?:[-,\d]|Bd|Blk|Hv|Md|Lt|Cn)It(?![a-z])/.test(name);
