import { isolate, type PhotoToolWords } from '@pdf-tools/i18n/words';
import type { PhotoMeasure } from './id-photo-plan.ts';

/**
 * Width and height, from left to right in every language, as offices write them. "isolate" leaves
 * that to the text around where a value has no letters.
 */
export const fromTheLeft = (size: string): string => `\u2066${size}\u2069`;

/** The same for the sizes in a text. Names of pages, as "4x6cm", have a letter there and stay. */
export const sizesFromTheLeft = (text: string): string =>
  text.replace(/\d+(?:[.,]\d+)* ?[×*] ?\d+(?:[.,]\d+)*/g, (size) => fromTheLeft(size));

/** Puts values into a text of the ID photo mode, each in its own direction. */
export const filled = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = String(values[name] ?? '');
    return value.startsWith('\u2066') ? value : isolate(value);
  });

/** "35 × 45 mm", "2 × 2 in", "600 × 600 pixels". For the tool and for the tables of its pages. */
export function measureText(
  locale: string,
  words: Pick<PhotoToolWords, 'mm' | 'cm' | 'inch' | 'pixels'>,
  { unit, width, height }: PhotoMeasure,
  isInCm = false,
): string {
  const numbers = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    numberingSystem: 'latn',
    useGrouping: false,
  });
  const scale = isInCm ? 10 : 1;
  const size = fromTheLeft(
    `${numbers.format(width / scale)}\u00A0×\u00A0${numbers.format(height / scale)}`,
  );
  if (unit === 'px') return filled(words.pixels, { pixels: size });
  return filled(unit === 'in' ? words.inch : isInCm ? words.cm : words.mm, { size });
}
