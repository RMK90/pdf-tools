import { formsOf, isArabicWord } from './alphabets.ts';

export interface Placed {
  readonly letter: string;
  /** Where it begins at the left, how wide and how large it is. */
  readonly x: number;
  readonly width: number;
  readonly size: number;
}

/** Shares of the size: letters that join touch each other. */
const GAP = 0.09;

/**
 * Which shape each Arabic letter of a line has, by its neighbours. Tables of fonts name the letter and not
 * its shape, so this is how the signs of a font tell which of them stands at the start of a word.
 */
export function shapesInLine<T extends Placed>(line: readonly T[]): { from: T; shape: string }[] {
  const letters = line
    .filter(({ letter }) => !/^\p{M}+$/u.test(letter))
    .sort((a, b) => b.x + b.width - (a.x + a.width));
  const shapes: { from: T; shape: string }[] = [];
  let word: T[] = [];
  const end = () => {
    const forms = formsOf(word.map(({ letter }) => letter).join(''));
    // A sign for several letters has a shape of its own, which only the pair of lam and alef needs here.
    if (forms.length === word.length)
      for (const [at, from] of word.entries()) {
        const shape = forms[at] ?? '';
        if (isArabicWord(from.letter)) shapes.push({ from, shape });
      }
    word = [];
  };
  for (const letter of letters) {
    const before = word.at(-1);
    const gap = before === undefined ? 0 : before.x - (letter.x + letter.width);
    if (letter.letter.trim() === '' || !isArabicWord(letter.letter)) {
      end();
      continue;
    }
    if (before !== undefined && Math.abs(gap) > letter.size * GAP) end();
    word.push(letter);
  }
  end();
  return shapes;
}

/** How often each number of a font was seen as which shape. */
export class Learned {
  readonly #seen = new Map<number, Map<string, number>>();

  add(code: number, shape: string): void {
    const own = this.#seen.get(code) ?? new Map<string, number>();
    own.set(shape, (own.get(shape) ?? 0) + 1);
    this.#seen.set(code, own);
  }

  /** The number to write for each shape. A number that was seen as several shapes counts for the most frequent. */
  codes(): Map<string, number> {
    const best = new Map<string, readonly [code: number, count: number]>();
    for (const [code, shapes] of this.#seen) {
      const all = [...shapes.values()].reduce((sum, count) => sum + count, 0);
      for (const [shape, count] of shapes)
        // Fonts draw some letters alike in two places, so a number can stand for more than one shape.
        if (count >= all * 0.3 && count > (best.get(shape)?.[1] ?? 0))
          best.set(shape, [code, count]);
    }
    return new Map([...best].map(([shape, [code]]) => [shape, code]));
  }
}
