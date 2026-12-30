import type { ZipEntry } from './report.ts';

/**
 * Names in a ZIP. Old ones do not say in which letters they are written, and any of them can try to look
 * like something else.
 */

/** The upper halves of two tables of DOS. Windows still writes names so: CP437 in the West, CP720 in Arabic. */
const UPPER = {
  cp437:
    'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00A0',
  cp720:
    '\u0080\u0081éâ\u0084à\u0086çêëèïî\u008D\u008E\u008F\u0090ّْô¤ـûùءآأؤ£إئابةتثجحخدذرزسشص«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀ضطظعغفµقكلمنهوىي≡ًٌٍَُِ≈°∙·√ⁿ²■\u00A0',
} as const;

export const nameEncodings = ['utf-8', 'cp437', 'cp720', 'windows-1256'] as const;
export type NameEncoding = (typeof nameEncodings)[number];

export function decodeName(name: Uint8Array, encoding: NameEncoding): string {
  if (encoding === 'utf-8' || encoding === 'windows-1256')
    return new TextDecoder(encoding, { ignoreBOM: true }).decode(name);
  const upper = UPPER[encoding];
  return Array.from(name, (byte) =>
    byte < 128 ? String.fromCharCode(byte) : (upper[byte - 128] ?? '\uFFFD'),
  ).join('');
}

const isUtf8 = (name: Uint8Array) => {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(name);
    return true;
  } catch {
    return false;
  }
};

/** Letters that stand beside others of their kind, less the signs that no name holds. */
function likelihood(names: readonly string[]): number {
  const all = names.join('\n');
  const count = (pattern: RegExp) => all.match(pattern)?.length ?? 0;
  const arabic = count(/(?<=[\u0621-\u064A])[\u0621-\u064A]/g);
  // Two of these beside each other are rare in any language of the West.
  const western = count(/[à-öø-ÿÀ-ÖØ-ßñ](?![à-öø-ÿÀ-ÖØ-ßñ])/g) * 0.5;
  const strange = count(/[\u2000-\u2BFF\uFFFD¡-¿÷×ƒ\p{Cc}\u0370-\u03FF]/gu) - names.length + 1;
  return arabic + western - strange * 2;
}

/**
 * The letters of names that do not say. A guess, which a person can change. UTF-8 cannot be met by chance,
 * and of the others the one wins that makes words.
 */
export function guessEncoding(names: readonly Uint8Array[]): NameEncoding {
  const beyond = names.filter((name) => name.some((byte) => byte > 127));
  if (beyond.every(isUtf8)) return 'utf-8';
  const rated = (['cp437', 'cp720', 'windows-1256'] as const).map((encoding) => ({
    encoding,
    rate: likelihood(beyond.map((name) => decodeName(name, encoding))),
  }));
  return rated.reduce((best, one) => (one.rate > best.rate ? one : best)).encoding;
}

/** Signs that are not seen and change how a name looks. "photo\u202Egpj.exe" is shown as "photoexe.jpg". */
const UNSEEN = /[\p{Cc}\u061C\u200B\u200E\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/gu;

/** A name in pieces: letters, and signs that are to be shown by their number, such as "U+202E". */
export function namePieces(name: string): { readonly text: string; readonly isSign: boolean }[] {
  const pieces: { text: string; isSign: boolean }[] = [];
  let at = 0;
  for (const { 0: sign, index } of name.matchAll(UNSEEN)) {
    if (index > at) pieces.push({ text: name.slice(at, index), isSign: false });
    const number = (sign.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
    pieces.push({ text: `U+${number}`, isSign: true });
    at = index + sign.length;
  }
  if (at < name.length) pieces.push({ text: name.slice(at), isSign: false });
  return pieces;
}

const FORBIDDEN = /[:*?"<>|]/g;
/** Names of devices, which Windows does not give to a file. */
const DEVICE = /^(?:con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i;

/** The name to save it by: the last part alone, so that it can lead nowhere, and nothing unseen in it. */
export function saveName(name: string): string {
  const last = name.split(/[/\\]/).findLast((part) => part.trim() !== '') ?? '';
  const own = last
    .replace(UNSEEN, '')
    .replace(FORBIDDEN, '-')
    .trim()
    .replace(/[\s.]+$/, '')
    .replace(DEVICE, '_$&');
  return own === '' ? 'file' : own;
}

/** The ending that a system goes by, with its dot. Empty if there is none. */
export const endingOf = (name: string): string => /[^.]\.([^.]+)$/.exec(name)?.[0].slice(1) ?? '';

/** Whether the path leads out of the folder it is opened in, or names a place on a disk. */
export const leadsElsewhere = (name: string): boolean =>
  /^(?:[/\\]|[a-z]:)|(?:^|[/\\])\.\.(?:[/\\]|$)/i.test(name);

/** Endings of files that do something when they are opened, on some system. */
const RUNS =
  /\.(?:exe|com|bat|cmd|msi|msix|appx|scr|pif|cpl|js|jse|mjs|vbs|vbe|wsf|wsh|hta|ps1|psm1|jar|lnk|url|reg|inf|dll|sh|command|app|pkg|dmg|apk|ipa|deb|rpm|run|bin|py|docm|dotm|xlsm|xltm|xlam|pptm|potm|ppam|ppsm|scf|chm|iso|img|vhdx?)$/i;
export const runsWhenOpened = (name: string): boolean => RUNS.test(name);

export const isZipName = (name: string): boolean => /\.zip$/i.test(name);

/**
 * Whether all that a locked ZIP holds is another ZIP, by its name. So "zip" hides the names of files, and
 * so do people by hand.
 */
export function holdsLockedZip(entries: readonly ZipEntry[], encoding: NameEncoding): boolean {
  const [only, ...others] = entries.filter(({ isFolder }) => !isFolder);
  if (only?.locked === undefined || others.length > 0) return false;
  return isZipName(saveName(decodeName(only.name, only.isUtf8 ? 'utf-8' : encoding)));
}
