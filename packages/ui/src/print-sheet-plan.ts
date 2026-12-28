export interface Millimetres {
  readonly width: number;
  readonly height: number;
}

/**
 * What people print on. The margin is what most printers leave white, less on photo paper. A print of
 * 4 x 6 inches has none: shops print it to the edge, and six photos of 2 x 2 inches need all of it.
 */
export const sheetPapers = {
  photo: { size: { width: 100, height: 150 }, margin: 2 },
  inch: { size: { width: 101.6, height: 152.4 }, margin: 0 },
  a4: { size: { width: 210, height: 297 }, margin: 5 },
} as const;
export type SheetPaper = keyof typeof sheetPapers;

/** The one that people have where the photo is used. */
export const firstPaper = (country: string, isInInches: boolean): SheetPaper =>
  isInInches || country === 'US' || country === 'us-visa' ? 'inch' : 'photo';

/** Between two photos, so that a cut that is not straight touches neither. */
const GAP = 2;

export interface SheetLayout {
  /** Turned the way that holds more photos. */
  readonly page: Millimetres;
  /** The upper left corner of each photo. The photos keep their size and are never turned. */
  readonly places: readonly { readonly x: number; readonly y: number }[];
}

/**
 * As many photos as fit, in the middle of the paper. All in millimetres. Photos touch, with one line
 * to cut along, only where a gap would cost a row or a column.
 */
export function sheetLayout(photo: Millimetres, paper: SheetPaper): SheetLayout {
  const { size, margin } = sheetPapers[paper];
  const upright = layoutOn(size, margin, photo);
  const across = layoutOn({ width: size.height, height: size.width }, margin, photo);
  const more = across.places.length - upright.places.length || across.gaps - upright.gaps;
  const { page, places } = more > 0 ? across : upright;
  return { page, places };
}

function layoutOn(page: Millimetres, margin: number, photo: Millimetres) {
  const alongSide = (room: number, length: number) => {
    const fit = (gap: number) =>
      Math.max(0, Math.floor((room - 2 * margin + gap) / (length + gap) + 1e-9));
    const gap = fit(0) > fit(GAP) ? 0 : GAP;
    const count = fit(gap);
    return { count, gap, start: (room - count * length - (count - 1) * gap) / 2 };
  };
  const columns = alongSide(page.width, photo.width);
  const rows = alongSide(page.height, photo.height);
  return {
    page,
    gaps: columns.gap + rows.gap,
    places: Array.from({ length: columns.count * rows.count }, (_, at) => ({
      x: columns.start + (at % columns.count) * (photo.width + columns.gap),
      y: rows.start + Math.floor(at / columns.count) * (photo.height + rows.gap),
    })),
  };
}
