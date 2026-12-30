import type { Run } from '../blocks.ts';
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
export function runsOf(lines: readonly Line[], base: Direction, leave = 0): Run[] {
  const signs: Sign[] = [];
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
    for (const [nth, { letters }] of line.cells.entries()) {
      if (nth > 0) space(line.hasTabs === true ? '\t' : ' ');
      for (const cluster of letters)
        if (isInk(cluster))
          signs.push({ text: typed(cluster.text), from: cluster, ...directionIn(cluster) });
        else space(' ', cluster);
    }
  }
  signs.splice(0, leave);
  while (signs[0] !== undefined && signs[0].text.trim() === '') signs.shift();
  while (signs.length > 0 && signs.at(-1)?.text.trim() === '') signs.pop();
  giveDirections(signs, base);
  return joined(signs);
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
  for (const { text, from, direction = 'ltr' } of signs) {
    const { isBold, isItalic, colour } = styleOf(from);
    const look = { direction, size: sizeKey(from.size), isBold, isItalic, colour };
    const last = runs.at(-1);
    // Nobody sees the look of a space. Some programs take the sign that stretches a word from another font.
    const isSame =
      last !== undefined &&
      last.direction === direction &&
      (/^[ \u0640]+$/.test(text) ||
        (last.size === look.size &&
          last.isBold === isBold &&
          last.isItalic === isItalic &&
          last.colour === colour));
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
