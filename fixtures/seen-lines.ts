import type { ShapedText } from '../packages/pdf-core/src/text/shape.ts';

/** What each line says from the left to the right, letter by letter, for tests. */
export function seenLines({ glyphs, lines }: ShapedText): string[] {
  return lines.map((_, at) =>
    glyphs
      .filter(({ line, text }) => line === at && !/^\p{M}/u.test(text))
      .toSorted((a, b) => a.x - b.x)
      .map(({ text }) => text.normalize('NFKC'))
      .join('')
      .trim(),
  );
}
