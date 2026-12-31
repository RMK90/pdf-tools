import type { Run, TabStop } from '@pdf-tools/reading';
import { isArabicRun, scaleOf, type Fonts } from './fonts.ts';

/**
 * Word breaks lines by its own fonts, which are never quite as wide as those of the PDF. This breaks them
 * beforehand, with the widths of these fonts, and says how much wider or closer the letters have to stand so
 * that each line ends where it did (docs/tools/docx.md, "Lines").
 */
interface Room {
  readonly width: number;
  /** Less room for the first line, or more where it is below 0. */
  readonly firstLine: number;
  readonly lines: number;
  readonly tabs: readonly TabStop[];
  readonly isJustified: boolean;
  /** How many letters stand before the end of each line but the last, if the page says it. */
  readonly ends?: readonly number[] | undefined;
}

/** Widths are measured, and Word rounds: so much is left over. */
const SPARE = 1.0005;
/** Words in Arabic letters are up to so much wider in Word than its fonts say (measured). */
const SPARE_ARABIC = 1.012;
/** In hundredths. Closer or wider than this, letters look like others. */
const [CLOSEST, WIDEST] = [86, 108];
const SLACK = 0.1;
const CLOSEST_TABS = 65;
/** From 100 outwards, so that the first that fits is the one that changes least. */
const TRIES = Array.from({ length: 2 * (100 - CLOSEST) + 1 }, (_, at) =>
  at % 2 === 0 ? 100 - at / 2 : 100 + (at + 1) / 2,
).filter((one) => one <= WIDEST);

/** Only where a line too many would be left, which can push a page over its end. */
const CLOSER = [85, 84, 83, 82, 81, 80];

/** In hundredths: 100 where nothing has to change. */
export function fitOf(runs: readonly Run[], room: Room, fonts: Fonts): number {
  if (room.lines <= 0 || room.width <= 0) return 100;
  if (runs.some(({ text }) => text.includes('\t')))
    return room.lines === 1 ? fitOfTabs(runs, room, fonts) : 100;
  const words = wordsOf(runs, fonts);
  if (room.lines === 1) {
    const wide = words.reduce(
      (sum, { width, space }, at) => sum + width + (at < words.length - 1 ? space : 0),
      0,
    );
    const most = room.width - room.firstLine;
    return wide * SPARE <= most
      ? 100
      : Math.max(CLOSEST, Math.floor((most / (wide * SPARE)) * 100));
  }
  const wanted = room.ends;
  let best = { fit: 100, wrong: Infinity, later: Infinity };
  const wrongAt = (words: readonly Word[], more: number) => {
    const ends = endsOf(words, more, room);
    // A line too many moves everything below it.
    const lines = Math.abs(ends.length + 1 - room.lines) * 10;
    const others =
      wanted === undefined
        ? 0
        : wanted.filter((end) => !ends.some((own) => Math.abs(own - end) <= 1)).length;
    return lines + others;
  };
  // Most texts have one scale, and need no second count of their words.
  const scales = new Set(runs.map((run) => fonts.of(run).scale));
  const [areAlike, scale] = [scales.size === 1, [...scales][0] ?? 100];
  const isArabic = runs.some((run) => isArabicRun(run) && fonts.isInWord(run));
  for (const fit of TRIES) {
    const wrongWith = (spare: number) =>
      areAlike
        ? wrongAt(words, (scaleOf(scale, fit) / scale) * spare)
        : wrongAt(wordsOf(runs, fonts, fit), spare);
    // The figures of the font come first. Of two fits that are as good, the one with room to spare is.
    const wrong = wrongWith(SPARE);
    if (wrong > best.wrong) continue;
    const later = isArabic ? wrongWith(SPARE_ARABIC) : wrong;
    if (wrong < best.wrong || later < best.later) best = { fit, wrong, later };
    if (wrong === 0 && later === 0) break;
  }
  if (best.wrong >= 10)
    for (const fit of CLOSER) {
      const ends = endsOf(wordsOf(runs, fonts, fit), SPARE, room);
      if (ends.length + 1 === room.lines && isAsOnPage(ends, wanted)) return fit;
    }
  return best.wrong >= 10 && wanted === undefined ? 100 : best.fit;
}

/** Whether a line at least ends as on the page. Formulas below each other have as many lines, and none does. */
const isAsOnPage = (ends: readonly number[], wanted: readonly number[] | undefined) =>
  wanted === undefined || wanted.some((end) => ends.some((own) => Math.abs(own - end) <= 1));

/** How the lines of a paragraph come to end where they did. */
export interface Lines {
  /** The width of the letters, in hundredths. */
  readonly scale: number;
  /** So much less room than the column has, in points. Below 0 it is more. */
  readonly narrower: number;
  /** Letters before each line that was ended by whoever wrote it, though the next word had room. */
  readonly breaks: readonly number[];
}

/** Letters this much closer or wider nobody sees. */
const UNSEEN = 3;
/** And by so much the widths of Word can differ from ours. */
const UNSURE = 0.75;
/** Widths are nearly right: a word had room where it needs clearly less than the longest line. */
const CLEARLY = 0.97;

/**
 * The end of a line says two things: how much room the text had, since the next word was too long for it, or
 * that somebody ended the line. Only text that is even on one side shows which (docs/tools/docx.md, "Lines").
 */
export function linesOf(runs: readonly Run[], room: Room, fonts: Fonts): Lines {
  const own = sidesOf(runs, room, fonts);
  if (room.width <= 0 || room.lines < 2 || runs.some(({ text }) => text.includes('\t'))) return own;
  const least = longestWord(wordsOf(runs, fonts), room.ends) * (own.scale / 100) * NO_BREAK;
  return room.width - own.narrower >= least ? own : { ...own, narrower: room.width - least };
}

/** A word that has a little too little room is parted by Word, wherever that is. */
const NO_BREAK = 1.02;

/** Of the words that the page has in one piece. The address of a page can go on in the next line. */
function longestWord(words: readonly Word[], ends: readonly number[] = []): number {
  const whole = words.filter(({ end }, at) => {
    const from = words[at - 1]?.end ?? 0;
    return !ends.some((one) => one > from && one < end - 1);
  });
  return Math.max(0, ...whole.map(({ width }) => width));
}

function sidesOf(runs: readonly Run[], room: Room, fonts: Fonts): Lines {
  const scale = fitOf(runs, room, fonts);
  const { ends, lines, isJustified } = room;
  const plain = { scale, narrower: 0, breaks: [] };
  if (room.width <= 0 || ends === undefined || ends.length !== lines - 1) return plain;
  if (lines < 2 || isJustified) return plain;
  if (runs.some(({ text }) => text.includes('\t'))) return plain;
  const words = wordsOf(runs, fonts);
  const isRight = (fit: number) => {
    const own = endsOf(words, (fit / 100) * SPARE, room);
    return (
      own.length === ends.length && own.every((end, at) => Math.abs(end - (ends[at] ?? 0)) <= 1)
    );
  };
  const isSure = [scale - UNSURE, scale, scale + UNSURE].every(isRight);
  if (Math.abs(scale - 100) <= UNSEEN && isSure) return plain;

  const byLine: Word[][] = [[]];
  for (const word of words) {
    byLine.at(-1)?.push(word);
    if (Math.abs(word.end - (ends[byLine.length - 1] ?? Infinity)) <= 1) byLine.push([]);
  }
  if (byLine.length !== lines || byLine.some((line) => line.length === 0)) return plain;
  const wide = byLine.map((line, at) => {
    const letters = line.reduce((sum, { width, space }) => sum + width + space, 0);
    return letters - (line.at(-1)?.space ?? 0) + (at === 0 ? room.firstLine : 0);
  });
  const longest = Math.max(...wide);
  const withNext = byLine
    .slice(1)
    .map((line, at) => (wide[at] ?? 0) + (byLine[at]?.at(-1)?.space ?? 0) + (line[0]?.width ?? 0));
  const text = runs.map((run) => run.text).join('');
  const isEnded = withNext.map(
    (all, at) => all < longest * CLEARLY && /\s/.test(text.charAt((ends[at] ?? 0) - 1)),
  );
  let own = Math.min(100, Math.floor((room.width / (longest * SPARE)) * 100));
  // Word takes whole hundredths of a font that is drawn closer already, and rounds up as often as down.
  const drawn = (fit: number) =>
    Math.max(
      ...[...new Set(runs.map((run) => fonts.of(run).scale))].map((one) => scaleOf(one, fit) / one),
    );
  while (own >= CLOSEST && longest * SPARE * drawn(own) > room.width) own--;
  if (own < CLOSEST) return plain;
  const least = (longest * own) / 100;
  const most =
    (Math.min(Infinity, ...withNext.filter((_, at) => isEnded[at] !== true)) * own) / 100;
  // Halfway, so that neither a little more nor a little less changes a line.
  const side = most <= least ? room.width : Math.min(room.width, (least + most) / 2);
  const breaks = ends.filter((_, at) => isEnded[at] === true);
  // Where every line has its break, no other is wanted, however wide the letters of another font are.
  const narrower = breaks.length === ends.length ? -room.width * SLACK : room.width - side;
  return { scale: own, narrower, breaks };
}

interface Word {
  readonly width: number;
  /** Of the space after it, which may hang over the end of a line. */
  readonly space: number;
  /** Letters of the text up to its end, with the space. */
  readonly end: number;
}

/** What Word keeps together: up to a space, and up to a hyphen inside a word. */
function wordsOf(runs: readonly Run[], fonts: Fonts, fit = 100): Word[] {
  const words: { width: number; space: number; end: number }[] = [];
  let isOpen = false;
  let end = 0;
  const parts = /[ \r\n]+|[^ \r\n\u2013\u00AD-]*[\u2013\u00AD-]|[^ \r\n\u2013\u00AD-]+/g;
  for (const run of runs)
    for (const [part] of run.text.matchAll(parts)) {
      end += part.length;
      const last = words.at(-1);
      if (/^\s/.test(part)) {
        if (last !== undefined) {
          last.space += fonts.widthOf(run, ' ', fit);
          last.end = end;
        }
        isOpen = false;
        continue;
      }
      const width = fonts.widthOf(run, part, fit);
      if (isOpen && last !== undefined) {
        last.width += width;
        last.end = end;
      } else words.push({ width, space: 0, end });
      isOpen = !/[\u2013\u00AD-]$/.test(part);
    }
  return words;
}

/**
 * Where Word ends the lines but the last. In a justified text it takes one more word by making the spaces
 * narrower, by a quarter at most, and only by less than half of what they would grow without it (measured).
 */
function endsOf(words: readonly Word[], fit: number, room: Room): number[] {
  const ends: number[] = [];
  let [left, spaces, gaps] = [room.width - room.firstLine, 0, 0];
  let last: Word | undefined;
  const nextLine = (end: number) => {
    ends.push(end);
    [left, spaces, gaps] = [room.width, 0, 0];
    last = undefined;
  };
  for (const { width, space, end } of words) {
    const own = width * fit;
    const before = (last?.space ?? 0) * fit;
    const over = own + before - left;
    if (last !== undefined && over > 0) {
      const isTaken =
        room.isJustified &&
        over <= (spaces + before) / 4 &&
        2 * (over / (gaps + 1)) <= left / Math.max(gaps, 1);
      if (!isTaken) nextLine(last.end);
    }
    if (last !== undefined) {
      left -= before;
      spaces += before;
      gaps++;
    }
    left -= own;
    last = { width, space, end };
    // A word that is longer than a line goes on in the next one.
    for (; left < 0 && own > room.width; left += room.width) ends.push(end);
  }
  return ends;
}

/**
 * A line as Word sets it: with a space for every tab whose place its text has passed already, since Word
 * would go on to a place of its own there. And where the line ends, or 0 if a side of it is held by a tab.
 */
export function lineWithTabs(
  runs: readonly Run[],
  { tabs, firstLine }: Pick<Room, 'tabs' | 'firstLine'>,
  scale: number,
  fonts: Fonts,
): { readonly runs: readonly Run[]; readonly end: number } {
  const parts = partsOf(runs, fonts).map((wide) => (wide * scale) / 100);
  let end = firstLine + (parts[0] ?? 0);
  let at = 0;
  const own = runs.map((run) => {
    const [first = '', ...others] = run.text.split('\t');
    const rest = others.map((text) => {
      const tab = tabs[at++];
      const wide = parts[at] ?? 0;
      if (tab !== undefined && end >= tab.at) {
        end += (fonts.widthOf(run, ' ') * scale) / 100 + wide;
        return ` ${text}`;
      }
      const share = { start: 0, center: 0.5, end: 1 }[tab?.align ?? 'start'];
      end = Math.max(end, (tab?.at ?? end) - share * wide) + wide;
      return `\t${text}`;
    });
    return rest.length === 0 ? run : { ...run, text: [first, ...rest].join('') };
  });
  const last = tabs.at(-1);
  return { runs: own, end: last !== undefined && last.align !== 'start' ? 0 : end };
}

/** How wide the pieces between the tabs are. */
function partsOf(runs: readonly Run[], fonts: Fonts): readonly number[] {
  const parts = [0];
  for (const run of runs)
    for (const [at, text] of run.text.split('\t').entries()) {
      if (at > 0) parts.push(0);
      parts[parts.length - 1] = (parts.at(-1) ?? 0) + fonts.widthOf(run, text);
    }
  return parts;
}

/** Text between tabs has to end before the next one stands. */
function fitOfTabs(runs: readonly Run[], { width, firstLine, tabs }: Room, fonts: Fonts): number {
  const parts = partsOf(runs, fonts);
  let fit = 1;
  let end = firstLine;
  for (const [at, wide] of parts.entries()) {
    const tab = tabs[at - 1];
    const next = tabs[at];
    const from = tab === undefined ? firstLine : tab.at;
    const align = tab?.align ?? 'start';
    const until = next === undefined ? width : next.at;
    const room =
      align === 'start'
        ? until - from
        : align === 'end'
          ? from - end
          : 2 * Math.min(from - end, until - from);
    if (wide > 0 && room > 0) fit = Math.min(fit, room / (wide * SPARE));
    end = from + (align === 'start' ? wide : align === 'center' ? wide / 2 : 0);
  }
  // Where they do not, everything after them would go to another tab, or into the next line.
  return Math.max(CLOSEST_TABS, Math.floor(fit * 100));
}
