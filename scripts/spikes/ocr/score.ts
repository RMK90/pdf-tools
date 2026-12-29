import { countErrors } from '../../arabic/cer.ts';

/**
 * How far the text of an engine is from the text of a page, see docs/studies/ocr.md, "How it was
 * measured". Recognition is counted apart from the order of the lines: each line of the page may stand
 * anywhere in the text of the engine. Spaces count for words only: some of the files have wrong ones.
 */
export interface Score {
  readonly letters: number;
  /** Letters wrong, missing or added within the lines of the page, wherever each line stands. */
  readonly letterErrors: number;
  /** The same with the lines in the order of the page: also counts lines and columns out of place. */
  readonly inOrderErrors: number;
  readonly words: number;
  readonly wordsMissing: number;
  /** Words of the engine that are not on the page, such as those read out of pictures. */
  readonly wordsExtra: number;
  readonly numbers: number;
  readonly numbersMissing: number;
}

/** Letters that fonts draw alike. A file or an engine may name either. */
const alike: Readonly<Record<string, string>> = {
  ی: 'ي',
  ک: 'ك',
  ھ: 'ه',
  ہ: 'ه',
  '٫': '.',
  '٬': ',',
};

export function tidy(text: string): string {
  return (
    text
      .normalize('NFKC')
      // Vowel marks, the stretching sign, soft hyphens and invisible direction marks.
      .replaceAll(
        /[\u064B-\u0652\u0670\u0640\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,
        '',
      )
      .replaceAll(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
      .replaceAll(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
      .replaceAll(/[یکھہ٫٬]/g, (letter) => alike[letter] ?? letter)
      .replaceAll(/(?<!\d)[.,/:]|[.,/:](?!\d)|[^\p{L}\p{N}\p{M}\s.,/:]/gu, ' ')
      .replaceAll(/\s+/g, ' ')
      .trim()
  );
}

/** Changes needed to find `line` somewhere in `text`: what stands before and after it is free. */
export function bestDistance(line: string, text: string): number {
  const [wanted, from] = [Array.from(line), Array.from(text)];
  const column = Uint16Array.from({ length: wanted.length + 1 }, (_, at) => at);
  let best = wanted.length;
  for (const letter of from) {
    let diagonal = 0;
    for (let at = 1; at <= wanted.length; at++) {
      const left = column[at] ?? 0;
      const above = column[at - 1] ?? 0;
      column[at] = Math.min(left + 1, above + 1, diagonal + (wanted[at - 1] === letter ? 0 : 1));
      diagonal = left;
    }
    best = Math.min(best, column[wanted.length] ?? best);
  }
  return best;
}

function missing(wanted: readonly string[], from: readonly string[]): number {
  const left = new Map<string, number>();
  for (const word of from) left.set(word, (left.get(word) ?? 0) + 1);
  return wanted.filter((word) => {
    const count = left.get(word) ?? 0;
    left.set(word, count - 1);
    return count <= 0;
  }).length;
}

const spaceless = (text: string) => text.replaceAll(' ', '');

export function scorePage(lines: readonly string[], read: string): Score {
  const wanted = lines.map(tidy).filter(Boolean);
  const text = tidy(read);
  const [words, found] = [wanted.join(' '), text].map((one) => one.split(' ').filter(Boolean)) as [
    string[],
    string[],
  ];
  const numbers = words.filter((word) => /\d/.test(word));
  return {
    letters: wanted.reduce((sum, line) => sum + Array.from(spaceless(line)).length, 0),
    letterErrors: wanted.reduce(
      (sum, line) => sum + bestDistance(spaceless(line), spaceless(text)),
      0,
    ),
    inOrderErrors:
      countErrors(spaceless(wanted.join('')), spaceless(text))?.characterErrors ?? Number.NaN,
    words: words.length,
    wordsMissing: missing(words, found),
    wordsExtra: missing(found, words),
    numbers: numbers.length,
    numbersMissing: missing(numbers, found),
  };
}
