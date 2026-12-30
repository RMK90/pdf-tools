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
    const [isSerif, isMono] = [isSerifFont(font, name), font.isMono() || MONO.test(name)];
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
                  widths: new Map(
                    [...widths].map(([letter, { sum, count }]) => [
                      letter,
                      Math.round((sum / count) * 1000) / 1000,
                    ]),
                  ),
                },
              ] as const,
            ];
      }),
    );
  }
}

/** A part of a font has a sign of six letters before its name. */
const plainName = (name: string) => name.replace(/^(?:[A-Z]{6}\+)+/, '');
const SERIF =
  /times|(?<!sans[ -]?)serif|roman|georgia|garamond|cambria|palatino|bookman|century|minion/i;
const SANS = /arial|helvetica|sans|calibri|verdana|tahoma|gothic|futura|univers|frutiger|segoe/i;
const MONO = /courier|consol|mono(?!type)|typewriter/i;
const isSerifFont = (font: mupdf.Font, name: string) =>
  SERIF.test(name) || (font.isSerif() && !SANS.test(name));
