export interface States {
  /** Where a state is restored that was never saved, in bytes from the start. */
  readonly surplus: readonly number[];
  /** How many saved states are not restored at the end. */
  readonly open: number;
}

const WHITE = new Set([0, 9, 10, 12, 13, 32]);
const DELIMITERS = new Set(Array.from('()<>[]{}/%', (sign) => sign.charCodeAt(0)));
const [OPEN, CLOSE, ESCAPE, COMMENT, SLASH, LESS, GREATER, NEWLINE, RETURN] = [
  40, 41, 92, 37, 47, 60, 62, 10, 13,
];

/**
 * Finds how the drawing state is left by the content of a page. Content that saves the state and
 * does not restore it would otherwise move, turn or hide everything that is added after it.
 */
export function drawingStates(content: Uint8Array): States {
  const surplus: number[] = [];
  let open = 0;
  let at = 0;
  const isRegular = (value: number | undefined) =>
    value !== undefined && !WHITE.has(value) && !DELIMITERS.has(value);

  while (at < content.length) {
    const value = content[at];
    if (value === OPEN) at = afterString(content, at);
    else if (value === COMMENT) {
      while (at < content.length && content[at] !== NEWLINE && content[at] !== RETURN) at++;
    } else if (value === LESS && content[at + 1] !== LESS) {
      while (at < content.length && content[at] !== GREATER) at++;
      at++;
    } else if (value === SLASH || isRegular(value)) {
      const start = at++;
      while (isRegular(content[at])) at++;
      const word = value === SLASH || at - start > 2 ? '' : wordAt(content, start, at);
      if (word === 'q') open++;
      else if (word === 'Q' && open > 0) open--;
      else if (word === 'Q') surplus.push(start);
      else if (word === 'ID') at = afterPicture(content, at);
    } else at++;
  }
  return { surplus, open };
}

const wordAt = (content: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...content.subarray(start, end));

function afterString(content: Uint8Array, start: number): number {
  let depth = 0;
  for (let at = start; at < content.length; at++) {
    const value = content[at];
    if (value === ESCAPE) at++;
    else if (value === OPEN) depth++;
    else if (value === CLOSE && --depth === 0) return at + 1;
  }
  return content.length;
}

/** The data of a picture inside the content may hold any bytes, up to "EI" as a word. */
function afterPicture(content: Uint8Array, start: number): number {
  for (let at = start + 1; at < content.length; at++) {
    const isEnd =
      content[at] === 69 &&
      content[at + 1] === 73 &&
      WHITE.has(content[at - 1] ?? -1) &&
      (at + 2 >= content.length || WHITE.has(content[at + 2] ?? -1));
    if (isEnd) return at + 2;
  }
  return content.length;
}
