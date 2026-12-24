/** The mark of the site: four rounded squares. Their colours are --mark-0 to --mark-3 of the tokens. */
export const MARK_SIZE = 27;
export const SQUARE_SIZE = 12;
export const SQUARE_CORNER = 3;
export const squares = [
  { x: 0, y: 0 },
  { x: 15, y: 0 },
  { x: 0, y: 15 },
  { x: 15, y: 15 },
] as const;

/** The mark as a file of its own, where the tokens of a page do not reach. */
export function markSvg(colours: readonly string[]): string {
  const drawn = squares.map(({ x, y }, at) => {
    const colour = colours[at];
    if (colour === undefined) throw new Error(`No colour for square ${String(at)}`);
    return `<rect x="${String(x)}" y="${String(y)}" width="${String(SQUARE_SIZE)}" height="${String(SQUARE_SIZE)}" rx="${String(SQUARE_CORNER)}" fill="${colour}"/>`;
  });
  const size = String(MARK_SIZE);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${drawn.join('')}</svg>\n`;
}
