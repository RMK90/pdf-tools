import type { DocumentBlocks, FontFacts, Run } from '@pdf-tools/reading';
import { ARABIC_SIGNS, arabicWidths, latinWidths, LETTERS } from './font-widths.ts';
import { runsOf } from './visit.ts';

/** The font that Word is told, and how much wider or narrower its letters are drawn, in hundredths. */
export interface WordFont {
  readonly name: string;
  readonly scale: number;
}

const ARABIC = /[\p{Script=Arabic}\u0640]/u;
const DIGITS_AND_SIGNS = /[\p{N}\p{P}\p{Z}\p{S}]/u;
const FIRST_SHAPE = 0xfe80;
const SHAPES = 0xfefc - FIRST_SHAPE + 1;

/** A letter of an Arabic word: its shapes alone, at the end, at the beginning and in the middle. */
const shapesOf = new Map<string, number[]>();
for (let at = 0; at < SHAPES; at++) {
  const letter = String.fromCharCode(FIRST_SHAPE + at).normalize('NFKC');
  shapesOf.set(letter, [...(shapesOf.get(letter) ?? []), at]);
}

const LAM = '\u0644';
const isAlef = (letter: string | undefined) =>
  letter !== undefined && shapesOf.has(LAM + letter) && letter.length === 1;
/** Whether the letter after this one is joined to it. */
const isJoining = (letter: string | undefined) =>
  letter === '\u0640' || (shapesOf.get(letter ?? '')?.length ?? 0) > 2;

type Style = 0 | 1 | 2;
interface Widths {
  readonly latin: readonly ReadonlyMap<string, number>[];
  readonly arabic: readonly (readonly number[])[];
}
const signs = new Map(Array.from(ARABIC_SIGNS, (sign, at) => [sign, SHAPES + at]));
const numbers = (text: string) => text.split(' ').map(Number);
const widthsOf = new Map<string, Widths>(
  Object.entries(latinWidths).map(([name, styles]) => [
    name,
    {
      latin: styles.map(
        (text) => new Map(numbers(text).map((width, at) => [Array.from(LETTERS)[at] ?? '', width])),
      ),
      arabic: ((arabicWidths as Readonly<Record<string, readonly string[]>>)[name] ?? []).map(
        numbers,
      ),
    },
  ]),
);

const WIDE = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** In the table for a letter with a sign over it: the letter alone. */
const plain = (letter: string) => letter.normalize('NFD').charAt(0);

/** How wide a text is in a font of Word, in sizes of the font. */
function widthIn(name: string, style: Style, text: string): number {
  const own = widthsOf.get(name) ?? widthsOf.get('Arial');
  const latin = own?.latin[style];
  const arabic = own?.arabic[style === 1 ? 1 : 0] ?? widthsOf.get('Arial')?.arabic[0] ?? [];
  let sum = 0;
  // Marks take no room, and stand between the letters that join.
  const letters = Array.from(text).filter((letter) => !/\p{M}|[\u200B-\u200F\u00AD]/u.test(letter));
  for (const [at, letter] of letters.entries()) {
    const [before, next] = [letters[at - 1], letters[at + 1]];
    // The two are one letter, whose width stands with the alef.
    if (letter === LAM && isAlef(next)) continue;
    const isAfterLam = before === LAM && isAlef(letter);
    if (isAfterLam) {
      const first = letters[at - 2];
      const [alone = 0, end = alone] = shapesOf.get(LAM + letter) ?? [];
      sum += arabic[isJoining(first) ? end : alone] ?? 500;
      continue;
    }
    const shapes = shapesOf.get(letter);
    const sign = signs.get(letter);
    if (shapes !== undefined) {
      const isJoined = isJoining(before);
      const goesOn = next === '\u0640' || (shapesOf.get(next ?? '')?.length ?? 0) > 1;
      const [alone = 0, end = alone, begin = alone, middle = end] = shapes;
      const shape = isJoined ? (goesOn ? middle : end) : goesOn ? begin : alone;
      sum += arabic[shape] ?? 500;
    } else if (sign !== undefined) sum += arabic[sign] ?? 500;
    else {
      // A font that lacks a letter has 0 there.
      const [width = 0, simple = 0] = [latin?.get(letter), latin?.get(plain(letter))];
      sum += width > 0 ? width : simple > 0 ? simple : WIDE.test(letter) ? 1000 : 550;
    }
  }
  return sum / 1000;
}

const styleOf = ({ isBold, isItalic }: Pick<Run, 'isBold' | 'isItalic'>): Style =>
  isBold ? 1 : isItalic ? 2 : 0;

/**
 * Fonts that Word brings with it, by what is left of a name in a PDF without its style: "ArialMT" and
 * "Arial-BoldMT" are "arial". The 14 fonts that every reader of PDF has, and free fonts that were drawn to
 * the widths of one of these, stand beside it.
 */
const KNOWN: Readonly<Record<string, string>> = {
  ...{ arial: 'Arial', helvetica: 'Arial', helveticaneue: 'Arial', nimbussans: 'Arial' },
  ...{ nimbussansl: 'Arial', liberationsans: 'Arial', arimo: 'Arial', arialunicode: 'Arial' },
  ...{ timesnewroman: 'Times New Roman', times: 'Times New Roman', tinos: 'Times New Roman' },
  ...{ nimbusromno9l: 'Times New Roman', nimbusroman: 'Times New Roman' },
  ...{ liberationserif: 'Times New Roman', timesten: 'Times New Roman' },
  ...{ couriernew: 'Courier New', courier: 'Courier New', cousine: 'Courier New' },
  ...{ liberationmono: 'Courier New', nimbusmonol: 'Courier New', nimbusmono: 'Courier New' },
  ...{ nimbusmonl: 'Courier New' },
  ...{ calibri: 'Calibri', carlito: 'Calibri', cambria: 'Cambria', caladea: 'Cambria' },
  ...{ calibrilight: 'Calibri Light', candara: 'Candara', constantia: 'Constantia' },
  ...{ corbel: 'Corbel', consolas: 'Consolas', georgia: 'Georgia', verdana: 'Verdana' },
  ...{ tahoma: 'Tahoma', trebuchet: 'Trebuchet MS', trebuchetms: 'Trebuchet MS' },
  ...{ arialnarrow: 'Arial Narrow', arialblack: 'Arial Black', impact: 'Impact' },
  ...{ garamond: 'Garamond', bookantiqua: 'Book Antiqua', centurygothic: 'Century Gothic' },
  ...{ bookmanoldstyle: 'Bookman Old Style', centuryschoolbook: 'Century Schoolbook' },
  ...{ palatinolinotype: 'Palatino Linotype', comicsansms: 'Comic Sans MS', century: 'Century' },
  ...{ segoeui: 'Segoe UI', aptos: 'Aptos', franklingothicbook: 'Franklin Gothic Book' },
  ...{ symbol: 'Symbol', wingdings: 'Wingdings' },
};
const SIGNS: ReadonlySet<string> = new Set(['Symbol', 'Wingdings']);
const OWN_SIGNS = /[\uF000-\uF0FF]/;
/** Those of them that have Arabic letters, and others for Arabic alone. */
const KNOWN_ARABIC: Readonly<Record<string, string>> = {
  ...{ arial: 'Arial', arialunicode: 'Arial', timesnewroman: 'Times New Roman', tahoma: 'Tahoma' },
  ...{ segoeui: 'Segoe UI', simplifiedarabic: 'Simplified Arabic', dubai: 'Dubai' },
  ...{ traditionalarabic: 'Traditional Arabic', sakkalmajalla: 'Sakkal Majalla' },
  ...{ arabictypesetting: 'Arabic Typesetting', couriernew: 'Courier New' },
};
/** At the end of a name: what says how the letters look, and by whom they were made. */
const ENDING =
  /(?:bold|italic|oblique|regular|roman|book|medium|semibold|demi|ps|mt|lt|std|pro|com)$/;
const OTHER_WEIGHT = /light|narrow|cond|black|heavy|thin|ultra|extra|cn|blk|hv|lt/i;

/** The name of a font in Word, if it is one that Word brings with it. */
export function knownFont(name: string, isArabic: boolean): string | undefined {
  const [family = '', style = ''] = name.replace(/^[A-Z]{6}\+/, '').split(/[-,]/, 2);
  if (OTHER_WEIGHT.test(style)) return undefined;
  const list = isArabic ? KNOWN_ARABIC : KNOWN;
  let own = family.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (;;) {
    if (Object.hasOwn(list, own)) return list[own];
    const shorter = own.replace(ENDING, '');
    if (shorter === own) return undefined;
    own = shorter;
  }
}

/** For all others: the fonts that every Word has, by kind. The first is the one that people know. */
const CANDIDATES = {
  serif: ['Times New Roman', 'Cambria', 'Georgia'],
  sans: ['Arial', 'Calibri', 'Trebuchet MS', 'Tahoma', 'Verdana'],
  mono: ['Courier New', 'Consolas'],
  arabic: ['Arial', 'Times New Roman'],
} as const;
/** Word is told whole hundredths. */
export const scaleOf = (scale: number, fit: number): number => Math.round((scale * fit) / 100);

/** Narrower or wider than this, letters look like others. */
const [NARROWEST, WIDEST] = [62, 118];
const CLEARLY = 0.06;

export class Fonts {
  readonly #facts: ReadonlyMap<number, FontFacts>;
  readonly #letters = new Map<string, Map<string, number>>();
  readonly #chosen = new Map<string, WordFont>();

  constructor(document: DocumentBlocks) {
    this.#facts = document.fonts ?? new Map();
    for (const run of [...runsOf(document)].flatMap(byScript)) {
      const key = this.#keyOf(run);
      const own = this.#letters.get(key) ?? new Map<string, number>();
      for (const word of run.text.split(/\s+/)) own.set(word, (own.get(word) ?? 0) + 1);
      this.#letters.set(key, own);
    }
  }

  /** The same letters in the same font get one answer, wherever they stand. */
  of(run: Run): WordFont {
    const key = this.#keyOf(run);
    const known = this.#chosen.get(key) ?? this.#choose(run, this.#letters.get(key) ?? new Map());
    this.#chosen.set(key, known);
    return known;
  }

  /** In points, at the size of the run. "fit" says how much closer or wider its letters are drawn, in hundredths. */
  widthOf(run: Run, text = run.text, fit = 100): number {
    const { name, scale } = this.of(run);
    const facts = run.font === undefined ? undefined : this.#facts.get(run.font);
    // A font by its own name is as wide in Word as in the file.
    if (!widthsOf.has(name) && facts !== undefined && isMeasured(text, facts))
      return (widthBy(facts, text) * run.size * scaleOf(scale, fit)) / scale;
    return (widthIn(name, styleOf(run), text) * run.size * scaleOf(scale, fit)) / 100;
  }

  /** Whether its widths are those of the font in Word, and not the ones that the file says. */
  isInWord(run: Run): boolean {
    return widthsOf.has(this.of(run).name);
  }

  #keyOf(run: Run): string {
    const script = ARABIC.test(run.text)
      ? 'letters'
      : isArabicRun(run)
        ? isDigits(run)
          ? 'digits'
          : 'signs'
        : 'latin';
    const isSign = OWN_SIGNS.test(run.text);
    return [run.font ?? '-', styleOf(run), script, isSign].join(' ');
  }

  #choose(run: Run, words: ReadonlyMap<string, number>): WordFont {
    const isArabic = isArabicRun(run) && !isDigits(run);
    const facts = run.font === undefined ? undefined : this.#facts.get(run.font);
    if (facts === undefined) return { name: isArabic ? 'Arial' : 'Calibri', scale: 100 };
    const known = knownFont(facts.name, isArabic);
    // The signs of such a font have letters of their own. An ordinary one would come out as an empty box.
    if (known !== undefined && !(SIGNS.has(known) && !OWN_SIGNS.test(run.text)))
      return { name: known, scale: 100 };
    if (known !== undefined) return { name: 'Arial', scale: 100 };
    const kind = isArabic ? 'arabic' : facts.isMono ? 'mono' : facts.isSerif ? 'serif' : 'sans';
    const measured = new Map([...words].filter(([word]) => isMeasured(word, facts)));
    const own = sumOf(measured, (word) => widthBy(facts, word));
    const fits = (name: string) => {
      const wide = sumOf(measured, (word) => widthIn(name, styleOf(run), word));
      return { name, ratio: wide > 0 && own > 0 ? own / wide : 1 };
    };
    // Another one than the first has to fit clearly better.
    const wrong = ({ ratio }: { ratio: number }) => Math.abs(Math.log(ratio));
    const [first, ...others] = CANDIDATES[kind];
    const best = others
      .map(fits)
      .reduce((so, one) => (wrong(one) < wrong(so) - CLEARLY ? one : so), fits(first));
    const scale = Math.round(Math.min(WIDEST, Math.max(NARROWEST, best.ratio * 100)));
    return { name: best.name, scale: Math.abs(scale - 100) < 2 ? 100 : scale };
  }
}

const sumOf = (words: ReadonlyMap<string, number>, widthOf: (word: string) => number): number =>
  [...words].reduce((sum, [word, times]) => sum + widthOf(word) * times, 0);

const lettersOf = (word: string) => Array.from(word).filter((letter) => !/\p{M}/u.test(letter));
const isMeasured = (word: string, { widths }: FontFacts) =>
  lettersOf(word).every((letter) => widths.has(letter));
const widthBy = ({ widths }: FontFacts, word: string) =>
  lettersOf(word).reduce((sum, letter) => sum + (widths.get(letter) ?? 0), 0);

const NUMBER = /\d(?:[\d.,/:%\u00A0-]*[\d%])?/g;
/**
 * The digits 0 to 9 of an Arabic text by themselves: next to its letters they are wider in one font and
 * narrower in another, so each gets its own width.
 */
export function byScript(run: Run): Run[] {
  if (run.direction !== 'rtl' || run.field !== undefined || !ARABIC.test(run.text)) return [run];
  const parts: Run[] = [];
  let from = 0;
  for (const { 0: found, index } of run.text.matchAll(NUMBER)) {
    if (index > from) parts.push({ ...run, text: run.text.slice(from, index) });
    parts.push({ ...run, text: found });
    from = index + found.length;
  }
  if (from < run.text.length) parts.push({ ...run, text: run.text.slice(from) });
  return parts;
}

/** Word takes the font for Latin letters for the digits 0 to 9, also in a text from the right (measured). */
export const isDigits = ({ text }: Pick<Run, 'text'>): boolean =>
  /[0-9]/.test(text) && !ARABIC.test(text);

/** Which of the two fonts of a run Word takes. Digits and signs alone go with their direction. */
export const isArabicRun = ({ text, direction }: Pick<Run, 'text' | 'direction'>): boolean =>
  ARABIC.test(text) ||
  (direction === 'rtl' && Array.from(text).every((letter) => DIGITS_AND_SIGNS.test(letter)));
