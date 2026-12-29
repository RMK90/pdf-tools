import type { Direction, ItemNumber, ListItem } from '@pdf-tools/reading';
import { FORMATS, plainNumber, written } from './numbers.ts';
import { escaped, HEAD, mark, runProperties, WORD } from './xml.ts';

/** One level of a numbered list, as Word counts it. */
interface Level {
  readonly format: string;
  /** "%1" stands for the number of the first level. */
  readonly text: string;
  readonly start: number;
  /** Room for the number, in twips. */
  hanging: number;
}

interface Numbering {
  readonly direction: Direction;
  readonly levels: (Level | undefined)[];
  /** What the last item of each level was. Undefined where the level begins anew. */
  readonly counts: (number | undefined)[];
}

/** What a label says: its format, its value, and how it looks around the number. */
interface Pattern {
  readonly format: string;
  readonly text: string;
  readonly value: number;
  /** The numbers of the levels above, where the label repeats them, as in "2.1". */
  readonly above: ReadonlyMap<number, { readonly value: number; readonly format: string }>;
}

const LEVELS = 9;
const STEP = 360;
/** Letters of a label, or a number in it. */
const TOKEN = /\p{Nd}+|[\p{L}\p{M}\u0640]+/gu;
/** Word's own signs, from the font Symbol, as letters that every font has. */
const SIGNS: Readonly<Record<string, string>> = { '\uF0B7': '•', '\uF0A7': '▪', '\uF0D8': '➢' };

const isSign = (label: string) => label === 'o' || !/[\p{L}\p{N}%]/u.test(label);

/**
 * Numbers that Word counts itself. It starts a list of its own only where Word would count something else
 * than what stands on the page, so that a list goes on after a paragraph in between, and somebody who adds
 * an item gets the right numbers.
 */
export class Lists {
  readonly #all: Numbering[] = [];
  #current: Numbering | undefined;

  /** Undefined for a label that Word cannot count. It stays text. */
  numberOf(item: ListItem, direction: Direction): { id: number; level: number } | undefined {
    const level = Math.min(item.depth, LEVELS - 1);
    const pattern = this.#patternOf(item, level);
    if (pattern === undefined) return undefined;
    const numbering =
      this.#current !== undefined && goesOn(this.#current, pattern, level, direction)
        ? this.#current
        : this.#begin(pattern, level, direction);
    numbering.levels[level] ??= { ...pattern, start: pattern.value, hanging: STEP };
    const own = numbering.levels[level];
    own.hanging = Math.max(own.hanging, roomFor(item));
    numbering.counts[level] = pattern.value;
    numbering.counts.fill(undefined, level + 1);
    this.#current = numbering;
    return { id: this.#all.indexOf(numbering) + 1, level };
  }

  #begin(pattern: Pattern, level: number, direction: Direction): Numbering {
    const levels: (Level | undefined)[] = Array.from({ length: LEVELS });
    for (const [at, { value, format }] of pattern.above) {
      const known = this.#current?.levels[at];
      const text = known?.format === format ? known.text : `%${String(at + 1)}.`;
      levels[at] = { format, text, start: value, hanging: known?.hanging ?? STEP };
    }
    levels[level] = { ...pattern, start: pattern.value, hanging: STEP };
    const begun = { direction, levels, counts: Array.from({ length: LEVELS }, () => undefined) };
    this.#all.push(begun);
    return begun;
  }

  #patternOf({ label, number }: ListItem, level: number): Pattern | undefined {
    const above = new Map<number, { value: number; format: string }>();
    if (number === undefined)
      return isSign(label) ? { format: 'bullet', text: signOf(label), value: 1, above } : undefined;
    if (label.includes('%')) return undefined;
    const tokens = [...label.matchAll(TOKEN)];
    const own = tokens.findLast(({ 0: token }) => isWritten(token, number));
    if (own === undefined) return undefined;
    // "2.1" repeats the number of the level above. "14-2" may not: then its 14 is only text.
    const before = tokens.filter(({ index }) => index < own.index);
    const texts = new Map<number, string>();
    for (const [at, token] of before.entries()) {
      const upper = level - before.length + at;
      const value = Number(plainNumber(token[0]));
      if (upper < 0 || !Number.isInteger(value) || value < 1) continue;
      const known = this.#current?.levels[upper];
      if (known === undefined || shownAt(this.#current, upper) !== value) continue;
      above.set(upper, { value, format: known.format });
      texts.set(token.index, `%${String(upper + 1)}`);
    }
    texts.set(own.index, `%${String(level + 1)}`);
    const text = label.replace(TOKEN, (token, index: number) => texts.get(index) ?? token);
    const isPadded = number.style === 'decimal' && /^0\d$/.test(own[0]);
    const format = isPadded ? 'decimalZero' : FORMATS[number.style];
    return { format, text, value: number.value, above };
  }

  /** The part "numbering.xml", or undefined if the document has no lists. */
  xml(): string | undefined {
    if (this.#all.length === 0) return undefined;
    const lists = this.#all.map((one, at) => abstractXml(one, at));
    const numbers = this.#all.map(
      (_, at) =>
        `<w:num w:numId="${String(at + 1)}"><w:abstractNumId w:val="${String(at)}"/></w:num>`,
    );
    return `${HEAD}<w:numbering xmlns:w="${WORD}">${lists.join('')}${numbers.join('')}</w:numbering>`;
  }
}

/** What Word writes for a level above: its last number, or where it would begin. */
const shownAt = (list: Numbering | undefined, level: number) =>
  list?.counts[level] ?? list?.levels[level]?.start;

const isWritten = (token: string, { style, value }: ItemNumber): boolean => {
  const [given, wanted] = [plainNumber(token), plainNumber(written(style, value))];
  return given === wanted || (style === 'decimal' && given === `0${wanted}`);
};

const signOf = (label: string) =>
  Array.from(label, (sign) => SIGNS[sign] ?? (/\p{Co}/u.test(sign) ? '•' : sign)).join('');

/** Whether Word would count this item as the page does, if it belonged to this list. */
function goesOn(
  { direction, levels, counts }: Numbering,
  { format, text, value, above }: Pattern,
  level: number,
  own: Direction,
): boolean {
  if (direction !== own) return false;
  if ([...above].some(([at, upper]) => (counts[at] ?? levels[at]?.start) !== upper.value))
    return false;
  const known = levels[level];
  // A level that this list has not had yet can begin with any number.
  if (known === undefined) return true;
  if (known.format !== format || known.text !== text) return false;
  const last = counts[level];
  return format === 'bullet' || value === (last === undefined ? known.start : last + 1);
}

/** About the width of the label, and of a space after it. */
function roomFor({ label, runs }: ListItem): number {
  const size = runs[0]?.size ?? 11;
  const width = (Array.from(label).length * 0.5 + 0.5) * size * 20;
  return Math.min(2000, Math.max(STEP, Math.ceil(width / 60) * 60));
}

const FURTHER = ['decimal', 'lowerLetter', 'lowerRoman'];

function abstractXml({ direction, levels }: Numbering, at: number): string {
  // Levels that the document does not use are what somebody gets who moves an item further in.
  const isBullets = levels.find((level) => level !== undefined)?.format === 'bullet';
  const xml = Array.from({ length: LEVELS }, (_, level) => {
    const own = levels[level] ?? {
      format: isBullets ? 'bullet' : (FURTHER[level % 3] ?? 'decimal'),
      text: isBullets ? '•' : `%${String(level + 1)}.`,
      start: 1,
      hanging: STEP,
    };
    // The number takes the direction of its own marks, not that of the paragraph.
    const look = runProperties({ rtl: direction === 'rtl' ? mark('rtl') : '' });
    const from = STEP * (level + 1) + own.hanging;
    return `<w:lvl w:ilvl="${String(level)}">${mark('start', own.start)}${mark('numFmt', own.format)}${mark('lvlText', escaped(own.text))}${mark('lvlJc', 'left')}<w:pPr><w:ind w:left="${String(from)}" w:hanging="${String(own.hanging)}"/></w:pPr>${look}</w:lvl>`;
  });
  // Word takes lists with the same number here for one and the same.
  const id = (0x10000001 + at * 0x01000193).toString(16).toUpperCase().padStart(8, '0').slice(-8);
  return `<w:abstractNum w:abstractNumId="${String(at)}"><w:nsid w:val="${id}"/>${mark('multiLevelType', 'multilevel')}${xml.join('')}</w:abstractNum>`;
}
