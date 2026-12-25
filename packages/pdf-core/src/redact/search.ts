import type { Elsewhere, ShareBox } from '../engine.ts';
import type { Word } from '../text/words.ts';

/** Words without the signs around them, as they are compared. */
const bare = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const coreOf = ({ key }: Pick<Word, 'key'>) => bare(key).toLocaleLowerCase('en');

/** A place on a page, in shares of its width and height. */
export type Spot = Readonly<Record<'x' | 'y', number>>;

const holds = ({ x, y, width, height }: ShareBox, spots: readonly Spot[]) =>
  spots.some((spot) => spot.x > x && spot.x < x + width && spot.y > y && spot.y < y + height);

/**
 * Runs of words that lost a letter, in reading order: a name is looked for as a whole. Each mark
 * gives the middles of the letters it took.
 */
export function markedRuns(
  words: readonly Word[],
  marks: readonly (readonly Spot[])[],
): string[][] {
  const runs: string[][] = [];
  for (const mark of marks) {
    let run: string[] = [];
    for (const word of [...words, undefined]) {
      const core = word === undefined || !holds(word.box, mark) ? undefined : coreOf(word);
      if (core !== undefined) {
        if (core !== '') run.push(core);
        continue;
      }
      if (run.length > 0) runs.push(run);
      run = [];
    }
  }
  return runs;
}

/** Short words are everywhere and tell nothing by themselves. Numbers do. */
const tells = (word: string) =>
  /\p{N}/u.test(word) ? word.length >= 2 : word.length >= (/\p{Script=Arabic}/u.test(word) ? 3 : 4);

/** Also as a part: with the article, a plural or another sign. */
const isSame = (word: string, wanted: string) =>
  word === wanted || (wanted.length >= 4 && word.includes(wanted));

export type Search = (page: number, words: readonly Word[]) => Elsewhere[];

/** Finds where the words that were taken out still are: whole runs first, then single words. */
export function searchFor(runs: readonly (readonly string[])[]): Search {
  const byKey = new Map(runs.map((run) => [run.join(' '), run]));
  const phrases = [...byKey.values()].filter((run) => run.length > 1 && run.join('').length >= 4);
  const singles = [...new Set(runs.flat().filter(tells))];
  return (page, words) => {
    const cores = words.map(coreOf);
    const isTaken = new Uint8Array(words.length);
    interface Found {
      readonly at: number;
      readonly end: number;
    }
    const found: Found[] = [];
    const take = (at: number, count: number) => {
      isTaken.fill(1, at, at + count);
      found.push({ at, end: at + count });
    };
    for (const phrase of phrases)
      for (let at = 0; at + phrase.length <= words.length; at++)
        if (isTaken[at] === 0 && phrase.every((word, next) => isSame(cores[at + next] ?? '', word)))
          take(at, phrase.length);
    for (const [at, core] of cores.entries())
      if (isTaken[at] === 0 && singles.some((word) => isSame(core, word))) take(at, 1);
    found.sort((one, other) => one.at - other.at);
    // A first and a last name are one place, but the same word twice is two.
    const joined: Found[] = [];
    for (const next of found) {
      const last = joined.at(-1);
      const isTwice =
        last !== undefined && cores.slice(last.at, last.end).includes(cores[next.at] ?? '');
      if (last?.end !== next.at || isTwice) joined.push(next);
      else joined[joined.length - 1] = { at: last.at, end: next.end };
    }
    return joined.map(({ at, end }) => {
      const own = words.slice(at, end);
      return { page, text: bare(own.map((word) => word.text).join(' ')), boxes: byLine(own) };
    });
  };
}

/**
 * A name is on some pages and a common word is on all of them. Places with the same words stay
 * together, in the order of the pages.
 */
export function rarestFirst(places: readonly Elsewhere[]): Elsewhere[] {
  const groups = Map.groupBy(places, ({ text }) => text.toLocaleLowerCase('en'));
  return [...groups.values()].sort((one, other) => one.length - other.length).flat();
}

/** In what a note says that is not on the page, or where a link leads. */
export function saysAny(text: string, runs: readonly (readonly string[])[]): boolean {
  const plain = text.normalize('NFKC').toLocaleLowerCase('en');
  return runs.some(
    (run) =>
      plain.includes(run.join(' ')) || run.some((word) => tells(word) && plain.includes(word)),
  );
}

/** One box for the words of each line. */
function byLine(words: readonly Word[]): ShareBox[] {
  const lines: ShareBox[][] = [];
  for (const { box, startsLine } of words) {
    if (startsLine || lines.length === 0) lines.push([box]);
    else lines.at(-1)?.push(box);
  }
  return lines.map(around);
}

function around(boxes: readonly ShareBox[]): ShareBox {
  const [x, y] = [Math.min(...boxes.map((box) => box.x)), Math.min(...boxes.map((box) => box.y))];
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
}
