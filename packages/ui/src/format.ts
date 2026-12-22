import type { Locale } from '@pdf-tools/i18n';

const KB = 1000;
const MB = 1000 * KB;

/** A file size as people read it, in the units and words of the language, with Western digits. */
export function formatBytes(locale: Locale, bytes: number): string {
  const [value, unit] = bytes < MB ? [bytes / KB, 'kilobyte'] : [bytes / MB, 'megabyte'];
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: value < 10 ? 1 : 0,
    numberingSystem: 'latn',
  }).format(value);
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
