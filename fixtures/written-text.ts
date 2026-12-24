import * as mupdf from 'mupdf';

/**
 * The lines of text in the contents of a page, letter by letter in the order in which the file has them, from
 * its own table of codes and letters. Programs that copy text guess at the order of mixed lines, each
 * in its own way (docs/spikes/S10-text.md). This does not guess, so it shows what was written.
 */
export function writtenLines(page: mupdf.Page): string[] {
  const lines: string[] = [];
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
            lines.push('');
            last = [x, y];
          }
          if (unicode > 0) lines.push((lines.pop() ?? '') + String.fromCodePoint(unicode));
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
