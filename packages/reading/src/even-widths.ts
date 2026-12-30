import type { Letter } from './letter.ts';
import { kindOf } from './script.ts';

/** A share of the size of the letters. */
const SAME = 0.01;
/** Fewer letters in a line say too little. */
const LEAST = 6;
/** The widest step from letter to letter, as a share of the narrowest. */
const UNEVEN = 1.5;
/** A wider step is the room of a tab, or a gap between columns. */
const WIDEST = 1.2;

/**
 * Some programs turn letters into shapes and write the text over them unseen, in a font with one width for
 * all: i is as wide as m. There the room between two letters says nothing, and only the spaces of the file
 * part words. So each letter gets the room up to the next one. The engine adds spaces of its own, which fill
 * the room between two letters to the last bit; they go. In print of one width, as from a typewriter, letters stand at even steps, and
 * nothing changes.
 */
export function withOwnWidths(letters: readonly Letter[]): readonly Letter[] {
  const lines: Letter[][] = [];
  for (const letter of letters) {
    const last = lines.at(-1)?.at(-1);
    const goesOn =
      last?.baseline === letter.baseline && last.turn === letter.turn && last.size === letter.size;
    if (goesOn) lines.at(-1)?.push(letter);
    else lines.push([letter]);
  }
  const own = lines.map((line) => withoutOneWidth(line));
  return own.some((line, at) => line !== lines[at]) ? own.flat() : letters;
}

function withoutOneWidth(line: readonly Letter[]): readonly Letter[] {
  const print = line.filter(({ text }) => text.trim() !== '');
  const [first] = print;
  if (first === undefined || print.length < LEAST) return line;
  const isOfOneWidth = ({ left, right, size }: Letter) =>
    Math.abs(right - left - (first.right - first.left)) < size * SAME;
  if (!print.every((own) => isOfOneWidth(own) && kindOf(own.text) !== 'rtl')) return line;
  if (hasEvenSteps(line)) return line;
  const isClose = (from: number, to: number) => Math.abs(from - to) < first.size * SAME;
  const written = line.filter((own, at) => {
    if (own.text.trim() !== '') return true;
    const [before, after] = [line[at - 1], line[at + 1]];
    const isOfEngine =
      before !== undefined &&
      after !== undefined &&
      isClose(before.right, own.left) &&
      isClose(own.right, after.left);
    return isOfOneWidth(own) && !isOfEngine;
  });
  const steps = stepsIn(written);
  return written.map((own, at) => {
    const step = steps[at] ?? 0;
    return isBeside(step, own) ? { ...own, right: own.left + step } : own;
  });
}

const stepsIn = (line: readonly Letter[]) =>
  line.slice(1).map(({ left }, at) => left - (line[at]?.left ?? left));
const isBeside = (step: number, { size }: Letter) => step > 0 && step < size * WIDEST;

/** From letter to letter within a word. Digits have one width in truth, and so has typed print. */
function hasEvenSteps(line: readonly Letter[]): boolean {
  const steps = stepsIn(line).filter((step, at) => {
    const [own, next] = [line[at], line[at + 1]];
    return (
      own !== undefined && own.text.trim() !== '' && next?.text.trim() !== '' && isBeside(step, own)
    );
  });
  return Math.max(...steps) < Math.min(...steps) * UNEVEN;
}
