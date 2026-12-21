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
