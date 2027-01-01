import type * as mupdf from 'mupdf';
import type { FontSource } from '../text/embed.ts';
import type { LineFontName, LineFontSet } from '../text/line-font-set.ts';

/** A font of ours that can stand in for one of the file. */
export interface OwnFont extends FontSource {
  /** How wide it is set to begin with: 1 is as it was made. */
  readonly stretch: number;
  /** Inside the engine. Its letters have the same numbers in a file as in the font. */
  readonly isBuiltIn: boolean;
}

/** What was loaded with the tool. All of it can be missing: the fonts of the engine are always there. */
export interface OwnFontFiles {
  /** Those that text is added with. */
  readonly text?: { readonly latin: FontSource; readonly latinBold?: FontSource };
  readonly lines?: LineFontSet<Uint8Array>;
}

const STEMS = { regular: 80, bold: 140 } as const;

/**
 * The fonts inside the engine. They have the widths of Arial, Times New Roman and Courier New, and with 82% of its
 * width the first one is as wide as Arial Narrow.
 */
const BUILT_IN = [
  ['Helvetica', 'NimbusSans-Regular', 'regular', 0],
  ['Helvetica-Bold', 'NimbusSans-Bold', 'bold', 0],
  ['Helvetica-Oblique', 'NimbusSans-Italic', 'regular', -12],
  ['Helvetica-BoldOblique', 'NimbusSans-BoldItalic', 'bold', -12],
  ['Times-Roman', 'NimbusRoman-Regular', 'regular', 0],
  ['Times-Bold', 'NimbusRoman-Bold', 'bold', 0],
  ['Times-Italic', 'NimbusRoman-Italic', 'regular', -15],
  ['Times-BoldItalic', 'NimbusRoman-BoldItalic', 'bold', -15],
  ['Courier', 'NimbusMonoPS-Regular', 'regular', 0],
  ['Courier-Bold', 'NimbusMonoPS-Bold', 'bold', 0],
  ['Courier-Oblique', 'NimbusMonoPS-Italic', 'regular', -12],
  ['Courier-BoldOblique', 'NimbusMonoPS-BoldItalic', 'bold', -12],
] as const;
const NARROW = 0.82;

/** Carlito and Gelasio, cut down and renamed by "scripts/fonts/line-fonts.ts". */
const ABOUT: Record<LineFontName, readonly [title: string, stem: number, slant: number]> = {
  sansRegular: ['EvenLineSans-Regular', STEMS.regular, 0],
  sansBold: ['EvenLineSans-Bold', STEMS.bold, 0],
  sansItalic: ['EvenLineSans-Italic', STEMS.regular, -11],
  sansBoldItalic: ['EvenLineSans-BoldItalic', STEMS.bold, -11],
  serifRegular: ['EvenLineSerif-Regular', STEMS.regular, 0],
  serifBold: ['EvenLineSerif-Bold', STEMS.bold, 0],
  serifItalic: ['EvenLineSerif-Italic', STEMS.regular, -13],
  serifBoldItalic: ['EvenLineSerif-BoldItalic', STEMS.bold, -13],
};

/** The engine keeps a font by its name for as long as it runs, so each is made once for all files. */
const made = new Map<string, mupdf.Font>();
function fontOf(mu: typeof mupdf, name: string, file?: Uint8Array): mupdf.Font {
  const known = made.get(name);
  if (known !== undefined) return known;
  const font = file === undefined ? new mu.Font(name) : new mu.Font(name, file);
  made.set(name, font);
  return font;
}

/** All that a line can be set in now. Files that come later add to it. */
export function ownFonts(mu: typeof mupdf, { text, lines }: OwnFontFiles): readonly OwnFont[] {
  const builtIn = BUILT_IN.flatMap(([name, title, weight, slant]) => {
    const font = { font: fontOf(mu, name), title, stem: STEMS[weight], slant, isBuiltIn: true };
    return [
      { ...font, stretch: 1 },
      ...(name.startsWith('Helvetica') ? [{ ...font, stretch: NARROW }] : []),
    ];
  });
  const files = Object.entries(lines ?? {}) as [LineFontName, Uint8Array][];
  return [
    ...builtIn,
    ...files.map(([name, file]) => {
      const [title, stem, slant] = ABOUT[name];
      return { font: fontOf(mu, name, file), title, stem, slant, isBuiltIn: false, stretch: 1 };
    }),
    ...[text?.latin, text?.latinBold].flatMap((one) =>
      one === undefined ? [] : [{ ...one, isBuiltIn: false, stretch: 1 }],
    ),
  ];
}
