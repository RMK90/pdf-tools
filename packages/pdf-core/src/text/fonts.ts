import * as mupdf from 'mupdf';

export type FontName = 'arabic' | 'latin';

export interface TextFont {
  readonly font: mupdf.Font;
  /** The TrueType file, from which the letters used go into a document. */
  readonly file: Uint8Array;
  /** As other programs show it in a list of fonts. */
  readonly title: string;
}

export type TextFonts = Readonly<Record<FontName, TextFont>>;

const TITLES = { arabic: 'Vazirmatn-Regular', latin: 'NotoSans-Regular' } as const;

/**
 * The engine keeps a font by its name for as long as it runs, so the fonts are loaded once and
 * then shared by all documents.
 */
let loaded: TextFonts | undefined;

/** Prepares the two fonts that text is written with (docs/spikes/S10-text.md). */
export function loadFonts(files: () => Readonly<Record<FontName, Uint8Array>>): TextFonts {
  if (loaded !== undefined) return loaded;
  const bytes = files();
  const load = (name: FontName): TextFont => ({
    font: new mupdf.Font(name, bytes[name]),
    file: bytes[name],
    title: TITLES[name],
  });
  loaded = { arabic: load('arabic'), latin: load('latin') };
  return loaded;
}
