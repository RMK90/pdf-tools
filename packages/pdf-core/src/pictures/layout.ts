/** The page a picture gets. */
export interface PictureLayout {
  readonly page: 'image' | 'a4' | 'letter';
  /** Of paper. "auto" turns it with the picture. A page of the picture's size has no choice. */
  readonly orientation: 'auto' | 'portrait' | 'landscape';
  readonly margin: 'none' | 'small' | 'large';
}

/** In points. */
const PAPER = { a4: [595, 842], letter: [612, 792] } as const;
const MARGIN = { none: 0, small: 20, large: 48 } as const;
/** As screens count, so that a picture has the size it has on a web page. */
const POINTS_PER_PIXEL = 72 / 96;
/** The largest page that common readers accept. */
const MAX_SIDE = 14_400;

/** The page, and where the picture goes on it: from the left and the bottom, width and height. */
export function placePicture(
  [width, height]: readonly [number, number],
  { page, orientation, margin }: PictureLayout,
): {
  readonly page: readonly [number, number];
  readonly box: readonly [number, number, number, number];
} {
  const edge = MARGIN[margin];
  if (page === 'image') {
    const room = MAX_SIDE - 2 * edge;
    const scale = Math.min(POINTS_PER_PIXEL, room / Math.max(width, height));
    const [w, h] = [width * scale, height * scale];
    return { page: [w + 2 * edge, h + 2 * edge], box: [edge, edge, w, h] };
  }
  const [short, long] = PAPER[page];
  const isWide = orientation === 'auto' ? width > height : orientation === 'landscape';
  const paper = isWide ? ([long, short] as const) : ([short, long] as const);
  const [roomX, roomY] = [paper[0] - 2 * edge, paper[1] - 2 * edge];
  const scale = Math.min(roomX / width, roomY / height);
  const [w, h] = [width * scale, height * scale];
  return { page: paper, box: [(paper[0] - w) / 2, (paper[1] - h) / 2, w, h] };
}
