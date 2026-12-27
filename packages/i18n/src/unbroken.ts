export interface HeadingPiece {
  readonly text: string;
  /** Shown on one line. */
  readonly isWhole: boolean;
}

/**
 * A browser may break a line after any hyphen, so a German heading could end in "PDF-". Every heading
 * whose words come from the texts is drawn from these pieces, and those that are whole do not break.
 */
export const headingPieces = (text: string): HeadingPiece[] =>
  text
    .split(/(PDF-\p{L}+)/u)
    .map((piece, at) => ({ text: piece, isWhole: at % 2 === 1 }))
    .filter((piece) => piece.text !== '');
