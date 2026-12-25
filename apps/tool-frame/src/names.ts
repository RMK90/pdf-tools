/** Letters kept of the name of the chosen file, so that results fit in every file system. */
const MAX_LETTERS = 80;
/** Separators of folders, and characters that Windows does not allow in names. */
const FORBIDDEN = /[/\\:*?"<>|]/g;
/**
 * Control characters and marks of direction, which can disguise a name. Joiners stay: Persian and
 * emoji need them.
 */
const HIDDEN = /[\p{Cc}\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

/**
 * The name of a result: the name of the chosen file and what was done, such as
 * "report-rotated.pdf". Made on the device and never written into the file.
 */
export function resultName(input: string, suffix: string): string {
  const base = input
    .replace(HIDDEN, '')
    .trim()
    .replace(/\.(pdf|jpe?g|jpe|jfif|png|webp|avif|gif|bmp|hei[cf])$/i, '')
    .replace(FORBIDDEN, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '');
  const letters = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(base);
  const kept = Array.from(letters, ({ segment }) => segment)
    .slice(0, MAX_LETTERS)
    .join('');
  return `${kept === '' ? 'document' : kept}${suffix}`;
}
