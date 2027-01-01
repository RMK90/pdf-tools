import type * as mupdf from 'mupdf';
import { fontObject, widthOf } from '../text/embed.ts';
import { freeName } from './contents.ts';
import type { PageFont } from './font.ts';
import type { Near } from './near.ts';
import type { OwnFont } from './own-fonts.ts';
import type { LineLetter } from './page-lines.ts';
import type { Content, Show } from './walk.ts';
import type { Named } from './write.ts';

type PDFObject = mupdf.PDFObject;

/** For a line that is set in fonts of ours: which one takes the place of each font in it. */
export type Stands = ReadonlyMap<PageFont, Near>;

const glyphOf = ({ font }: OwnFont, letter: string) =>
  font.encodeCharacter(letter.codePointAt(0) ?? 0);

export const hasLetter = ({ own }: Near, letter: string): boolean => glyphOf(own, letter) !== 0;

/** How wide letters are on the page, written in a font of ours like one of the file. */
export function widthInOurs({ own, size, stretch }: Near, text: string, show: Show): number {
  const unit = Math.hypot(show.matrix[0], show.matrix[1]) * show.stretch * stretch;
  return Array.from(text).reduce((sum, letter) => {
    const width = (widthOf(own, glyphOf(own, letter)) / 1000) * show.size * size;
    return sum + (width + show.letterSpace) * unit;
  }, 0);
}

/** The letters of a line that is set in fonts of ours, for what has to be in the file. */
export interface InOurs {
  readonly near: Near;
  readonly text: string;
}

interface Embedded {
  readonly reference: PDFObject;
  readonly codes: ReadonlyMap<string, number>;
}

/** The fonts of ours in one document, each once and with no more letters than are written with it. */
export class OurFonts {
  /** By the font itself, since a narrow line can share it with a usual one. */
  readonly #fonts = new Map<mupdf.Font, Embedded>();
  readonly #names = new Map<Content, Map<string, PDFObject>>();

  constructor(mu: typeof mupdf, document: mupdf.PDFDocument, all: readonly InOurs[]) {
    for (const [font, used] of Map.groupBy(all, ({ near }) => near.own.font)) {
      const own = used[0]?.near.own;
      if (own === undefined) continue;
      const letters = [...new Set(used.flatMap(({ text }) => [...Array.from(text), ' ']))].sort();
      const entries = letters.map((text, nth) => {
        const glyph = glyphOf(own, text);
        return { code: own.isBuiltIn ? glyph : nth + 1, glyph, text };
      });
      this.#fonts.set(font, {
        reference: document.addObject(fontObject(mu, document, own, entries)),
        codes: new Map(entries.map(({ text, code }) => [text, code])),
      });
    }
  }

  codeOf({ own }: Near, letter: string): number {
    const code = this.#fonts.get(own.font)?.codes.get(letter);
    if (code === undefined) throw new Error('A letter was not asked for');
    return code;
  }

  /** As the content that holds this letter writes the font from now on. */
  named({ own, size, stretch }: Near, { glyph: { show } }: LineLetter): Named {
    const names = this.#names.get(show.content) ?? new Map<string, PDFObject>();
    this.#names.set(show.content, names);
    const reference = this.#fonts.get(own.font)?.reference;
    if (reference === undefined) throw new Error('A font was not asked for');
    let [name] = [...names].find(([, one]) => one === reference) ?? [];
    if (name === undefined) {
      name = freeName(show.content, names, 'Font');
      names.set(name, reference);
    }
    return { name, size: show.size * size, step: 2, stretch: show.stretch * stretch };
  }

  /** What each piece of content has to know. */
  names(): ReadonlyMap<Content, ReadonlyMap<string, PDFObject>> {
    return this.#names;
  }
}
