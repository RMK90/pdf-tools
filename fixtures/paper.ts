import { PdfBuilder } from './builder.ts';

/**
 * The first page of a paper, as TeX sets one: small signs after the names, raised by more than a third of the size of
 * the letters, in a font of their own. It does not say which letters its signs are, so their line cannot be changed.
 */
export const paperText = {
  title: 'Shadows of trees on a wall',
  /** As they are read, each name with the sign of its school. */
  authors: ['Ada Gale∗+', 'Ben Eich∗', 'Mia Stone+'],
  school: 'School of Light∗',
  body: ['We measured the shadow of a tree on a wall for a year.', 'It was longest in January.'],
};

/** Widths in thousandths of the size, from the standard fonts. */
const SIGNS: Readonly<Record<string, number>> = { '∗': 500, '+': 549 };
const LATIN: Readonly<Record<string, number>> = {
  ...{ A: 667, B: 667, E: 667, G: 778, L: 556, M: 833, S: 667, ' ': 278, ',': 278 },
  ...{ a: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, l: 222, n: 556 },
  ...{ o: 556, t: 278 },
};

export function paperPdf(): Uint8Array<ArrayBuffer> {
  const pdf = new PdfBuilder();
  // A sign without a name of its own, as the fonts of TeX have them.
  const signs = pdf.add('<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>');
  const [size, small] = [11, 8];
  const line = (text: string, left: number, y: number) => {
    let x = left;
    return Array.from(text)
      .map((letter) => {
        const [isRaised, at] = [letter in SIGNS, x];
        x += ((SIGNS[letter] ?? LATIN[letter] ?? 0) / 1000) * (isRaised ? small : size);
        return isRaised
          ? `/S ${String(small)} Tf 1 0 0 1 ${at.toFixed(2)} ${String(y + 4)} Tm (${letter === '∗' ? '*' : letter}) Tj`
          : `/F ${String(size)} Tf 1 0 0 1 ${at.toFixed(2)} ${String(y)} Tm (${letter}) Tj`;
      })
      .join('\n');
  };
  const { title, authors, school, body } = paperText;
  const content = pdf.add(
    '',
    Buffer.from(
      `BT /F 18 Tf 1 0 0 1 120 760 Tm (${title}) Tj
${line(authors.join(', '), 120, 720)}
${line(school, 120, 706)}
/F 11 Tf ${body.map((one, at) => `1 0 0 1 60 ${String(660 - at * 14)} Tm (${one}) Tj`).join('\n')} ET`,
      'latin1',
    ),
  );
  const page = pdf.add(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${content} ` +
      `/Resources << /Font << /F ${pdf.font} /S ${signs} >> >> >>`,
  );
  pdf.setPages([page]);
  return pdf.build();
}
