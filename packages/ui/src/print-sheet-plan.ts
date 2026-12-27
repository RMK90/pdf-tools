export interface Millimetres {
  readonly width: number;
  readonly height: number;
}

/** What people print on. The margin is what most printers leave white, less on photo paper. */
export const sheetPapers = {
  photo: { size: { width: 100, height: 150 }, margin: 2 },
  a4: { size: { width: 210, height: 297 }, margin: 5 },
} as const;
export type SheetPaper = keyof typeof sheetPapers;

/** Between two photos, so that a cut that is not straight touches neither. */
const GAP = 2;

export interface SheetLayout {
  /** Turned the way that holds more photos. */
  readonly page: Millimetres;
  /** The upper left corner of each photo. The photos keep their size and are never turned. */
  readonly places: readonly { readonly x: number; readonly y: number }[];
}

/** As many photos as fit, in the middle of the paper. All in millimetres. */
export function sheetLayout(photo: Millimetres, paper: SheetPaper): SheetLayout {
  const { size, margin } = sheetPapers[paper];
  const upright = layoutOn(size, margin, photo);
  const across = layoutOn({ width: size.height, height: size.width }, margin, photo);
  return across.places.length > upright.places.length ? across : upright;
}

function layoutOn(page: Millimetres, margin: number, photo: Millimetres): SheetLayout {
  const fit = (room: number, length: number) =>
    Math.max(0, Math.floor((room - 2 * margin + GAP) / (length + GAP) + 1e-9));
  const [columns, rows] = [fit(page.width, photo.width), fit(page.height, photo.height)];
  const start = (room: number, count: number, length: number) =>
    (room - count * length - (count - 1) * GAP) / 2;
  const [left, top] = [
    start(page.width, columns, photo.width),
    start(page.height, rows, photo.height),
  ];
  return {
    page,
    places: Array.from({ length: columns * rows }, (_, at) => ({
      x: left + (at % columns) * (photo.width + GAP),
      y: top + Math.floor(at / columns) * (photo.height + GAP),
    })),
  };
}
