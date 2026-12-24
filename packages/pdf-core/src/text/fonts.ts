import * as mupdf from 'mupdf';
import { EngineError } from '../engine.ts';
import { mapFonts, type FontName, type FontSet } from './font-set.ts';

export interface TextFont {
  readonly font: mupdf.Font;
  /** The TrueType file, from which the letters used go into a document. */
  readonly file: Uint8Array;
  /** As other programs show it in a list of fonts. */
  readonly title: string;
  /** How thick its stems are, in thousandths of its size. For programs that have to replace it. */
  readonly stem: number;
}

export type TextFonts = FontSet<TextFont>;

const ABOUT = {
  arabic: { title: 'Vazirmatn-Regular', stem: 80 },
  latin: { title: 'NotoSans-Regular', stem: 80 },
  arabicBold: { title: 'Vazirmatn-Bold', stem: 140 },
  latinBold: { title: 'NotoSans-Bold', stem: 140 },
} as const satisfies Record<FontName, Omit<TextFont, 'font' | 'file'>>;

/**
 * The engine keeps a font by its name for as long as it runs, so the fonts are loaded once and
 * then shared by all documents.
 */
let loaded: TextFonts | undefined;

/** Prepares the fonts that text is written with (docs/spikes/S10-text.md). */
export function loadFonts(files: () => FontSet<Uint8Array>): TextFonts {
  loaded ??= mapFonts(files(), (file, name) => ({
    font: new mupdf.Font(name, file),
    file,
    ...ABOUT[name],
  }));
  return loaded;
}

export function fontNamed(fonts: TextFonts, name: FontName): TextFont {
  const font = fonts[name];
  // Never another font instead: people would see something else than they chose.
  if (font === undefined) throw new EngineError('engine-failure');
  return font;
}
