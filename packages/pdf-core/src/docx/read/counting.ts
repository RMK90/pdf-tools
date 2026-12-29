import { tokensOf } from './tags.ts';

/**
 * The numbers of lists. They are not in the text of a Word file: Word counts them when it opens it. This
 * counts them as Word does, from ISO 29500-1, 17.9.
 */
interface Level {
  start: number;
  format: string;
  text: string;
  /** Counts on when an item further out than this comes, and not when any does. 0: always counts on. */
  restart: number | undefined;
}

interface List {
  readonly abstract: string;
  /** Where a list begins that shares its levels with another. */
  readonly starts: Map<number, number>;
}

const DEPTH = 9;

export class Counter {
  readonly #levels = new Map<string, Map<number, Level>>();
  readonly #lists = new Map<string, List>();
  /** By the levels, which several lists can share: they then count on together. */
  readonly #counts = new Map<string, (number | undefined)[]>();
  readonly #begun = new Set<string>();

  constructor(xml: string) {
    let abstract = '';
    let list: List | undefined;
    let level = 0;
    let own: Level | undefined;
    let isOverride = false;
    for (const token of tokensOf(xml)) {
      if (token.kind === 'close' && token.name === 'w:lvlOverride') isOverride = false;
      if (token.kind !== 'open') continue;
      const { name, attributes } = token;
      const value = attributes.get('w:val') ?? '';
      if (name === 'w:abstractNum') {
        abstract = attributes.get('w:abstractNumId') ?? '';
        this.#levels.set(abstract, new Map());
      } else if (name === 'w:num') {
        list = { abstract: '', starts: new Map() };
        this.#lists.set(attributes.get('w:numId') ?? '', list);
      } else if (name === 'w:abstractNumId' && list !== undefined) {
        const id = [...this.#lists].find(([, one]) => one === list)?.[0] ?? '';
        list = { ...list, abstract: value };
        this.#lists.set(id, list);
      } else if (name === 'w:lvlOverride') {
        isOverride = true;
        level = Number(attributes.get('w:ilvl'));
      } else if (name === 'w:startOverride') list?.starts.set(level, Number(value));
      else if (name === 'w:lvl' && !isOverride) {
        level = Number(attributes.get('w:ilvl'));
        own = { start: 0, format: 'decimal', text: '', restart: undefined };
        this.#levels.get(abstract)?.set(level, own);
      } else if (own !== undefined && !isOverride) {
        if (name === 'w:start') own.start = Number(value);
        if (name === 'w:numFmt') own.format = value;
        if (name === 'w:lvlText') own.text = value;
        if (name === 'w:lvlRestart') own.restart = Number(value);
      }
    }
  }

  /** What Word writes before this paragraph. Call it for every item, in the order of the text. */
  next(id: string, level: number): { text: string; isNumber: boolean } | undefined {
    const list = this.#lists.get(id);
    const levels = this.#levels.get(list?.abstract ?? '');
    const own = levels?.get(level);
    if (list === undefined || levels === undefined || own === undefined) return undefined;
    const counts = this.#counts.get(list.abstract) ?? new Array<number | undefined>(DEPTH);
    this.#counts.set(list.abstract, counts);
    const begins = list.starts.get(level);
    const isFirst = begins !== undefined && !this.#begun.has(`${id}/${String(level)}`);
    this.#begun.add(`${id}/${String(level)}`);
    const last = counts[level];
    counts[level] = isFirst ? begins : last === undefined ? own.start : last + 1;
    for (let below = level + 1; below < DEPTH; below++) {
      const restart = levels.get(below)?.restart;
      if (restart === undefined || (restart !== 0 && level < restart)) counts[below] = undefined;
    }
    const text = own.text.replace(/%([1-9])/g, (_, number: string) => {
      const at = Number(number) - 1;
      const shown = levels.get(at);
      return numberAs(shown?.format ?? 'decimal', counts[at] ?? shown?.start ?? 1);
    });
    return { text, isNumber: own.format !== 'bullet' && own.format !== 'none' };
  }
}

function numberAs(format: string, value: number): string {
  const letters = LETTERS[format];
  if (letters !== undefined) {
    const all = Array.from(letters);
    const round = Math.floor((value - 1) / all.length) + 1;
    return value < 1 ? '' : (all[(value - 1) % all.length] ?? '').repeat(round);
  }
  switch (format) {
    case 'decimalZero':
      return String(value).padStart(2, '0');
    case 'upperRoman':
      return inRoman(value);
    case 'lowerRoman':
      return inRoman(value).toLowerCase();
    case 'bullet':
    case 'none':
      return '';
    default:
      return String(value);
  }
}

const LETTERS: Readonly<Record<string, string>> = {
  lowerLetter: 'abcdefghijklmnopqrstuvwxyz',
  upperLetter: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  arabicAlpha: 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي',
  arabicAbjad: 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ',
};

function inRoman(value: number): string {
  const digits = [
    ['I', 'V', 'X'],
    ['X', 'L', 'C'],
    ['C', 'D', 'M'],
  ] as const;
  const parts = digits.map(([one, five, ten], place) => {
    const digit = Math.floor(value / 10 ** place) % 10;
    if (digit === 9) return one + ten;
    if (digit === 4) return one + five;
    return (digit > 4 ? five : '') + one.repeat(digit % 5);
  });
  return 'M'.repeat(Math.floor(value / 1000)) + parts.reverse().join('');
}
