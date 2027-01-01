/** Kept apart from the engine, which the page and the start of the worker do not load. */
export const LINE_FONTS = [
  'sansRegular',
  'sansBold',
  'sansItalic',
  'sansBoldItalic',
  'serifRegular',
  'serifBold',
  'serifItalic',
  'serifBoldItalic',
] as const;
export type LineFontName = (typeof LINE_FONTS)[number];

/** One of each for every font that a changed line can be set in, besides those inside the engine. */
export type LineFontSet<Font> = Readonly<Record<LineFontName, Font>>;

/** The same set with something else for each font. */
export const mapLineFonts = <From, To>(
  files: LineFontSet<From>,
  to: (font: From) => To,
): LineFontSet<To> =>
  Object.fromEntries(LINE_FONTS.map((name) => [name, to(files[name])])) as Record<LineFontName, To>;
