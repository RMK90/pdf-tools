import { typedText } from './page.ts';
import type { RawLine, RawWord } from './tesseract.ts';

/** In lines from one to the next: nothing of a page stands as close to a line as this, except what is over it. */
const TOO_CLOSE = 0.62;
/** Of its height, how much lies in the line it stands at. Lines that are merely close share less. */
const WITHIN = 0.5;
/** Of the letters of the line it stands at. */
const FEW = 0.4;
/** From 0 to 100. What was read as surely as this is no stray sign. */
const SURE = 65;
/** The number of a note, which stands higher than its line. */
const NOTE = /^\(\p{Nd}{1,2}\)$/u;
const SURE_NOTE = 85;
const ARABIC = /\p{Script=Arabic}/u;
/** Lines that are needed to say how far apart they are. */
const LEAST_LINES = 3;

/**
 * On a page with its vowel marks the engine takes the marks between two lines for a line of their own: "و ع
 * ع و ءِ". It is told by its place, half a line from the next one, which no line of a page has, and by how
 * little it holds. A short line with room of its own stays, however unsure the engine is of it. The number
 * of a note that stands among the marks goes to its line.
 */
export function withoutStrays(lines: readonly RawLine[]): readonly RawLine[] {
  const most = Math.max(...lines.map(lettersIn));
  const whole = lines.filter((line) => lettersIn(line) > FEW * most);
  if (whole.length < LEAST_LINES) return lines;
  const steps = whole
    .flatMap((line) => {
      const below = whole
        .filter((other) => other !== line && isOver(line, other))
        .map((other) => distance(line, other))
        .filter((step) => step > 0);
      return below.length === 0 ? [] : [Math.min(...below)];
    })
    .toSorted((a, b) => a - b);
  const step = steps[Math.floor(steps.length / 2)];
  if (step === undefined) return lines;

  const notes = new Map<RawLine, RawWord[]>();
  const strays = new Set<RawLine>();
  for (const line of whole.length === lines.length ? [] : lines) {
    const own = line.words.filter(isSureNote);
    const rest = line.words.filter((word) => !own.includes(word));
    // The number of a note is kept in any case, so it says nothing for the marks beside it.
    if (sureOf(rest.length === 0 ? line.words : rest) >= SURE) continue;
    const [nearest] = whole
      .filter((other) => other !== line && isOver(line, other))
      .toSorted((a, b) => Math.abs(distance(line, a)) - Math.abs(distance(line, b)));
    if (
      nearest === undefined ||
      !nearest.words.some(({ text }) => ARABIC.test(text)) ||
      Math.abs(distance(line, nearest)) > TOO_CLOSE * step ||
      within(line, nearest) < WITHIN ||
      lettersIn(line) > FEW * lettersIn(nearest)
    )
      continue;
    strays.add(line);
    notes.set(nearest, [...(notes.get(nearest) ?? []), ...own]);
  }
  if (strays.size === 0) return lines;
  return lines
    .filter((line) => !strays.has(line))
    .map((line) => (notes.get(line) ?? []).reduce(withNote, line));
}

/** Between the words of a line that runs from the right, or from the left. */
function withNote(line: RawLine, note: RawWord): RawLine {
  const middle = ({ bbox }: RawWord) => bbox.x0 + bbox.x1;
  const at = line.words.findIndex((word) =>
    line.isLtr ? middle(word) > middle(note) : middle(word) < middle(note),
  );
  return { ...line, words: line.words.toSpliced(at < 0 ? line.words.length : at, 0, note) };
}

/** Whether most words of a line stand over or under words of the other, not beside them. */
function isOver({ words }: RawLine, other: RawLine): boolean {
  const over = words.filter(({ bbox }) =>
    other.words.some((word) => word.bbox.x0 < bbox.x1 && word.bbox.x1 > bbox.x0),
  );
  return over.length > words.length / 2;
}

/** How much lower the other line stands, where the first one is. */
function distance(line: RawLine, other: RawLine): number {
  const boxes = line.words.map(({ bbox }) => bbox);
  const x = (Math.min(...boxes.map(({ x0 }) => x0)) + Math.max(...boxes.map(({ x1 }) => x1))) / 2;
  return footAt(other, x) - footAt(line, x);
}
/** From 0 to 1, of the height of the first line. */
function within(line: RawLine, other: RawLine): number {
  const [[top, bottom], [above, below]] = [line, other].map(({ words }) => [
    Math.min(...words.map(({ bbox }) => bbox.y0)),
    Math.max(...words.map(({ bbox }) => bbox.y1)),
  ]) as [[number, number], [number, number]];
  return (Math.min(bottom, below) - Math.max(top, above)) / Math.max(1, bottom - top);
}
const footAt = ({ baseline: { x0, y0, x1, y1 } }: RawLine, x: number) =>
  y0 + ((y1 - y0) / Math.max(1, x1 - x0)) * (x - x0);

const lettersOf = ({ text }: RawWord) => typedText(text).match(/[\p{L}\p{Nd}]/gu)?.length ?? 0;
const isSureNote = ({ text, confidence }: RawWord) =>
  NOTE.test(typedText(text)) && confidence >= SURE_NOTE;
const lettersIn = ({ words }: Pick<RawLine, 'words'>) =>
  words.reduce((sum, word) => sum + lettersOf(word), 0);

/** 0 for signs alone. */
function sureOf(words: readonly RawWord[]): number {
  const letters = lettersIn({ words });
  const sum = words.reduce((all, word) => all + lettersOf(word) * word.confidence, 0);
  return letters === 0 ? 0 : sum / letters;
}
