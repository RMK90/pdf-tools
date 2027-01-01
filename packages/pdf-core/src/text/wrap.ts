/** Breaks text into lines no wider than a width. A word that is wider stays whole. */
export function wrapText(text: string, width: number, widthOf: (line: string) => number): string[] {
  return text.split(/\r\n?|\n/).flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.split(' ')) {
      const longer = line === '' ? word : `${line} ${word}`;
      if (line !== '' && widthOf(longer) > width) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    return [...lines, line];
  });
}

/** A line of a paragraph, and where it begins in it, counted in units of the string. */
interface Line {
  readonly text: string;
  readonly from: number;
}

/**
 * Breaks a paragraph into lines no wider than a width, also inside a word that is wider by itself.
 * Measures each word once, since measuring is slow and letters do not join across spaces.
 */
export function fitText(text: string, width: number, widthOf: (piece: string) => number): Line[] {
  if (widthOf(text) <= width) return [{ text, from: 0 }];
  const space = widthOf('a a') - 2 * widthOf('a');
  const lines: Line[] = [];
  let line: Line | undefined;
  let used = 0;
  let from = 0;
  for (const word of text.split(' ').flatMap((one) => breakWord(one, width, widthOf))) {
    if (!word.isRest && (line !== undefined || lines.length > 0)) from++;
    const start = from;
    from += word.text.length;
    if (line !== undefined && used + space + word.width <= width && !word.isRest) {
      line = { ...line, text: `${line.text} ${word.text}` };
      used += space + word.width;
      continue;
    }
    if (line !== undefined) lines.push(line);
    line = { text: word.text, from: start };
    used = word.width;
  }
  return line === undefined ? lines : [...lines, line];
}

interface Piece {
  readonly text: string;
  readonly width: number;
  /** Goes on with the word of the piece before it. */
  readonly isRest: boolean;
}

function breakWord(word: string, width: number, widthOf: (piece: string) => number): Piece[] {
  const whole = widthOf(word);
  const letters = Array.from(new Intl.Segmenter().segment(word), ({ segment }) => segment);
  if (whole <= width || letters.length < 2) return [{ text: word, width: whole, isRest: false }];
  const pieces: Piece[] = [];
  let from = 0;
  while (from < letters.length) {
    // The most letters that fit, but always one, so that this ends.
    let [fits, over] = [1, letters.length - from + 1];
    while (over - fits > 1) {
      const middle = Math.floor((fits + over) / 2);
      if (widthOf(letters.slice(from, from + middle).join('')) <= width) fits = middle;
      else over = middle;
    }
    const text = letters.slice(from, from + fits).join('');
    pieces.push({ text, width: widthOf(text), isRest: from > 0 });
    from += fits;
  }
  return pieces;
}

/** The direction of the first letter that has one. */
export function directionOf(text: string): 'ltr' | 'rtl' {
  const [first = ''] = /\p{L}/u.exec(text) ?? [];
  return /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first) ? 'rtl' : 'ltr';
}
