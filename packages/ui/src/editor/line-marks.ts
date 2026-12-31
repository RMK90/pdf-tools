import type { LineTry } from '@pdf-tools/pdf-core';

export interface MarkedPart {
  readonly text: string;
  readonly isMarked: boolean;
}

/** What is typed, with the letters marked that the font lacks, or those that have no room. */
export function markedParts(text: string, answer: LineTry | undefined): MarkedPart[] {
  const parts: MarkedPart[] = [];
  /** As the engine counts: one space between words, and none before the first. */
  let count = 0;
  let isAfterSpace = true;
  for (const letter of Array.from(text)) {
    const isSpace = letter.trim() === '';
    if (!(isSpace && isAfterSpace)) count++;
    isAfterSpace = isSpace;
    const isMarked =
      answer?.outcome === 'missing'
        ? answer.letters.includes(letter)
        : answer?.outcome === 'too-long' && !isSpace && count > answer.fitting;
    const last = parts.at(-1);
    if (last?.isMarked === isMarked)
      parts[parts.length - 1] = { text: last.text + letter, isMarked };
    else parts.push({ text: letter, isMarked });
  }
  return parts;
}
