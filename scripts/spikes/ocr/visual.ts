/**
 * The recogniser of PaddleOCR names the signs of a line as the eye meets them from the left. For Arabic
 * its Python package turns them round afterwards, its browser SDK does not. This does it for the study.
 */
const ARABIC = /[\u0600-\u065F\u066A-\u06EF\u06FA-\u06FF\u0750-\u077F\uFB50-\uFEFC]/;
/** Digits and Latin letters, with what may stand between them: "15/06/2026", "Green Card". */
const FROM_LEFT = /[\p{Script=Latin}0-9٠-٩۰-۹]+(?:[ .,:/@_+٫٬-]+[\p{Script=Latin}0-9٠-٩۰-۹]+)*/gu;

export function readingOrder(line: string): string {
  if (!ARABIC.test(line)) return line;
  const turned = Array.from(line).reverse().join('');
  // Now the numbers and Latin words are the wrong way round.
  return turned.replaceAll(FROM_LEFT, (run) => Array.from(run).reverse().join(''));
}

export interface Piece {
  readonly box: readonly [left: number, top: number, right: number, bottom: number];
  readonly text: string;
}

/** Pieces whose middles stand at one height are one row. Columns are not looked for. */
export function inRows(pieces: readonly Piece[], direction: 'ltr' | 'rtl'): string {
  const middle = ({ box }: Piece) => (box[1] + box[3]) / 2;
  const rows: Piece[][] = [];
  for (const piece of [...pieces].sort((a, b) => middle(a) - middle(b))) {
    const [last] = rows.at(-1) ?? [];
    const height = piece.box[3] - piece.box[1];
    if (last !== undefined && middle(piece) - middle(last) < height / 2) rows.at(-1)?.push(piece);
    else rows.push([piece]);
  }
  const side = direction === 'ltr' ? 1 : -1;
  return rows
    .map((row) =>
      row
        .sort((a, b) => side * (a.box[0] - b.box[0]))
        .map(({ text }) => text.trim())
        .join(' '),
    )
    .join('\n');
}
