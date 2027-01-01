import * as mupdf from 'mupdf';

/**
 * The lines of text in the contents of a page, letter by letter in the order in which the file has them, from
 * its own table of codes and letters. Programs that copy text guess at the order of mixed lines, each
 * in its own way (docs/spikes/S10-text.md). This does not guess, so it shows what was written.
 */
export const writtenLines = (page: mupdf.Page): string[] =>
  linesOf(page).map((line) => line.map(({ letter }) => letter).join(''));

/** The same lines as they are seen, from the left to the right. Only for pages that are not turned. */
export const shownLines = (page: mupdf.Page): string[] =>
  linesOf(page).map((line) =>
    line
      .toSorted((a, b) => a.x - b.x)
      .map(({ letter }) => letter)
      .join(''),
  );

function linesOf(page: mupdf.Page): { readonly letter: string; readonly x: number }[][] {
  const lines: { readonly letter: string; readonly x: number }[][] = [];
  let last: readonly [x: number, y: number] | undefined;
  const device = new mupdf.Device({
    fillText(text, toPage) {
      text.walk({
        showGlyph(_font, matrix, _glyph, unicode) {
          const [a, b, , , x, y] = mupdf.Matrix.concat(matrix, toPage);
          const size = Math.hypot(a, b);
          // Marks sit a little above or below the line of their letters. Turned pages have turned lines.
          const [across, along] = [x - (last?.[0] ?? x), y - (last?.[1] ?? y)];
          const isNew = Math.abs(across * b - along * a) / size > size * 0.8;
          if (last === undefined || isNew) {
            lines.push([]);
            last = [x, y];
          }
          if (unicode > 0) lines.at(-1)?.push({ letter: lettersOf(unicode), x });
        },
      });
    },
  });
  try {
    page.runPageContents(device, mupdf.Matrix.identity);
    device.close();
  } finally {
    device.destroy();
  }
  return lines;
}

/** A pair of letters that is drawn as one can stand in the file as one sign, U+FEFB for lam-alef. */
const lettersOf = (code: number) => {
  const letter = String.fromCodePoint(code);
  return /[\uFB50-\uFEFC]/.test(letter) ? letter.normalize('NFKC') : letter;
};

/** The fonts that the text which a tool put on a page is written with. */
export function writtenFonts(page: mupdf.PDFPage): string[] {
  const names = new Set<string>();
  page
    .getObject()
    .get('Resources', 'XObject')
    .forEach((drawing) => {
      // Its list of fonts may name more than it uses.
      for (const [, name = ''] of drawing
        .readStream()
        .asString()
        .matchAll(/\/(\w+) [\d.]+ Tf/g)) {
        names.add(drawing.get('Resources', 'Font', name, 'BaseFont').asName().slice(7));
      }
    });
  return [...names].sort();
}
