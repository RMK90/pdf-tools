/** What decides the direction of a letter: a letter of either kind, a number, or a sign. */
export type Kind = 'rtl' | 'ltr' | 'number' | 'sign';

const NUMBER = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
/** Signs that count as Arabic letters in Unicode, but stand between words and numbers. */
const RTL_SIGN = /[،؛؟٪٫٬۔]/;
const LETTER = /\p{L}/u;
const SHAPES = /[\uFB00-\uFB06\uFB1D-\uFDFF\uFE70-\uFEFE]/g;
/** Direction marks, soft hyphens and control signs: nobody sees them on the page. */
const UNSEEN =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u061C\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g; // eslint-disable-line no-control-regex

export const isMark = (text: string): boolean => /^\p{M}+$/u.test(text);

/** Both of the following are asked several times for every letter of a file, and most are plain Latin ones. */
const PLAIN = /^[\x20-\x7E]$/;
const plainKinds = new Map<string, Kind>();

export function kindOf(text: string): Kind {
  const known = plainKinds.get(text);
  if (known !== undefined) return known;
  const kind = foundKind(text);
  if (PLAIN.test(text)) plainKinds.set(text, kind);
  return kind;
}

function foundKind(text: string): Kind {
  if (NUMBER.test(text)) return 'number';
  if (RTL.test(text) && !RTL_SIGN.test(text)) return 'rtl';
  return LETTER.test(text) ? 'ltr' : 'sign';
}

/** Old software stores the shape of a letter instead of the letter itself. */
export const plainLetter = (text: string): string =>
  PLAIN.test(text) ? text : withoutShapes(text);

const withoutShapes = (text: string): string =>
  text
    .replace(SHAPES, (shape) => shape.normalize('NFKC').trim())
    .replace(UNSEEN, '')
    .replaceAll('\u00A0', ' ')
    // The dot in front of a list, as Word writes it with its font for symbols.
    .replaceAll('\uF0B7', '•');

/** What speaks for Arabic: letters that Persian and Urdu hardly use, and the article. */
const ARABIC = /[ةإأ]|(?<!\p{L})[وفبك]?ال(?=\p{L}{2})/gu;
const NOT_ARABIC = /[پچژگٹڈڑںےۓہۂھۀێۆڕڵ]/g;

export interface Evidence {
  readonly arabic: number;
  readonly other: number;
}

export const evidenceIn = (text: string): Evidence => ({
  arabic: text.match(ARABIC)?.length ?? 0,
  // Fonts give the h of Arabic back as the one of Urdu, so that one letter alone says nothing.
  other: text.match(NOT_ARABIC)?.filter((letter) => letter !== 'ھ').length ?? 0,
});

/** Undefined if too little speaks for either. */
export function isArabic({ arabic, other }: Evidence, atLeast: number): boolean | undefined {
  if (arabic + other < atLeast) return undefined;
  return arabic > other;
}

/**
 * Fonts often have one shape for letters of two languages, and a file then names the wrong one. The
 * two kinds of yeh differ only in the shapes that end a word: there, the one without dots is meant.
 */
export const asArabic = (word: string): string =>
  word
    .replace(/ی(?=\p{M}*[\p{L}--ء])/gv, 'ي')
    .replaceAll('ی', 'ى')
    .replaceAll('ک', 'ك')
    .replace(/[ھہە]/g, 'ه')
    .replace(/[۰-۹]/g, (digit) => String.fromCodePoint((digit.codePointAt(0) ?? 0) - 0x90));
