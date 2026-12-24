/** Kept apart from the engine, which the page and the start of the worker do not load. */
export type Script = 'arabic' | 'latin';
export type FontName = Script | `${Script}Bold`;

/** One of each for every font. Bold is there only for tools that offer it. */
export type FontSet<Font> = Readonly<Record<Script, Font> & Partial<Record<`${Script}Bold`, Font>>>;

/** The same set with something else for each font. */
export function mapFonts<From, To>(
  { arabic, latin, arabicBold, latinBold }: FontSet<From>,
  to: (font: From, name: FontName) => To,
): FontSet<To> {
  return {
    arabic: to(arabic, 'arabic'),
    latin: to(latin, 'latin'),
    ...(arabicBold === undefined ? {} : { arabicBold: to(arabicBold, 'arabicBold') }),
    ...(latinBold === undefined ? {} : { latinBold: to(latinBold, 'latinBold') }),
  };
}
