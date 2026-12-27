/** Defined here, so that this file needs nothing of the interface and runs anywhere. */
interface PixelSize {
  readonly width: number;
  readonly height: number;
}

export type Resize =
  | { readonly type: 'keep' }
  /** The whole picture in exactly this size, with room around it where the shapes differ. */
  | ({ readonly type: 'fit' } & PixelSize)
  /** Exactly this size, filled. What is too much is cut off, on both sides alike. */
  | ({ readonly type: 'crop' } & PixelSize);

/** The longest side that can be asked for. */
const MOST_PIXELS = 10_000;

/** What is asked for: 0 stands for the picture's own, or for what follows from the other one. */
export function resizeOf(
  options: Readonly<Record<string, string | number | boolean>>,
  own: PixelSize,
): Resize {
  const [width, height] = [Number(options['width']), Number(options['height'])];
  if (!(width > 0) && !(height > 0)) return { type: 'keep' };
  const size = width > 0 && height > 0 ? { width, height } : inProportion({ width, height }, own);
  if (size.width === own.width && size.height === own.height) return { type: 'keep' };
  // In proportion, a side is rounded to whole pixels. Filled, that leaves no line at the edge.
  const isFilled = options['fit'] === 'crop' || !(width > 0 && height > 0);
  return { type: isFilled ? 'crop' : 'fit', ...size };
}

/** The other side of a size of which only one is known. */
export function inProportion(size: PixelSize, own: PixelSize): PixelSize {
  const wanted = size.width > 0 ? size.width / own.width : size.height / own.height;
  const share = Math.min(wanted, MOST_PIXELS / Math.max(own.width, own.height));
  const side = (pixels: number) => Math.max(1, Math.round(pixels * share));
  return { width: side(own.width), height: side(own.height) };
}

type Box = readonly [x: number, y: number, width: number, height: number];

export interface ResizePlan {
  readonly canvas: PixelSize;
  /** The part of the picture that is used, and where it goes. */
  readonly from: Box;
  readonly to: Box;
}

export function resizePlan({ width, height }: PixelSize, resize: Resize): ResizePlan {
  const all: Box = [0, 0, width, height];
  if (resize.type === 'keep') return { canvas: { width, height }, from: all, to: all };
  const canvas = { width: resize.width, height: resize.height };
  if (resize.type === 'fit') {
    const scale = Math.min(canvas.width / width, canvas.height / height);
    const [w, h] = [width * scale, height * scale];
    return { canvas, from: all, to: [(canvas.width - w) / 2, (canvas.height - h) / 2, w, h] };
  }
  const scale = Math.max(canvas.width / width, canvas.height / height);
  const [w, h] = [canvas.width / scale, canvas.height / scale];
  return {
    canvas,
    from: [(width - w) / 2, (height - h) / 2, w, h],
    to: [0, 0, canvas.width, canvas.height],
  };
}
