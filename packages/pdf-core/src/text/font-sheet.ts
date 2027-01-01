import * as mupdf from 'mupdf';
import { fontObject, hex, widthOf, type Entry } from './embed.ts';
import type { FontName } from './font-set.ts';
import { fontNamed, type TextFonts } from './fonts.ts';
import type { ShapedText } from './shape.ts';

interface Used {
  readonly reference: mupdf.PDFObject;
  readonly entries: Map<string, Entry>;
}

/** How far from the end of a letter the next one of its piece can begin, as a share of the size. */
const NEXT = 0.05;

/** The names of the fonts in the resources. Unlikely to be taken on a page that has its own. */
const RESOURCE = {
  arabic: 'StampArabic',
  latin: 'StampLatin',
  arabicBold: 'StampArabicBold',
  latinBold: 'StampLatinBold',
} as const satisfies Record<FontName, string>;

/**
 * The fonts of one document that text is added to. A code is made for every pair of glyph and
 * letters, so that what is copied from the page is what was typed. Call "finish" once at the end:
 * only then is it known which glyphs have to go into the file.
 */
export class FontSheet {
  readonly #document: mupdf.PDFDocument;
  readonly #fonts: TextFonts;
  readonly #used = new Map<FontName, Used>();

  constructor(document: mupdf.PDFDocument, fonts: TextFonts) {
    this.#document = document;
    this.#fonts = fonts;
  }

  /** The operators that draw shaped text with its box at the origin. */
  draw({ glyphs }: ShapedText, size: number): string {
    const byLine = Map.groupBy(glyphs, ({ line }) => line);
    return [...byLine.values()].map((own) => this.#line(own, size)).join('\n');
  }

  /**
   * In the order in which it is read. What goes on to the right, as numbers and Latin words do, is one
   * piece: placed letter by letter in a line of Arabic, the viewer of Chrome breaks numbers apart. No
   * "ActualText": Chrome turns each word of it around, and Xpdf numbers and Latin words (docs/tools/stamps.md).
   */
  #line(glyphs: ShapedText['glyphs'], size: number): string {
    const lines = ['BT'];
    let piece: { readonly y: number; codes: string; end: number } | undefined;
    let current: FontName | undefined;
    const end = () => {
      if (piece !== undefined) lines.push(`${piece.codes}] TJ`);
      piece = undefined;
    };
    for (const { font, glyph, text, x, y } of glyphs) {
      const code = hex(this.#codeOf(font, glyph, text));
      const gap = x - (piece?.end ?? Infinity);
      if (font !== current || piece?.y !== y || Math.abs(gap) > size * NEXT) {
        end();
        if (font !== current) lines.push(`/${RESOURCE[font]} ${number(size)} Tf`);
        piece = { y, codes: `1 0 0 1 ${number(x)} ${number(y)} Tm [<${code}>`, end: x };
      } else {
        const back = Math.round((-gap * 1000) / size);
        piece.codes += `${back === 0 ? '' : String(back)}<${code}>`;
        piece.end -= (back * size) / 1000;
      }
      current = font;
      piece.end += (widthOf(fontNamed(this.#fonts, font), glyph) * size) / 1000;
    }
    end();
    return [...lines, 'ET'].join('\n');
  }

  /** The fonts used so far, for the resources of what was drawn. */
  dictionary(): mupdf.PDFObject {
    const dictionary = this.#document.newDictionary();
    for (const [name, { reference }] of this.#used) dictionary.put(RESOURCE[name], reference);
    return dictionary;
  }

  finish(): void {
    for (const [name, { reference, entries }] of this.#used) {
      const source = fontNamed(this.#fonts, name);
      const font = fontObject(mupdf, this.#document, source, [...entries.values()]);
      reference.writeObject(font);
    }
  }

  #codeOf(name: FontName, glyph: number, text: string): number {
    let used = this.#used.get(name);
    if (used === undefined) {
      used = { reference: this.#document.createObject(), entries: new Map() };
      this.#used.set(name, used);
    }
    const key = `${String(glyph)} ${text}`;
    const known = used.entries.get(key);
    if (known !== undefined) return known.code;
    // Code 0 is the glyph for what is missing.
    const code = used.entries.size + 1;
    used.entries.set(key, { code, glyph, text });
    return code;
  }
}

export const number = (value: number) => String(Number(value.toFixed(3)));
