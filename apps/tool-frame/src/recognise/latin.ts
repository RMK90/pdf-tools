import type { Box } from '@pdf-tools/reading';
import type { SeeDigits } from './digits.ts';
import { boxOf, cutOut, type Cut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** Reads a picture of a word with the data of a language in Latin letters. Its words come from the left. */
export type ReadLatin = (picture: Grey) => readonly RawWord[];

/** How sure the second reading is, from 0 to 100. */
const [HALF_SURE, SURE, VERY_SURE] = [35, 80, 85];
/** Below it, the engine doubts the Arabic letters that it read. */
const DOUBT = 60;
/** In heights of the line: closer than that, the pieces are of one word. */
const NEAR = 0.6;
/** Letters that no digit looks like, in any of the two kinds. */
const LIKE_NO_DIGIT = /[BDFGHKLMNPRSUWXZbdfhkmnpuwxz]/;

/**
 * The Arabic data knows no Latin letters. It makes digits of them, and is often sure: "Finance" becomes
 * "17103028". So whatever holds digits is read once more with the data that is there for numbers, which knows
 * both, and what turns out to have letters is taken from it (docs/tools/recognition.md, "Latin words").
 *
 * That data in turn takes "50" for "so". Then the small reader of digits decides, which knows no letters.
 */
export function withLatinWords(
  lines: readonly RawLine[],
  { picture, slant }: { readonly picture: Grey; readonly slant: number },
  { read, see }: { readonly read: ReadLatin; readonly see: SeeDigits },
  /** Numbers in ٠ to ٩ that "digits.ts" has read. */
  isSettled: (word: RawWord) => boolean,
): readonly RawLine[] {
  const all = lines.flatMap(({ words }) => words);
  const isEasternPage =
    all.filter((word) => isSettled(word) && /[٢-٤٦-٨]/.test(word.text)).length >
    all.filter((word) => !isSettled(word) && /^\P{L}*[2-8]\P{L}*$/u.test(word.text)).length;

  return lines.map((line) => {
    const tall = middleOf(line.words.map(({ bbox }) => bbox.y1 - bbox.y0));
    const { baseline } = line;
    const latin = new Set<RawWord>();
    const words = groupsIn(line.words, tall).flatMap((group) => {
      const settled = group.every(isSettled);
      if (settled ? !group.some(({ text }) => /\p{Nd}/u.test(text)) : !group.some(isDoubtful))
        return group;
      const [others, own] = [all.filter((word) => !group.includes(word)), around(group)];
      const cut = cutOut(picture, slant, own, others.map(boxOf), 0.4 * tall);
      const seen = read(cut).filter(({ text }) => /[\p{L}\p{Nd}]/u.test(text));
      const letters = lettersIn(seen);
      if (letters === 0) return withPercent(group, seen);
      const foot = baseline.y0;
      const digits = () =>
        see(cut, { tall, middle: foot - 0.31 * tall - cut.top })
          .map(({ sign }) => sign)
          .join('');
      const wide = inkIn(cut, foot - cut.top, tall) / signsIn(group);
      const verdict = verdictOn({ group, seen, letters, settled, wide, isEasternPage, digits });
      if (verdict === 'as it is') return group;
      if (verdict === 'no number')
        return group.map(withoutDigits).filter(({ text }) => text !== '');
      const found = seen.map((word) => placed(word, cut, own));
      const hasDigits = settled || runsIn(digits()).length > 0;
      const withSigns = found.map((word, at) =>
        tidied(word, at === 0 ? group.at(-1) : undefined, hasDigits),
      );
      for (const word of withSigns) latin.add(word);
      return withSigns;
    });
    if (latin.size === 0) return { ...line, words };
    // An axis of years with one odd sign in it is no line of Latin text.
    if (!words.some(({ text }) => ARABIC.test(text)) && lettersIn([...latin]) > 2)
      return { ...line, isLtr: true, words: words.toSorted(fromTheLeft) };
    return line.isLtr ? { ...line, words } : { ...line, words: inReadingOrder(words, latin) };
  });
}

const ARABIC = /\p{Script=Arabic}(?<=\p{L})/u;
const LATIN = /\p{Script=Latin}/u;
const middleOf = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
const fromTheLeft = (a: RawWord, b: RawWord) => a.bbox.x0 + a.bbox.x1 - b.bbox.x0 - b.bbox.x1;
const digitsIn = (text: string) => (text.match(/\p{Nd}/gu) ?? []).join('');
const lettersIn = (words: readonly RawWord[]) =>
  words.reduce((sum, { text }) => sum + (text.match(/\p{Script=Latin}/gu)?.length ?? 0), 0);

/** Words with digits, or without a letter, and those that the engine doubts. None that has Latin letters. */
function isDoubtful({ text, confidence }: RawWord): boolean {
  const typed = typedText(text);
  if (typed === '' || LATIN.test(typed)) return false;
  return /\p{Nd}/u.test(typed) || !/\p{L}/u.test(typed) || confidence < DOUBT;
}

/** The engine cuts a Latin word in pieces. Pieces that are Arabic for sure stay out. */
function groupsIn(words: readonly RawWord[], tall: number): RawWord[][] {
  const groups: RawWord[][] = [];
  const isPiece = (word: RawWord) => isDoubtful(word) && !ARABIC.test(typedText(word.text));
  for (const word of words) {
    const last = groups.at(-1)?.at(-1);
    const gap =
      last === undefined
        ? Infinity
        : Math.max(last.bbox.x0 - word.bbox.x1, word.bbox.x0 - last.bbox.x1);
    if (last !== undefined && gap < NEAR * tall && isPiece(last) && isPiece(word))
      groups.at(-1)?.push(word);
    else groups.push([word]);
  }
  return groups;
}

interface Doubt {
  /** What was read so far, and what the second reading has instead. */
  readonly group: readonly RawWord[];
  readonly seen: readonly RawWord[];
  /** How many Latin ones the second reading has. */
  readonly letters: number;
  readonly settled: boolean;
  /** How much ink stands side by side for each sign that was read, in heights of the line. */
  readonly wide: number;
  readonly isEasternPage: boolean;
  /** What the reader of digits sees, with "x" for a letter. */
  readonly digits: () => string;
}

function verdictOn(doubt: Doubt): 'latin' | 'no number' | 'as it is' {
  const { group, seen, letters, settled, wide, isEasternPage, digits } = doubt;
  const first = group.map(({ text }) => typedText(text)).join('');
  const second = seen.map(({ text }) => text).join('');
  const count = seen.reduce((sum, { text }) => sum + text.length, 0);
  const sure =
    seen.reduce((sum, { text, confidence }) => sum + confidence * text.length, 0) / count;
  const isPlain = LIKE_NO_DIGIT.test(second);
  const confidence = Math.min(...group.map((word) => word.confidence));
  if (settled)
    return isLatinAfterAll({ first, second, letters, sure, wide, confidence, seen })
      ? 'latin'
      : 'as it is';

  if (!/\p{Nd}/u.test(first)) {
    const isLatin = ARABIC.test(first)
      ? letters > 2 && sure >= VERY_SURE
      : letters > 1 && sure >= SURE;
    return isLatin ? 'latin' : 'as it is';
  }
  // Old print draws a 1 like an I: "II,2" is 11,2.
  const drawn = second.replaceAll(/[Il]/g, '1');
  if (!LATIN.test(drawn) && digitsIn(drawn) === digitsIn(first)) return 'as it is';
  const signs = digits();
  const known = runsIn(signs);
  const isIn = (run: string, runs: readonly string[]) =>
    runs.some((one) => one === run || (run.length > 1 && one.includes(run)));
  const isKnown = runsIn(first).every((run) => isIn(run, known));
  const isSecondKnown = runsIn(second).every((run) => known.includes(run));
  const isLatin = /^\P{Nd}*\p{Script=Latin}/u.test(second) && sure >= SURE;
  if (ARABIC.test(first)) {
    // «ب35» is no Latin word, and "F16" was read as «16ح».
    if (isLatin && (letters > 1 || (runsIn(second).length > 0 && isSecondKnown))) return 'latin';
    if (isKnown || runsIn(first).every((run) => isIn(run, runsIn(second)))) return 'as it is';
    return letters > 1 && isPlain && sure >= HALF_SURE ? 'latin' : 'no number';
  }
  const isBracket = letters === 1 && /[[\]|()]/.test(first) && /[IJLTl]/.test(second);
  const isNumbered = runsIn(second).length > 0 && isSecondKnown;
  if (isKnown) {
    // It takes "50" for "so" too. Both readers of digits see a number there, and no letter.
    const isBoth = letters < 3 && !signs.includes('x');
    return isLatin && !isBracket && !isBoth && (letters > 1 || isNumbered) ? 'latin' : 'as it is';
  }
  // Several numbers side by side, and nothing but doubt.
  if (group.length > 1 && sure < HALF_SURE && known.length > 1) return 'as it is';
  if (letters > 2 || /[A-Z]/.test(second) || isNumbered || sure >= SURE) {
    if (!isEasternPage || (sure >= SURE && isPlain) || signs.includes('x') || known.length === 0)
      return 'latin';
    return 'as it is';
  }
  // Poor print has one or two small letters in place of digits. The engine is sure of a number, or it is none.
  const isShared = runsIn(second).some((run) => digitsIn(first).includes(run));
  if (group.length > 1) return 'as it is';
  return confidence >= SURE || isShared ? 'as it is' : letters > 1 ? 'latin' : 'no number';
}

/** The digits that stand side by side, without telling the two kinds apart. */
const runsIn = (text: string): readonly string[] => asWestern(text).match(/\d+/g) ?? [];

/** The engine takes a percent sign for digits: "12.5%" becomes "12.596". */
function withPercent(group: readonly RawWord[], seen: readonly RawWord[]): readonly RawWord[] {
  const [[word, ...others], [second, ...more]] = [group, seen];
  if (word === undefined || second === undefined || others.length + more.length > 0) return group;
  const [, first = '', end = ''] =
    /^(\d[\d.,]*?)(?:96|90|9|6|0\/0)([.,،؛]?)$/.exec(typedText(word.text)) ?? [];
  const isSame = second.text.endsWith('%') && digitsIn(second.text) === digitsIn(first);
  return first !== '' && isSame ? [{ ...word, text: `${first}%${end}` }] : group;
}

/**
 * Of what was read as a number in ٠ to ٩: "vs" looks like ٧, and "H1N1" like ٢١٨٧١. A digit is narrow, so
 * one that takes up much room is none.
 */
function isLatinAfterAll({
  first,
  second,
  letters,
  sure,
  wide,
  confidence,
  seen,
}: Record<'first' | 'second', string> &
  Record<'letters' | 'sure' | 'wide' | 'confidence', number> &
  Pick<Doubt, 'seen'>): boolean {
  const isPlain = LIKE_NO_DIGIT.test(second);
  const mayBe = /^[١٥٧٨٩٠\P{Nd}]+$/u.test(first) && digitsIn(first).length < 5;
  if (letters > 1 && wide > 0.66 && sure >= 75) return true;
  if (letters > 2 && sure >= SURE && ARABIC.test(first)) return true;
  if (seen.some((word) => word.confidence > 90 && lettersIn([word]) > 3)) return true;
  if (isPlain && confidence < 75 && sure >= 55 && letters > digitsIn(first).length) return true;
  if (mayBe && sure >= VERY_SURE && (LIKE_NO_DIGIT.test(second) || /^IT$/i.test(second)))
    return true;
  if (/^[١٥\P{Nd}]+$/u.test(first) && letters > 5) return true;
  return /^[٢٣]?١[٠-٩]*١\P{Nd}*$/u.test(first) && /[A-Z]1[A-Z]1$/.test(second);
}

/** How many columns of the picture hold ink where digits stand, in heights of the line. */
function inkIn({ width, height, dots }: Cut, foot: number, tall: number): number {
  let count = 0;
  const [top, bottom] = [Math.max(0, Math.round(foot - 0.8 * tall)), foot - 0.2 * tall];
  for (let x = 0; x < width; x++)
    for (let y = top; y < Math.min(height, bottom); y++)
      if ((dots[y * width + x] ?? 255) < INK) {
        count++;
        break;
      }
  return count / tall;
}
const INK = 140;
const signsIn = (words: readonly RawWord[]) => {
  const all = words.map(({ text }) => typedText(text)).join('');
  return Math.max(1, 0.5 * (all.length + digitsIn(all).length));
};

const withoutDigits = (word: RawWord): RawWord => ({
  ...word,
  text: ARABIC.test(word.text) ? typedText(word.text).replaceAll(/\p{Nd}/gu, '') : '',
});

const asWestern = (digits: string) =>
  digits.replaceAll(/[٠-٩]/g, (digit) => String((digit.codePointAt(0) ?? 0) & 15));

/** From a place in the picture that was cut out to that on the page. As high as the word that it was. */
function placed({ text, confidence, bbox }: RawWord, cut: Cut, [, y0, , y1]: Box): RawWord {
  const own = { x0: bbox.x0 + cut.left, y0, x1: bbox.x1 + cut.left, y1 };
  return { text: typedText(text), confidence, bbox: own };
}

/**
 * Signs beside a Latin word are those of the Arabic line, which the second reading does not know: it takes
 * «،» for "«". What stands on the left of the word comes after it, and "last" is what the engine read there.
 */
function tidied(word: RawWord, last: RawWord | undefined, hasDigits: boolean): RawWord {
  const [, before = '', core = word.text] =
    /^([^\p{L}\p{Nd}([@]*)(.*?)[^\p{L}\p{Nd}.)\]%@+#]*$/u.exec(word.text) ?? [];
  const [end = ''] = before === '' ? [] : (/[،؛؟:.,)»]$/u.exec(typedText(last?.text ?? '')) ?? []);
  return { ...word, text: withoutDigitsForLetters(core, word.confidence, hasDigits) + end };
}

/**
 * A digit before letters is one of them where the reading is unsure: "8OSS", "1SO". Not so in "1st". Where
 * the reader of digits sees none at all, every digit is one.
 */
const LETTER: Readonly<Record<string, string>> = {
  '0': 'O',
  '1': 'I',
  '3': 'B',
  '5': 'S',
  '8': 'B',
};
function withoutDigitsForLetters(text: string, confidence: number, hasDigits: boolean): string {
  if (confidence >= 75 || !LATIN.test(text)) return text;
  return hasDigits
    ? text.replace(
        /^[01358](?=\d?\p{Lu}|\p{L}{2})(?!(?:st|rd|th)$)/u,
        (digit) => LETTER[digit] ?? digit,
      )
    : text.replaceAll(/\d/g, (digit) => LETTER[digit] ?? '');
}

const around = (words: readonly RawWord[]): Box => {
  const boxes = words.map(boxOf);
  return [
    Math.min(...boxes.map(([left]) => left)),
    Math.min(...boxes.map(([, top]) => top)),
    Math.max(...boxes.map(([, , right]) => right)),
    Math.max(...boxes.map(([, , , bottom]) => bottom)),
  ];
};

/**
 * In an Arabic line Latin words side by side are read from the left, and so is a number on their right:
 * "Windows 11". The engine took them for numbers, which it gives from the right.
 */
function inReadingOrder(words: readonly RawWord[], latin: ReadonlySet<RawWord>): RawWord[] {
  const out: RawWord[] = [];
  const isNumber = ({ text }: RawWord) => /^[\d.,:/%()-]*\d[\d.,:/%()-]*$/.test(text);
  for (let at = 0; at < words.length;) {
    let to = at;
    while (
      to < words.length &&
      (LATIN.test(words[to]?.text ?? '') || isNumber(words[to] as RawWord))
    )
      to++;
    // A number on the left of the last Latin word belongs to the Arabic after it.
    while (to > at && !LATIN.test(words[to - 1]?.text ?? '')) to--;
    const run = words.slice(at, to);
    if (run.some((word) => latin.has(word))) out.push(...run.toSorted(fromTheLeft));
    else out.push(...run);
    const next = words[to];
    if (next !== undefined) out.push(next);
    at = to + 1;
  }
  return out;
}
