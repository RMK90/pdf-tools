import * as mupdf from 'mupdf';

export interface ComparedPage {
  /** One line each, from the top. */
  readonly lines: readonly string[];
  /** A filled area, from the top left corner, in points. */
  readonly area?: readonly [x: number, y: number, width: number, height: number];
  readonly size?: readonly [width: number, height: number];
  /** Between lines, in points. */
  readonly leading?: number;
}

/** Pages with plain text, to compare with a changed version of them. */
export function comparedPdf(pages: readonly ComparedPage[]): Uint8Array<ArrayBuffer> {
  const pdf = new mupdf.PDFDocument();
  const font = pdf.addSimpleFont(new mupdf.Font('Helvetica'));
  for (const { lines, area, size: [width, height] = [595, 842], leading = 20 } of pages) {
    const text = lines.map(
      (line, at) =>
        `BT /F1 12 Tf 60 ${String(height - 60 - at * leading)} Td (${line.replace(/[()\\]/g, '\\$&')}) Tj ET`,
    );
    const filled =
      area === undefined
        ? []
        : [
            `0.2 0.4 0.8 rg ${[area[0], height - area[1] - area[3], area[2], area[3]].join(' ')} re f`,
          ];
    const resources = pdf.addObject({ Font: { F1: font } });
    pdf.insertPage(
      -1,
      pdf.addPage([0, 0, width, height], 0, resources, [...filled, '0 g', ...text].join('\n')),
    );
  }
  return pdf.saveToBuffer('').asUint8Array().slice();
}

/** A contract and its next version: a sum, a sentence, a drawing and a page are different. */
export function comparedContracts(): [
  before: Uint8Array<ArrayBuffer>,
  after: Uint8Array<ArrayBuffer>,
] {
  const rent = (sum: number) => `The tenant pays a rent of ${String(sum)} each month.`;
  const rules = ['The rent is due on the first day.', 'Either side may end this contract.'];
  const last = { lines: ['Signed by both sides', 'in two copies'] };
  return [
    comparedPdf([{ lines: [rent(350), ...rules] }, last]),
    comparedPdf([
      { lines: [rent(390), 'Pets are not allowed.', ...rules], area: [300, 500, 90, 40] },
      { lines: ['A list of the furniture', 'One table and two chairs'] },
      last,
    ]),
  ];
}
