import type { Run, TabStop } from '../blocks.ts';
import type { Cluster } from '../clusters.ts';
import { directionProblem, type Direction } from '../direction.ts';
import { isInNumber } from '../order.ts';
import { kindOf } from '../script.ts';
import { isInk, styleOf, type Line } from './lines.ts';
import { sizeKey } from './parts.ts';
import { isHyphen, jointOf } from './parted.ts';

interface Sign {
  readonly text: string;
  readonly from: Cluster;
  /** Part of a number that runs from the left, and says nothing of the signs around it. */
  readonly isNumber?: true;
  direction?: Direction;
  /** Of a tab: what filled the room, and up to where. */
  readonly leader?: TabStop['leader'];
  readonly to?: Cluster;
  /** The first one of a line. */
  startsLine?: true;
  /** How far it stands above its line, with the layout. */
  rise?: number;
}

/** Signs without letters of their own: they are written as the ones that people type. */
const TYPED: Readonly<Record<string, string>> = {
  // They look like brackets, and stand here in the order in which they are read.
  '\uFD3F': '(',
  '\uFD3E': ')',
  '\uFDFD': 'بسم الله الرحمن الرحيم',
};
export const typed = (text: string): string =>
  text.replace(/[\uFD3E\uFD3F\uFDFD]/g, (sign) => TYPED[sign] ?? sign);

/**
 * The words of these lines one after the other. Letters that look alike and run the same way are one run.
 * "leave" letters at the beginning are left out: they are the label.
 */
export const runsOf = (lines: readonly Line[], base: Direction, leave = 0): Run[] =>
  textOfLines(lines, base, leave).runs;

/** A tab of a text whose layout is kept, with the place of the text after it, from the left of the page. */
export interface PlacedTab {
  readonly left: number;
  readonly right: number;
  readonly leader?: TabStop['leader'];
  /** What fills the room ends where this place does, and nothing has to stand there. */
  readonly isEnd?: boolean;
}
export interface TextOfLines {
  readonly runs: Run[];
  readonly tabs: readonly PlacedTab[];
  /** How long the text is up to the end of each line but the last. Undefined where a line has none of it. */
  readonly lineEnds?: readonly number[];
  /** The first letter after the label. */
  readonly first: Cluster | undefined;
}

export function textOfLines(lines: readonly Line[], base: Direction, leave = 0): TextOfLines {
  const isPlaced = isPlacedText(lines);
  let signs: Sign[] = [];
  const directionIn = (cluster: Cluster) =>
    isInNumber(cluster) ? ({ direction: 'ltr', isNumber: true } as const) : {};
  const space = (text: string, cluster?: Cluster) => {
    const last = signs.at(-1);
    if (last !== undefined && last.text !== '\t' && last.text !== ' ')
      signs.push({
        text,
        from: last.from,
        ...(cluster === undefined ? {} : directionIn(cluster)),
      });
  };
  for (const [at, line] of lines.entries()) {
    if (at > 0 && !joinsWord(signs, line)) space(' ');
    const start = signs.length;
    for (const [nth, { letters }] of line.cells.entries()) {
      if (nth > 0) space(line.hasTabs === true || (isPlaced && lines.length === 1) ? '\t' : ' ');
      for (const cluster of letters)
        if (isInk(cluster))
          signs.push({
            ...{ text: typed(cluster.text), from: cluster },
            ...directionIn(cluster),
            ...(isPlaced ? riseOf(cluster, line) : {}),
          });
        else space(' ', cluster);
    }
    const first = signs[start];
    if (at > 0 && first !== undefined) first.startsLine = true;
  }
  signs.splice(0, leave);
  while (signs[0] !== undefined && signs[0].text.trim() === '') signs.shift();
  while (signs.length > 0 && signs.at(-1)?.text.trim() === '') signs.pop();
  if (isPlaced) signs = withLeaders(signs);
  if (isPlaced) lowerLabels(signs);
  giveDirections(signs, base);
  const ends = isPlaced ? lineEndsIn(signs) : [];
  return {
    runs: joined(signs),
    tabs: isPlaced ? tabsIn(signs) : [],
    first: signs[0]?.from,
    ...(isPlaced && ends.length === lines.length - 1 ? { lineEnds: ends } : {}),
  };
}

/** Of a letter clearly smaller than its line. The reader has put it on the line, and its own height is known. */
function riseOf({ size, letter }: Cluster, line: Line): Pick<Sign, 'rise'> {
  const rise = line.baseline - letter.baseline;
  const isOff = Math.abs(rise) > line.size * 0.1 && Math.abs(rise) < line.size;
  // A large first letter is put on a line of its text with another size.
  if (!isOff || size !== letter.size || size > line.size * 0.85) return {};
  return { rise: Math.round(rise * 2) / 2 };
}

/** Longer than any number of a note, or away from the letters of its line, it is a text of its own size. */
const RAISED = { letters: 12, numbers: 40, gap: 0.6, note: 3 };
/** The numbers of several notes: "14,15,16" or "14–16". */
const NUMBERS = /^[\p{Nd}*,،;؛\-–]+$/u;
function lowerLabels(signs: readonly Sign[]): void {
  const ink = signs.filter(({ text }) => text.trim() !== '');
  for (let from = 0; from < ink.length;) {
    let to = from + 1;
    if (ink[from]?.rise !== undefined) {
      while (to < ink.length && ink[to]?.rise !== undefined) to++;
      // The number before a note stands a little apart.
      const isNote = from === 0 && ink.slice(from, to).every(({ text }) => /[\p{Nd}*]/u.test(text));
      const gap = isNote ? RAISED.note : RAISED.gap;
      const isBeside = (own: Sign | undefined, other: Sign | undefined) =>
        own !== undefined &&
        other !== undefined &&
        Math.max(own.from.left - other.from.right, other.from.left - own.from.right) <
          other.from.size * gap &&
        Math.abs(own.from.baseline - other.from.baseline) < other.from.size;
      const areNumbers = NUMBERS.test(
        ink
          .slice(from, to)
          .map(({ text }) => text)
          .join(''),
      );
      const isOwn =
        to - from <= (areNumbers ? RAISED.numbers : RAISED.letters) &&
        (isBeside(ink[from], ink[from - 1]) || isBeside(ink[to - 1], ink[to]));
      if (!isOwn) for (const sign of ink.slice(from, to)) delete sign.rise;
    }
    from = to;
  }
}

function lineEndsIn(signs: readonly Sign[]): number[] {
  const ends: number[] = [];
  let length = 0;
  for (const [at, { text, startsLine }] of signs.entries()) {
    if (startsLine === true && at > 0) ends.push(length);
    length += text.length;
  }
  return ends;
}

/** Whether the layout is wanted: then its letters say how they look. */
export const isPlacedText = (lines: readonly Line[]): boolean => {
  const first = lines[0]?.cells[0]?.letters.find(isInk);
  return first !== undefined && styleOf(first).look !== undefined;
};

const LEADERS: Readonly<Record<string, NonNullable<TabStop['leader']>>> = {
  '.': '.',
  '\u2026': '.',
  '\u00B7': '.',
  _: '_',
};
/** So many dots or strokes in a row fill the room up to a place. */
const FILLS = 4;

/** Dots up to the number of a page, or strokes to write a name on, become a tab: they fill whatever room there is. */
function withLeaders(signs: readonly Sign[]): Sign[] {
  const out: Sign[] = [];
  for (let at = 0; at < signs.length;) {
    const sign = signs[at] as Sign;
    const leader = LEADERS[sign.text];
    let [to, count] = [at, 0];
    while (
      leader !== undefined &&
      to < signs.length &&
      (LEADERS[signs[to]?.text ?? ''] === leader ||
        (leader === '.' && signs[to]?.text.trim() === ''))
    ) {
      if (signs[to]?.text.trim() !== '') count += signs[to]?.text === '\u2026' ? 3 : 1;
      to++;
    }
    if (leader === undefined || count < FILLS) {
      out.push(sign);
      at++;
      continue;
    }
    const last = signs.slice(at, to).findLast(({ text }) => text.trim() !== '') ?? sign;
    if (leader === '.') while (out.at(-1)?.text.trim() === '') out.pop();
    const startsLine = signs.slice(at, to).some((own) => own.startsLine);
    out.push({
      ...{ text: '\t', from: sign.from, leader, to: last.from },
      ...(startsLine ? { startsLine } : {}),
    });
    at = to;
  }
  return out;
}

function tabsIn(signs: readonly Sign[]): PlacedTab[] {
  return signs.flatMap((sign, at): PlacedTab[] => {
    if (sign.text !== '\t') return [];
    const end = signs.findIndex(({ text }, nth) => nth > at && text === '\t');
    const { leader, to } = sign;
    const after = signs
      .slice(at + 1, end < 0 ? undefined : end)
      .filter(({ text }) => text.trim() !== '')
      .map(({ from }) => from);
    // After strokes to write on, the text goes on wherever they end.
    const isEnd = to !== undefined && (leader === '_' || after.length === 0);
    // Between two tabs stands nothing: the first one leads to where the second begins.
    const next = signs[end]?.from;
    const own = isEnd ? [to] : after.length > 0 || next === undefined ? after : [next];
    return [
      {
        left: Math.min(...own.map((one) => one.left)),
        right: Math.max(...own.map((one) => one.right)),
        ...(leader === undefined ? {} : { leader }),
        ...(isEnd ? { isEnd } : {}),
      },
    ];
  });
}

/** A word that is parted at the end of a line, in Latin letters only: Arabic is never parted. */
function joinsWord(signs: Sign[], next: Line): boolean {
  const [before, hyphen] = [signs.at(-2), signs.at(-1)?.text];
  if (before === undefined || !isHyphen(hyphen)) return false;
  const textOf = (letters: readonly { readonly text: string }[]) =>
    letters.map(({ text }) => text).join('');
  const last = signs.slice(-LONGEST, -1);
  const joint = jointOf(
    textOf(last),
    textOf(next.cells[0]?.letters.slice(0, LONGEST) ?? []),
    hyphen,
  );
  if (joint === undefined) return false;
  signs.pop();
  if (joint !== '') signs.push({ ...before, text: joint });
  return true;
}
/** No word has more letters. */
const LONGEST = 60;

/** Numbers and signs go with the letters around them, or else with the paragraph. */
function giveDirections(signs: readonly Sign[], base: Direction): void {
  // Numbers in a word with Latin letters belong to it: "COVID-19".
  for (let from = 0; from < signs.length;) {
    let to = from;
    while (to < signs.length && signs[to]?.text.trim() !== '') to++;
    const word = signs.slice(from, to);
    // The sign that stretches a word belongs to no script, and so goes with its neighbours.
    const kinds = word.map(({ text }) => (/^\u0640+$/.test(text) ? 'sign' : kindOf(text)));
    for (const [at, sign] of word.entries()) {
      const kind = kinds[at];
      if (kind === 'ltr' || kind === 'rtl') sign.direction = kind;
      else if (kind === 'number' && kinds.includes('ltr') && !kinds.includes('rtl'))
        sign.direction = 'ltr';
    }
    from = to + 1;
  }
  for (let from = 0; from < signs.length;) {
    if (signs[from]?.direction !== undefined) {
      from++;
      continue;
    }
    let to = from;
    while (to < signs.length && signs[to]?.direction === undefined) to++;
    const [before, after] = [signs[from - 1], signs[to]].map((sign) =>
      sign?.isNumber === true ? undefined : sign?.direction,
    );
    const own = before !== undefined && before === after ? before : base;
    for (const sign of signs.slice(from, to)) sign.direction = own;
    from = to;
  }
}

function joined(signs: readonly Sign[]): Run[] {
  const runs: (Run & { text: string })[] = [];
  for (const { text, from, direction = 'ltr', rise } of signs) {
    const { isBold, isItalic, colour, look: placed } = styleOf(from);
    const look = {
      ...{ direction, size: sizeKey(from.size), isBold, isItalic, colour },
      ...(placed?.font === undefined ? {} : { font: placed.font }),
      ...(placed?.isUnderlined === undefined ? {} : { isUnderlined: true as const }),
      ...(rise === undefined ? {} : { rise }),
    };
    const last = runs.at(-1);
    // Nobody sees the look of a space. Some programs take the sign that stretches a word from another font.
    const isSame =
      last !== undefined &&
      last.direction === direction &&
      (/^[ \u0640]+$/.test(text) ||
        (last.size === look.size &&
          last.isBold === isBold &&
          last.isItalic === isItalic &&
          last.colour === colour &&
          last.font === look.font &&
          last.rise === look.rise &&
          last.isUnderlined === look.isUnderlined));
    if (isSame) last.text += text;
    else runs.push({ text, ...look });
  }
  // A sign can be a letter that no direction was found for.
  return runs.map((run) =>
    directionProblem(run) === 'direction'
      ? { ...run, direction: run.direction === 'rtl' ? 'ltr' : 'rtl' }
      : run,
  );
}

export const textOfRuns = (runs: readonly Run[]): string => runs.map(({ text }) => text).join('');
