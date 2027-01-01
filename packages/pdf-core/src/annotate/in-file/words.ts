import type * as mupdf from 'mupdf';
import type { FileWords } from './report.ts';

/** What an entry of the file says, or nothing. */
export const said = (from: mupdf.PDFObject, key: string): string => {
  const value = from.get(key);
  // Acrobat ends its lines with "\r".
  return value.isString() ? value.asString().replace(/\r\n?/g, '\n') : '';
};

/** Of a mark or a reply, as the file has it. */
export function wordsOf(mark: mupdf.PDFObject): FileWords {
  const text = said(mark, 'Contents') || plainOf(richOf(mark));
  const author = said(mark, 'T').trim();
  const date = dateOf(said(mark, 'M')) ?? dateOf(said(mark, 'CreationDate'));
  return {
    text: text.trimEnd(),
    ...(author === '' ? {} : { author }),
    ...(date === undefined ? {} : { date }),
  };
}

function richOf(mark: mupdf.PDFObject): string {
  const value = mark.get('RC');
  if (!value.isStream()) return said(mark, 'RC');
  const buffer = value.readStream();
  try {
    return buffer.asString();
  } finally {
    buffer.destroy();
  }
}

const ENTITIES: Readonly<Record<string, string>> = {
  ...{ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' },
};
/** The words of a text with a look of its own, which is a small web page. */
export function plainOf(rich: string): string {
  return rich
    .replace(/<\?[\s\S]*?\?>|<(head|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\b[^>]*>|<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(
      /&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi,
      (all: string, hex?: string, decimal?: string, name?: string) => {
        if (name !== undefined) return ENTITIES[name.toLowerCase()] ?? all;
        const code = hex === undefined ? Number(decimal) : Number.parseInt(hex, 16);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      },
    )
    .trim();
}

/** "D:20240517093000+02'00'" as "2024-05-17T09:30:00+02:00", with as much of it as is there. */
export function dateOf(text: string): string | undefined {
  const found =
    /^\s*(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?(?:\d{2})?)?/.exec(
      text,
    );
  if (found === null) return undefined;
  const [, year = '', month = '01', day = '01', hour = '00', minute = '00', second = '00', zone] =
    found;
  const away = /^([+-]\d{2})'?(\d{2})?/.exec(zone ?? '');
  const at =
    `${year}-${month}-${day}T${hour}:${minute}:${second}` +
    (away === null ? 'Z' : `${away[1] ?? ''}:${away[2] ?? '00'}`);
  return Number.isNaN(Date.parse(at)) ? undefined : at;
}
