import type { PixelSize } from './model.ts';
import { createTranslator, type Locale } from '@pdf-tools/i18n/words';

const KB = 1000;
const MB = 1000 * KB;

/**
 * A file size as people read it, with Western digits. The unit words come from the catalogue, so
 * that every page spells them alike: Intl spells megabytes otherwise in Arabic. Under a kilobyte the
 * bytes are counted, so that a small file never reads as "0 KB".
 */
export function formatBytes(locale: Locale, bytes: number): string {
  if (bytes < KB) return createTranslator(locale)('size.bytes', { count: Math.round(bytes) });
  const [value, unit] =
    bytes < MB
      ? ([bytes / KB, 'size.kilobytes'] as const)
      : ([bytes / MB, 'size.megabytes'] as const);
  const number = new Intl.NumberFormat(locale, {
    maximumFractionDigits: value < 10 ? 1 : 0,
    numberingSystem: 'latn',
  }).format(value);
  return createTranslator(locale)(unit, { value: number });
}

/**
 * How much smaller a file got, as a percentage. Rounded down, with one decimal below 1%, so that
 * a small saving never reads as none and a large one never as all of it.
 */
export function formatSaving(locale: Locale, before: number, after: number): string {
  const share = (before - after) / before;
  const digits = share < 0.01 ? 1 : 0;
  const scale = 100 * 10 ** digits;
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: digits,
    numberingSystem: 'latn',
  }).format(Math.floor(share * scale) / scale);
}

/** Width and height, always in this order and from left to right, as cameras and forms write it. */
export const formatPixels = ({ width, height }: PixelSize): string =>
  `${String(width)}\u00A0×\u00A0${String(height)}`;
