import { expect, test } from 'vitest';
import type { Letter } from '@pdf-tools/reading';
import { drawnOnce } from './drawn-twice.ts';

/** Letters ten points high and as wide as said, from "left" on. */
function written(text: string, left = 0, baseline = 100, width = 5): Letter[] {
  return Array.from(text).map((letter, at) => ({
    text: letter,
    left: left + at * width,
    right: left + (at + 1) * width,
    top: baseline - 8,
    bottom: baseline + 2,
    baseline,
    size: 10,
    turn: 0,
    isFirst: at === 0,
  }));
}
/** As some programs do it: each letter, and the same a little apart at once. */
const inPairs = (one: readonly Letter[], other: readonly Letter[]) =>
  one.flatMap((letter, at) => [letter, ...other.slice(at, at + 1)]);
const textOf = (letters: readonly Letter[]) => letters.map(({ text }) => text).join('');

test('a text drawn twice, a little apart, comes once, one text after the other', () => {
  const text = 'dollars per gallon';
  expect(textOf(drawnOnce([...written(text), ...written(text, 2.5, 101)]))).toBe(text);
});

test('and letter by letter', () => {
  const text = 'dollars per gallon';
  expect(textOf(drawnOnce(inPairs(written(text), written(text, 2.5, 101))))).toBe(text);
});

test('a second drawing that is a little wider moves away from the first, and still goes', () => {
  const text = 'World liquid fuels production and consumption balance';
  const wider = written(text, 2, 100, 5.1);
  expect(textOf(drawnOnce([...written(text), ...wider]))).toBe(text);
});

test('narrow letters among the others come once too', () => {
  const wide = (text: string, left: number, baseline: number) =>
    written(text, left, baseline).reduce<Letter[]>((all, letter) => {
      const from = all.at(-1)?.right ?? left;
      return [...all, { ...letter, left: from, right: from + (letter.text === 'l' ? 2.2 : 5) }];
    }, []);
  const text = 'gallon of milk';
  expect(textOf(drawnOnce(inPairs(wide(text, 0, 100), wide(text, 2, 100.8))))).toBe(text);
});

test('double letters of a word stay, also where they overlap', () => {
  const [first, second] = [written('ll', 0, 100, 2.2), written('all books', 20)];
  expect(textOf(drawnOnce([...first, ...second]))).toBe('llall books');
  const arabic = written('الكتب للناس', 0).map((letter, at) =>
    at === 7 ? { ...letter, left: letter.left - 3.5, right: letter.right - 3.5 } : letter,
  );
  expect(textOf(drawnOnce(arabic))).toBe('الكتب للناس');
});

test('two labels of a chart that cover each other in part keep their figures', () => {
  const labels = [...written('1213'), ...written('2413', 0.7, 100.7)];
  expect(textOf(drawnOnce(labels))).toBe('12132413');
});

test('numbers of two rows that begin alike keep their figures, however near the rows are', () => {
  const rows = [...written('3757.07 26'), ...written('1757.23 84', 0, 102.5)];
  expect(textOf(drawnOnce(rows))).toBe('3757.07 261757.23 84');
});

test('dots that stand over dots are no text', () => {
  const rows = [...written('8..5 4'), ...written('8..5', 0, 102.5)];
  expect(textOf(drawnOnce(rows))).toBe('8..5 48..5');
});

test('letters of another width are of another text', () => {
  const rows = [...written('183'), ...written('183', 0.1, 100.2, 5.5)];
  expect(textOf(drawnOnce(rows))).toBe('183183');
});

test('letters that share a shape with the one before stay with it', () => {
  const shape = (left: number): Letter[] => {
    const [lam, alef, second, third] = written('لارض', left);
    if (!lam || !alef || !second || !third) throw new Error('No letters');
    return [lam, { ...alef, left: lam.right, right: lam.right }, second, third];
  };
  expect(textOf(drawnOnce([...shape(0), ...shape(0.5)]))).toBe('لارض');
});

test('so does one that comes before its letter at the beginning of a line', () => {
  // As "في" is drawn from the left: the second letter first, without a width.
  const word = (left: number): Letter[] => {
    const [yeh, feh, space, alef, lam] = written('يف ال', left);
    if (!yeh || !feh || !space || !alef || !lam) throw new Error('No letters');
    return [{ ...yeh, left: feh.right, right: feh.right }, feh, space, alef, lam];
  };
  const above = written('هذا', 0, 60);
  expect(textOf(drawnOnce([...above, ...word(0), ...word(0)]))).toBe('هذايف ال');
  // The engine can go on with the line for the second drawing.
  const again = word(0).map((letter) => ({ ...letter, isFirst: false }));
  expect(textOf(drawnOnce([...above, ...word(0), ...again]))).toBe('هذايف ال');
});

test('a line begins with the first letter that is left', () => {
  const [first, second] = [written('abcd'), written('abcd', 1).map((one) => ({ ...one }))];
  const own = drawnOnce([...first, ...second, ...written('next', 60)]);
  expect(own.map(({ isFirst }) => isFirst).filter(Boolean)).toHaveLength(2);
});
