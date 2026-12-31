import { lettersOfName } from '../../../packages/pdf-core/src/repair-arabic/names.ts';

/** What the name of a sign in a font says: "eacute" is é, "uni0041" is A, "g12" is nothing. */

const ACCENTS: Readonly<Record<string, string>> = {
  acute: '\u0301',
  grave: '\u0300',
  circumflex: '\u0302',
  dieresis: '\u0308',
  tilde: '\u0303',
  ring: '\u030A',
  cedilla: '\u0327',
  caron: '\u030C',
};
const ACCENTED = new RegExp(`^([A-Za-z])(${Object.keys(ACCENTS).join('|')})$`);
const OTHERS: Readonly<Record<string, string>> = {
  germandbls: 'ß',
  Germandbls: 'ẞ',
  uni1E9E: 'ẞ',
  AE: 'Æ',
  ae: 'æ',
  OE: 'Œ',
  oe: 'œ',
  Oslash: 'Ø',
  oslash: 'ø',
  dotlessi: 'ı',
  ordfeminine: 'ª',
  ordmasculine: 'º',
  fi: 'fi',
  fl: 'fl',
  ff: 'ff',
  ffi: 'ffi',
  ffl: 'ffl',
  f_i: 'fi',
  f_l: 'fl',
  f_f: 'ff',
  Euro: '€',
  sterling: '£',
  section: '§',
  degree: '°',
  minus: '\u2212',
  periodcentered: '·',
  quotedblbase: '„',
  quotesinglbase: '‚',
  nbspace: '\u00A0',
  nonbreakingspace: '\u00A0',
  sfthyphen: '\u00AD',
  softhyphen: '\u00AD',
};

export function letterOfSignName(name: string): string | undefined {
  // "a.sc" is a small capital and "one.oldstyle" another drawing of 1: another look, so not the letter.
  if (/\.(?:sc|smcp|c2sc|sups|subs|sinf|numr|dnom)$/.test(name)) return undefined;
  const [own = ''] = name.split('.');
  const known = OTHERS[own];
  if (known !== undefined) return known;
  const [, letter, accent] = ACCENTED.exec(own) ?? [];
  if (letter !== undefined && accent !== undefined)
    return `${letter}${ACCENTS[accent] ?? ''}`.normalize('NFC');
  return lettersOfName(name);
}

const upper = (bytes: number[], label: string) =>
  Array.from(new TextDecoder(label).decode(Uint8Array.from(bytes)));
const FROM_128 = Array.from({ length: 128 }, (_, at) => 128 + at);
const ascii = Array.from({ length: 128 }, (_, code) =>
  code < 32 || code === 127 ? '' : String.fromCharCode(code),
);
const windows = [...ascii, ...upper(FROM_128, 'windows-1252')];
const mac = [...ascii, ...upper(FROM_128, 'macintosh')];
/** Of the standard list of the format, above the letters without accents. */
const STANDARD: Readonly<Record<number, string>> = {
  0x27: '’',
  0x60: '‘',
  0xa1: '¡',
  0xa2: '¢',
  0xa3: '£',
  0xa4: '⁄',
  0xa5: '¥',
  0xa6: 'ƒ',
  0xa7: '§',
  0xa9: "'",
  0xaa: '“',
  0xab: '«',
  0xac: '‹',
  0xad: '›',
  0xae: 'fi',
  0xaf: 'fl',
  0xb1: '–',
  0xb2: '†',
  0xb4: '·',
  0xb6: '¶',
  0xb7: '•',
  0xb8: '‚',
  0xb9: '„',
  0xba: '”',
  0xbb: '»',
  0xbc: '…',
  0xbf: '¿',
  0xd0: '—',
  0xe1: 'Æ',
  0xe3: 'ª',
  0xe8: 'Ł',
  0xe9: 'Ø',
  0xea: 'Œ',
  0xeb: 'º',
  0xf1: 'æ',
  0xf5: 'ı',
  0xf8: 'ł',
  0xf9: 'ø',
  0xfa: 'œ',
  0xfb: 'ß',
};
const standard = Array.from({ length: 256 }, (_, code) => STANDARD[code] ?? ascii[code] ?? '');

const LISTS: Readonly<Record<string, readonly string[]>> = {
  WinAnsiEncoding: windows,
  MacRomanEncoding: mac,
  StandardEncoding: standard,
};

/** The letter that a list of the format gives to a number. */
export const letterInList = (list: string, code: number): string | undefined => {
  const letter = LISTS[list]?.[code];
  return letter === undefined || letter === '' || letter === '\uFFFD' ? undefined : letter;
};

/** The names that a CFF font need not spell out, by their number, 1 to 228. The rest are small capitals and such. */
const PLAIN =
  'exclamdown cent sterling fraction yen florin section currency quotesingle quotedblleft guillemotleft ' +
  'guilsinglleft guilsinglright fi fl endash dagger daggerdbl periodcentered paragraph bullet ' +
  'quotesinglbase quotedblbase quotedblright guillemotright ellipsis perthousand questiondown grave ' +
  'acute circumflex tilde macron breve dotaccent dieresis ring cedilla hungarumlaut ogonek caron emdash ' +
  'AE ordfeminine Lslash Oslash OE ordmasculine ae dotlessi lslash oslash oe germandbls onesuperior ' +
  'logicalnot mu trademark Eth onehalf plusminus Thorn onequarter divide brokenbar degree thorn ' +
  'threequarters twosuperior registered minus eth multiply threesuperior copyright Aacute Acircumflex ' +
  'Adieresis Agrave Aring Atilde Ccedilla Eacute Ecircumflex Edieresis Egrave Iacute Icircumflex ' +
  'Idieresis Igrave Ntilde Oacute Ocircumflex Odieresis Ograve Otilde Scaron Uacute Ucircumflex ' +
  'Udieresis Ugrave Yacute Ydieresis Zcaron aacute acircumflex adieresis agrave aring atilde ccedilla ' +
  'eacute ecircumflex edieresis egrave iacute icircumflex idieresis igrave ntilde oacute ocircumflex ' +
  'odieresis ograve otilde scaron uacute ucircumflex udieresis ugrave yacute ydieresis zcaron';
const SIGNS =
  'space exclam quotedbl numbersign dollar percent ampersand quoteright parenleft parenright asterisk ' +
  'plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less ' +
  'equal greater question at';
const letters = (from: string) =>
  Array.from({ length: 26 }, (_, at) => String.fromCharCode(from.charCodeAt(0) + at));
export const STANDARD_NAMES: readonly string[] = [
  '.notdef',
  ...SIGNS.split(' '),
  ...letters('A'),
  ...'bracketleft backslash bracketright asciicircum underscore quoteleft'.split(' '),
  ...letters('a'),
  ...'braceleft bar braceright asciitilde'.split(' '),
  ...PLAIN.split(' '),
];

/** The name that the standard list gives to a number, for CFF fonts that use it. */
export function standardName(code: number): string | undefined {
  if (code >= 32 && code < 127) return STANDARD_NAMES[code - 31];
  const letter = STANDARD[code];
  return letter === undefined
    ? undefined
    : STANDARD_NAMES.find((name) => letterOfSignName(name) === letter);
}

/** The letters of the names that a TrueType font need not spell out, by their number, 3 to 225. */
export const letterOfMacNumber = (at: number): string | undefined =>
  at >= 3 && at <= 97
    ? String.fromCharCode(at + 29)
    : at >= 98 && at <= 225
      ? letterInList('MacRomanEncoding', at + 30)
      : undefined;
