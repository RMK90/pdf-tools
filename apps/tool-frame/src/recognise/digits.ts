import type { Box } from '@pdf-tools/reading';
import type { SeenSign } from './digit-net.ts';
import type { LineFacts } from './digit-strip.ts';
import { boxOf, cutOut, levelled, turnedRound, type Cut } from './numbers.ts';
import { typedText } from './page.ts';
import type { Grey } from './picture.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** Sees digits and their signs in a picture, from the left. */
export type SeeDigits = (cut: Grey, line: LineFacts) => readonly SeenSign[];

/** From 0 to 1, of the least sure sign. Below it, what the engine read stays. */
const SURE = 0.4;
/** Where the engine read letters, or nothing at all. */
const VERY_SURE = 0.9;
/** Of a percent sign, which looks like no other sign, and of one where the engine is sure of letters. */
const [SURE_PERCENT, VERY_SURE_PERCENT] = [0.7, 0.95];
/** In heights of a line, from a number to its percent sign. */
const PERCENT_GAP = 1.3;
/** A space between two digits, which may stand loose. */
const SURE_SPACE = 0.75;
/** From 0 to 100. The engine is surer of nine in ten words of letters, and of few numbers in ٠ to ٩. */
const DOUBT = 80;
/** A number that was taken for letters was never taken for more. */
const MOST_LETTERS = 6;
/** What the engine makes of a percent sign, or of the ر in a number. */
const MOST_LETTERS_OF_SIGN = 4;
/** So many numbers such as ٠ر٣٠ show that a page has ر for the point. */
const OLD_POINTS = 2;
/** From one year to another, where the dash between them was not seen. */
const MOST_YEARS = 9;
/** Of a digit, in heights of the line. Nearly all have less than 0.7. */
const WIDEST = 0.95;
const INK = 140;

/**
 * The Arabic data knows only ٠ and ١ of the digits ٠ to ٩, and makes other signs or letters of the rest, or
 * cuts a number in pieces. So whatever may be such a number is looked at once more, by a small reader that
 * knows nothing but digits (docs/tools/recognition.md, "Numbers"). Words with other digits stay as they are.
 */
export function withEasternNumbers(
  lines: readonly RawLine[],
  page: { readonly picture: Grey; readonly slant: number },
  see: SeeDigits,
): readonly RawLine[] {
  const known = new Map<string, readonly SeenSign[]>();
  const seeOnce = (cut: Cut, line: LineFacts) => {
    const name = [cut.left, cut.top, cut.width, cut.height].join(' ');
    const seen = known.get(name) ?? see(cut, line);
    known.set(name, seen);
    return seen;
  };
  const first = withNumbersOf(lines, page, seeOnce, 'unknown');
  const words = first.flatMap((line) => line.words);
  const before = new Set(lines.flatMap((line) => line.words));
  const western = words.filter(
    (word) =>
      before.has(word) &&
      word.confidence > DOUBT &&
      /^\P{L}*[2-8]\P{L}*$/u.test(word.text) &&
      digits(word.text) > 1,
  ).length;
  const eastern = words.filter((word) => !before.has(word) && isSurelyEastern(word.text)).length;
  const hasOldPoint = [...known.values()].filter(hasPointAfterZero).length >= OLD_POINTS;
  if (western === eastern && !hasOldPoint) return first;
  const kind = western === eastern ? 'unknown' : western > eastern ? '0-9' : '٠-٩';
  return withNumbersOf(lines, page, seeOnce, kind, hasOldPoint);
}

/**
 * A page mostly writes one kind of digits. Where that is 0 to 9, only what is beyond doubt is taken for
 * another. Where it is ٠ to ٩, 1 and 9 are ١ and ٩, which are drawn alike.
 */
type PageKind = 'unknown' | '0-9' | '٠-٩';

/** Several digits, and one of them drawn like none of 0 to 9. */
const isSurelyEastern = (text: string) => digits(text) > 1 && /[٢-٤٦-٨۴۶]/.test(text);

function withNumbersOf(
  lines: readonly RawLine[],
  page: { readonly picture: Grey; readonly slant: number },
  see: (cut: Cut, line: LineFacts) => readonly SeenSign[],
  kind: PageKind,
  hasOldPoint = false,
): readonly RawLine[] {
  const all = lines.flatMap(({ words }) => words);
  const usual = middleOf(all.filter(isWord).map(heightOf)) ?? 30;
  const inkOf = levelled(page.picture, page.slant);
  return lines.map((line) => {
    const { baseline } = line;
    const tall = heightIn(line, usual);
    const slope = (baseline.y1 - baseline.y0) / Math.max(1, baseline.x1 - baseline.x0);
    const footAt = (x: number) => baseline.y0 + slope * (x - baseline.x0);

    const cutOf = (group: readonly RawWord[], [x0, y0, x1, y1]: Box) => {
      const others = all.filter((word) => !group.includes(word)).map(boxOf);
      const foot = footAt((x0 + x1) / 2);
      // A box around a lone ٠ is as low as the sign itself, and digits beside it are cut off.
      const top = Math.round(Math.min(y0, foot - 0.75 * tall));
      const bottom = Math.round(Math.max(y1, foot + 0.1 * tall));
      const cut = cutOut(page.picture, page.slant, [x0, top, x1, bottom], others, 0.45 * tall);
      return { cut, foot, seen: see(cut, { tall, middle: foot - 0.31 * tall - cut.top }) };
    };

    /** What stands in a box, or undefined where nothing is a number that is surely one. */
    const lookedAt = (group: readonly RawWord[], box: Box) => {
      const [x0, y0, x1, y1] = box;
      const { cut, foot, seen } = cutOf(group, box);
      const isAtWord = line.words.some(
        (word) =>
          !group.includes(word) &&
          letters(word.text) > 0 &&
          x0 - word.bbox.x1 < 0.2 * tall &&
          word.bbox.x0 - x1 < 0.2 * tall,
      );
      const inkFrom = (from: number, to: number) => {
        let count = 0;
        for (let x = Math.round(from); x < to; x++)
          for (let y = Math.round(foot - 0.8 * tall); y < foot - 0.2 * tall; y++)
            if (inkOf(x, y) < INK) {
              count++;
              break;
            }
        return count / tall;
      };
      const engine = group.map((word) => typedText(word.text)).join('');
      return withNumbers(group, partsOf(mended(seen, hasOldPoint, engine), cut), {
        y0,
        y1,
        isAtWord,
        hasFive: group.some(({ text }) => FIVE.test(typedText(text))),
        kind,
        inkFrom,
      });
    };

    const groups = groupsIn(line.words, tall);
    const words = groups.flatMap((group) =>
      group.every(mayBeNumber) ? (lookedAt(group, around(group)) ?? group) : group,
    );
    const others = [...words, ...all.filter((word) => !line.words.includes(word))];
    const signs: RawWord[] = [];
    for (const box of leftOut(line, others, { tall, footAt, inkOf })) {
      const found = lookedAt([], box);
      words.push(...(found ?? []));
      if (found === undefined) signs.push({ text: '', confidence: 0, bbox: bboxOf(box) });
    }
    withPercentSigns(words, signs, tall, (word) => {
      const [only, ...more] = cutOf([word], boxOf(word)).seen;
      return more.length === 0 && only?.sign === '%' ? only.sure : 0;
    });
    const isChanged = words.some((word) => !line.words.includes(word));
    if (!isChanged) return line;
    // A line of numbers alone runs as the text of the page does. New words go to their places.
    const own = words.length === line.words.length ? words : inOrder(words, line.words);
    return { ...line, isLtr: false, words: own };
  });
}

const bboxOf = ([x0, y0, x1, y1]: Box): RawWord['bbox'] => ({ x0, y0, x1, y1 });

/** Letters that the engine makes of a percent sign with great confidence, such as "بز". */
const MOST_LETTERS_FOR_SURE = 3;
const EASTERN = /^[-.,:/(]*[٠-٩][٠-٩.,:/٫٬-]*$/;

/**
 * A percent sign that stands apart from its number is a word of its own for the engine: "//", but "بز" and
 * "مز" too, or nothing at all. So what stands on the left of a number is looked at by itself. "signs" are
 * places where the engine has no word. Beside a percent sign, what looks like a ه is ٥.
 */
function withPercentSigns(
  words: RawWord[],
  signs: readonly RawWord[],
  tall: number,
  sureOf: (word: RawWord) => number,
): void {
  const isShort = ({ text }: RawWord) =>
    letters(text) <= MOST_LETTERS_FOR_SURE && !/[\p{Nd}٪A-Za-z]/u.test(text);
  for (const number of words.filter(({ text }) => EASTERN.test(text))) {
    const beside = [...words, ...signs].find(({ bbox }) => {
      const gap = number.bbox.x0 - bbox.x1;
      return gap > -0.2 * tall && gap < PERCENT_GAP * tall;
    });
    if (beside === undefined || !isShort(beside)) continue;
    const sure = sureOf(beside);
    if (sure < VERY_SURE_PERCENT) continue;
    const sign = { text: '٪', confidence: 100 * sure, bbox: beside.bbox };
    const at = words.indexOf(beside);
    if (at < 0) words.push(sign);
    else words[at] = sign;
  }
  for (const [at, word] of words.entries()) {
    const five = FIVE.exec(typedText(word.text))?.[1];
    if (five !== undefined && words.some(({ text, bbox }) => text === '٪' && isLeftOf(bbox, word)))
      words[at] = { ...word, text: `${five}٥` };
  }
  function isLeftOf(bbox: RawWord['bbox'], word: RawWord): boolean {
    const gap = word.bbox.x0 - bbox.x1;
    return gap > -0.2 * tall && gap < PERCENT_GAP * tall;
  }
}
const FIVE = /^(و?)ه$/;

const digits = (text: string) => text.match(/\p{Nd}/gu)?.length ?? 0;
const letters = (text: string) => typedText(text).match(/\p{L}/gu)?.length ?? 0;
const isWord = ({ text, confidence }: RawWord) => confidence > DOUBT && letters(text) > 2;
const heightOf = ({ bbox }: RawWord) => bbox.y1 - bbox.y0;
const middleOf = (values: readonly number[]): number | undefined =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

function mayBeNumber({ text, confidence }: RawWord): boolean {
  const count = letters(text);
  // The Arabic data knows no Latin letter. Of a number it sometimes makes one or two all the same.
  if (/[A-Za-z]/.test(text)) return count < 3 && confidence < DOUBT && !/\p{Nd}/u.test(text);
  if (count === 0 || /\p{Nd}/u.test(text)) return true;
  // No word begins with a full stop.
  const isDoubted = confidence < DOUBT || /^\.\p{L}{1,4}$/u.test(typedText(text));
  return isDoubted && count <= MOST_LETTERS;
}

/** How tall its words are. A line of numbers alone says it by its digits, which are two thirds as tall. */
function heightIn({ words }: RawLine, usual: number): number {
  const own = middleOf(words.filter(isWord).map(heightOf));
  return own ?? Math.max(0.7 * usual, 1.5 * (middleOf(words.map(heightOf)) ?? 0));
}

/** Words that may be numbers and stand side by side are looked at together: some are pieces of one. */
function groupsIn(words: readonly RawWord[], tall: number): RawWord[][] {
  const groups: RawWord[][] = [];
  for (const word of words) {
    const last = groups.at(-1);
    const [a, b] = [last?.at(-1)?.bbox, word.bbox];
    const gap = a === undefined ? Infinity : Math.max(a.x0 - b.x1, b.x0 - a.x1);
    if (last?.every(mayBeNumber) === true && mayBeNumber(word) && gap < tall) last.push(word);
    else groups.push([word]);
  }
  return groups;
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
 * What the reader mistakes in small print, and what the place says of it: a full stop stands at the left of
 * a number, so at its right it is a ٠. The one of a year is found the same way when the reader is unsure.
 */
function mended(
  seen: readonly SeenSign[],
  hasOldPoint: boolean,
  engine: string,
): readonly SeenSign[] {
  const isDigit = (one?: SeenSign) => one !== undefined && /\p{Nd}/u.test(one.sign);
  const whole = seen.filter(
    ({ sign, sure }, at) =>
      !(sign === ' ' && sure < SURE_SPACE && isDigit(seen[at - 1]) && isDigit(seen[at + 1])),
  );
  const all = betweenYears(whole).map((one, at, all) => {
    if (one.sign !== '.' || !isDigit(all[at - 1])) return one;
    const next = all[at + 1];
    const isEnd = next === undefined || next.sign === ' ';
    // Between two ٠ too.
    const isBetween =
      one.sure < VERY_SURE && all[at - 1]?.sign === '٠' && all[at + 1]?.sign === '٠';
    const isYear =
      one.sure < VERY_SURE &&
      all[at - 1]?.sign === '٢' &&
      !isDigit(all[at - 2]) &&
      isDigit(next) &&
      isDigit(all[at + 2]) &&
      !isDigit(all[at + 3]);
    return isEnd || isYear || isBetween ? { ...one, sign: '٠' } : one;
  });
  return withOldPoint(withReadPoint(all, engine), hasOldPoint);
}

/** The engine reads letters in such a number, and the ر among them: "؟لار؟" for ٣ر٣٢. */
function withReadPoint(seen: readonly SeenSign[], engine: string): readonly SeenSign[] {
  if (!/ر/.test(engine) || letters(engine) > MOST_LETTERS_OF_SIGN) return seen;
  const text = textOf(seen);
  if (!/^\p{Nd}{1,3}x\p{Nd}{1,3}$/u.test(text)) return seen;
  const isSure = seen.every(({ sign, sure }) => sign === 'x' || sure >= VERY_SURE);
  return isSure ? seen.map((one) => (one.sign === 'x' ? { ...one, sign: 'ر' } : one)) : seen;
}

/** ر for the point, as in "٠ر٣٠". The reader knows no more than that it is a letter. */
const POINT_AFTER_ZERO = /(?:^|[ %])٠x(?=\p{Nd}{1,3}(?: |$))/u;
const POINT = /(?:^|[ %])\p{Nd}{1,3}x(?=\p{Nd}{1,3}(?: |$))/u;
const textOf = (seen: readonly SeenSign[]) => seen.map(({ sign }) => sign).join('');
const hasPointAfterZero = (seen: readonly SeenSign[]) => POINT_AFTER_ZERO.test(textOf(seen));

/** No number begins with ٠ and a letter. Elsewhere the letter is a point only where the page has such numbers. */
function withOldPoint(seen: readonly SeenSign[], hasOldPoint: boolean): readonly SeenSign[] {
  const text = textOf(seen);
  // A ٠ at the left end looks like a full stop.
  const start = hasOldPoint ? /(?<![^ %])\.x(?=\p{Nd}{1,3}(?: |$))/u.exec(text)?.index : undefined;
  if (start !== undefined)
    return seen.map((one, at) =>
      at === start ? { ...one, sign: '٠' } : at === start + 1 ? { ...one, sign: 'ر' } : one,
    );
  // No number has three digits and begins with ٠, so there the ر was not seen at all.
  const missed = hasOldPoint ? /(?<![^ %])٠(?=\p{Nd}{2}(?: |$))/u.exec(text) : null;
  const [zero, next] = missed ? seen.slice(missed.index, missed.index + 2) : [];
  if (missed && zero && next) {
    const sign = { sign: 'ر', sure: Math.min(zero.sure, next.sure), at: (zero.at + next.at) / 2 };
    return seen.toSpliced(missed.index + 1, 0, sign);
  }
  const found = (hasOldPoint ? POINT : POINT_AFTER_ZERO).exec(text);
  if (found === null) return seen;
  const at = found.index + found[0].length - 1;
  return seen.map((one, index) => (index === at ? { ...one, sign: 'ر' } : one));
}

/** The dash of "1992-1993" is faint in old print. Seen from the left, the later year stands first. */
function betweenYears(seen: readonly SeenSign[]): readonly SeenSign[] {
  const text = seen
    .map(({ sign }) => (/\p{Nd}/u.test(sign) ? (sign.codePointAt(0) ?? 0) & 15 : sign))
    .join('');
  const [, start = '', left = '', dash = '', right = ''] =
    /^(|.*\D)((?:1[3-9]|20)\d\d)([x.]?)((?:1[3-9]|20)\d\d)(?!\d)/.exec(text) ?? [];
  if (dash === '.' && (seen[start.length + 4]?.sure ?? 1) >= VERY_SURE) return seen;
  const later = Number(left) - Number(right);
  const [before, after] = [seen[start.length + 3], seen[start.length + 4 + dash.length]];
  if (before === undefined || after === undefined || later < 1 || later > MOST_YEARS) return seen;
  const sign = {
    sign: '-',
    sure: Math.min(before.sure, after.sure),
    at: (before.at + after.at) / 2,
  };
  return seen.toSpliced(start.length + 4, dash.length, sign);
}

/** One part of what was seen, up to the next space: signs, and from where to where on the page. */
interface Part {
  readonly signs: readonly SeenSign[];
  readonly from: number;
  readonly to: number;
}

function partsOf(seen: readonly SeenSign[], { left, width, ...cut }: Cut): Part[] {
  const place = ({ at }: SeenSign) => left + at * width;
  const parts: Part[] = [];
  let [signs, from]: [SeenSign[], number] = [[], cut.from];
  const end = (to: number) => {
    if (signs.length > 0) parts.push({ signs, from, to });
    [signs, from] = [[], to];
  };
  for (const [index, sign] of seen.entries()) {
    // The dots that lead from a heading to the number of its page are a part of their own.
    const isDot = (at: number) => seen[at]?.sign === '.';
    const isLeader = (at: number) =>
      isDot(at) &&
      [at - 2, at - 1, at].some((one) => isDot(one) && isDot(one + 1) && isDot(one + 2));
    const before = seen[index - 1];
    if (sign.sign === ' ') end(place(sign));
    else {
      if (before !== undefined && signs.length > 0 && isLeader(index) !== isLeader(index - 1))
        end((place(before) + place(sign)) / 2);
      signs.push(sign);
    }
  }
  end(cut.to);
  return parts;
}

/** From where to where on the page, whether a word of letters stands right beside it, and what is asked. */
interface Place {
  readonly y0: number;
  readonly y1: number;
  readonly isAtWord: boolean;
  /** Whether the engine read a word that ٥ looks like. */
  readonly hasFive: boolean;
  readonly kind: PageKind;
  /** How many columns hold ink where digits stand, in heights of the line. */
  readonly inkFrom: (from: number, to: number) => number;
}

/** The words of a group with the numbers that were seen in place of what the engine made of them. */
function withNumbers(
  group: readonly RawWord[],
  parts: readonly Part[],
  place: Place,
): RawWord[] | undefined {
  const words: RawWord[] = [];
  let isChanged = false;
  /** Words and parts that lie over each other, as few together as possible. */
  const open = new Set(parts);
  const waiting = new Set(group);
  const meets = ({ from, to }: Part, { bbox }: RawWord) =>
    Math.min(to, bbox.x1) - Math.max(from, bbox.x0) > 0.35 * Math.min(to - from, bbox.x1 - bbox.x0);
  while (open.size + waiting.size > 0) {
    const ownParts: Part[] = [];
    const ownWords: RawWord[] = [];
    const [part] = open;
    const [word] = waiting;
    if (part !== undefined) {
      ownParts.push(part);
      open.delete(part);
    } else if (word !== undefined) {
      ownWords.push(word);
      waiting.delete(word);
    }
    for (let isMore = true; isMore;) {
      isMore = false;
      for (const one of waiting)
        if (ownParts.some((other) => meets(other, one))) {
          ownWords.push(one);
          waiting.delete(one);
          isMore = true;
        }
      for (const one of open)
        if (ownWords.some((other) => meets(one, other))) {
          ownParts.push(one);
          open.delete(one);
          isMore = true;
        }
    }
    const read =
      ownParts.length === 0
        ? undefined
        : (percentIn(ownWords, ownParts, parts, place) ?? numbersIn(ownWords, ownParts, place));
    isChanged ||= read !== undefined;
    words.push(...(read ?? ownWords));
  }
  return isChanged ? words.toSorted(fromTheRight) : undefined;
}

const DIGIT = '[\\u0660-\\u0669\\u06F0-\\u06F9]';
/** With the ر that old print has for the point, at most once. */
const NUMBER = new RegExp(
  `^(x?)([-.,:%/(]*)(${DIGIT}+(?:[-.,:/]${DIGIT}+)*(?:ر${DIGIT}+)?)([-.,:%/)]*)(x?)$`,
  'u',
);

/** A percent sign with room between it and its number, on either side. */
function percentIn(
  group: readonly RawWord[],
  [part, ...others]: readonly Part[],
  parts: readonly Part[],
  place: Place,
): RawWord[] | undefined {
  if (part === undefined || others.length > 0) return undefined;
  const [sign, ...more] = part.signs;
  if (sign?.sign !== '%' || more.length > 0 || sign.sure < SURE_PERCENT) return undefined;
  if (group.some(({ text }) => letters(text) > MOST_LETTERS_OF_SIGN)) return undefined;
  const at = parts.indexOf(part);
  const isBeside = [parts[at - 1], parts[at + 1]].some((other) =>
    NUMBER.test(
      withOneKind(other?.signs ?? [], place.kind).reduce((all, one) => all + one.sign, ''),
    ),
  );
  if (!isBeside && !(place.hasFive && sign.sure >= VERY_SURE_PERCENT)) return undefined;
  const bbox = { x0: Math.round(part.from), y0: place.y0, x1: Math.round(part.to), y1: place.y1 };
  return [{ text: '٪', confidence: sign.sure * 100, bbox }];
}

function numbersIn(
  group: readonly RawWord[],
  parts: readonly Part[],
  place: Place,
): RawWord[] | undefined {
  const [only] = parts;
  if (group.length > 1 && parts.length === 1 && only !== undefined) {
    // A word that stands by itself beside the number stays by itself.
    const [first, last] = [group[0], group.at(-1)];
    const isLetters = (word?: RawWord) =>
      word !== undefined && letters(word.text) > 0 && !/\p{Nd}/u.test(typedText(word.text));
    const [isAtRight, isAtLeft] = [
      only.signs.at(-1)?.sign === 'x' && isLetters(first),
      only.signs[0]?.sign === 'x' && isLetters(last),
    ];
    if (isAtRight !== isAtLeft) {
      const [word, rest] = isAtRight ? [first, group.slice(1)] : [last, group.slice(0, -1)];
      if (word === undefined) return undefined;
      const { signs, from, to } = only;
      const own = isAtRight
        ? { signs: signs.slice(0, -1), from, to: Math.min(to, word.bbox.x0) }
        : { signs: signs.slice(1), from: Math.max(from, word.bbox.x1), to };
      const read = own.from < own.to ? numbersIn(rest, [own], place) : undefined;
      return read === undefined ? undefined : isAtRight ? [word, ...read] : [...read, word];
    }
  }

  const engine = group.map((word) => typedText(word.text)).join('');
  // Letters beside a number, as in «و٢٠١٩», come from the engine, which knows them.
  const [, start = '', middle = '', end = ''] =
    /^(\P{Nd}*\p{L}\p{M}*)?(\P{L}*)(\p{L}.*)?$/u.exec(engine) ?? [];
  const isLetters = letters(engine) > 0 && !/\p{Nd}/u.test(middle);
  const isDoubted = group.some(({ confidence }) => confidence < DOUBT);
  const isStrange = group.length === 0 || isLetters || !(isDoubted || /\p{Nd}/u.test(engine));
  const least = isStrange ? VERY_SURE : SURE;
  let hasNumber = false;
  const words: RawWord[] = [];
  // The engine takes "ال" before a number for digits of it. Nobody knows these letters.
  const isNumberOfLetters = parts.length > 1 && digits(engine) > 0 && letters(engine) === 0;
  for (const { signs, from, to } of parts) {
    if (isNumberOfLetters && signs.every(({ sign }) => sign === 'x')) continue;
    const own = withOneKind(signs, place.kind);
    const text = own.map(({ sign }) => sign).join('');
    const [, before = '', atLeft = '', number, atRight = '', after = ''] = NUMBER.exec(text) ?? [];
    const isOnlySigns = /^[-.,:%/()]+$/.test(text);
    // A row of dots is no less a row for one that is not sure.
    const isLeader = /^\.{3,}$/.test(text);
    const sure = isLeader
      ? 1
      : Math.min(...own.filter(({ sign }) => sign !== 'x').map((sign) => sign.sure));
    // The engine makes letters of long numbers, but the reader seldom makes a long number of letters.
    const enough = isDoubted && digits(text) > 2 ? SURE : least;
    if (sure < enough || (number === undefined && !isOnlySigns)) return undefined;
    if (
      place.kind === '0-9' &&
      number !== undefined &&
      !(sure >= VERY_SURE && isSurelyEastern(text))
    )
      return undefined;
    // The end of the word before "-19".
    if (/^(?=.*-)(?:[١٩]+|-)*٠(?:[١٩]+|-)*$/.test(text) && /(?:^|-)٠(?:-|$)/.test(text))
      return undefined;
    if (!isLeader && isLookalike(text, group.length === 0 ? undefined : engine, place.isAtWord))
      return undefined;
    // One digit is seen in many a word and in numbers in 0 to 9, but the engine never makes much of one.
    // A digit is narrow, so ink that takes up more room is a word, and one of its letters looks like a digit.
    if (
      number !== undefined &&
      place.inkFrom(from, to) > WIDEST * (0.5 * (text.length + digits(text)))
    )
      return undefined;
    if (parts.length === 1) {
      if (/^[١٩]$/.test(text) && digits(engine) > 1) return undefined;
      if (digits(engine) === 0 && text.length < letters(engine) - 1) return undefined;
    }
    // 0 is drawn as ٥ is, so where the engine is sure of 0 and 1 it knows better.
    const western = asWestern(number ?? '');
    if (
      place.kind !== '٠-٩' &&
      !isDoubted &&
      western !== '' &&
      western === engine.replace(/\P{Nd}/gu, '')
    )
      return undefined;
    const isBeside = before !== '' || after !== '';
    if (isBeside) {
      if (number?.includes('ر') === true) return undefined;
      if (parts.length > 1 || isLetters) return undefined;
      if ((before === '') !== (end === '') || (after === '') !== (start === '')) return undefined;
    } else if (letters(engine) > (/[%ر]/u.test(text) ? MOST_LETTERS_OF_SIGN : 1) && !isLetters)
      return undefined;
    hasNumber ||= number !== undefined;
    const typed =
      number === undefined
        ? turnedRound(text)
        : turnedRound(atRight) + withItsComma(number) + turnedRound(atLeft);
    const eastern = typed.replaceAll('%', '٪').replaceAll(',', '،');
    words.push({
      text: isBeside ? start + eastern + end : eastern,
      confidence: sure * 100,
      bbox: { x0: Math.round(from), y0: place.y0, x1: Math.round(to), y1: place.y1 },
    });
  }
  return hasNumber ? words.reverse() : undefined;
}

/**
 * Full stops, or the dot before a line, look like ٠, and a rule like ١. So does the ا of a word that the
 * engine cut off. Where it left out print, "engine" is undefined: beside a word that is a letter of it.
 */
function isLookalike(text: string, engine: string | undefined, isAtWord: boolean): boolean {
  if (text === '٠' || /^[٠.:]{4,}$/.test(text) || (text === '١' && engine === '|')) return true;
  const isOne = /^[.,]*١[.,]*$/.test(text);
  if (engine === undefined && isOne) return true;
  const hasDigit = /\p{Nd}/u.test(engine ?? '');
  return isAtWord && (isOne || (!hasDigit && /^[.,]*\p{Nd}[.,]*$/u.test(text)));
}

/** The digits 0 to 9 that a number may be taken for, or '' if one of its digits is like none. */
const asWestern = (number: string) =>
  /^[١٥٩.,:/-]+$/.test(number)
    ? number
        .replace(/\P{Nd}/gu, '')
        .replace(/\p{Nd}/gu, (one) => ({ '١': '1', '٥': '0' })[one] ?? '9')
    : '';

/**
 * Print in a line that the engine left out: at most so far from its words as the number of a list stands.
 * What goes on above and below is a rule of a table, which looks like ١.
 */
function leftOut(
  line: RawLine,
  all: readonly RawWord[],
  {
    tall,
    footAt,
    inkOf,
  }: { tall: number; footAt: (x: number) => number; inkOf: (x: number, y: number) => number },
): Box[] {
  if (!line.words.some(isWord)) return [];
  const [x0, , x1] = around(line.words);
  const boxes: Box[] = [];
  let [start, last]: (number | undefined)[] = [undefined, undefined];
  const near = all.map(boxOf).filter(([, top, , bottom]) => {
    const foot = footAt((x0 + x1) / 2);
    return top < foot && bottom > foot - 0.7 * tall;
  });
  for (let x = Math.round(x0 - 4 * tall); x <= x1 + 4 * tall; x++) {
    const foot = footAt(x);
    const isRead = near.some(([left, , right]) => x >= left - 2 && x < right + 2);
    let hasInk = false;
    if (!isRead)
      for (let y = Math.round(foot - 0.7 * tall); y < foot && !hasInk; y++)
        hasInk = inkOf(x, y) < INK;
    if (hasInk) {
      start ??= x;
      last = x + 1;
    }
    if (start === undefined || last === undefined) continue;
    if (!isRead && x - last < 0.45 * tall && x < x1 + 4 * tall) continue;
    const isRule = [-1.05, 0.35].every((share) => {
      for (let at = start ?? 0; at < (last ?? 0); at++)
        if (inkOf(at, Math.round(foot + share * tall)) < INK) return true;
      return false;
    });
    if (!isRule && last - start < 6 * tall)
      boxes.push([start, Math.round(foot - 0.7 * tall), last, Math.round(foot)]);
    [start, last] = [undefined, undefined];
  }
  return boxes;
}

/** New words between those of the line, which stand in the order they are read: from the right. */
function inOrder(words: readonly RawWord[], known: readonly RawWord[]): RawWord[] {
  const isSorted = known.every(
    (word, at) => at === 0 || fromTheRight(known[at - 1] ?? word, word) <= 0,
  );
  return isSorted ? words.toSorted(fromTheRight) : [...words];
}
const fromTheRight = (a: RawWord, b: RawWord) => b.bbox.x0 + b.bbox.x1 - a.bbox.x0 - a.bbox.x1;

/**
 * ١ and 1, ٩ and 9 are drawn alike, and Persian has shapes of its own for ۴, ۵ and ۶ alone. Beside digits
 * that are surely of one kind they are of that kind too.
 */
function withOneKind(seen: readonly SeenSign[], kind: PageKind): readonly SeenSign[] {
  const has = (digits: RegExp) => seen.some(({ sign }) => digits.test(sign));
  const start = has(/[\u06F4-\u06F6]/u) && !has(/[\u0664-\u0666]/u) ? 0x6f0 : 0x660;
  const isShared = kind === '٠-٩' && !has(/[02-8]/);
  if (!isShared && !has(/[\u0660\u0662-\u0668\u06F4-\u06F6]/u)) return seen;
  return seen.map((one) => {
    const digit = /[19\u0660-\u0669\u06F4-\u06F6]/u.test(one.sign)
      ? (one.sign.codePointAt(0) ?? 0) & 15
      : -1;
    return digit < 0 ? one : { ...one, sign: String.fromCodePoint(start + digit) };
  });
}

/** One shape serves for thousands and for the point: three digits after each are thousands. */
function withItsComma(number: string): string {
  const isThousands = /^(?![\u0660\u06F0])\p{Nd}{1,3}(?:,\p{Nd}{3})+(?!\p{Nd}|,)/u.test(number);
  return number.replaceAll(',', isThousands ? '٬' : '٫').replace('ر', '٫');
}
