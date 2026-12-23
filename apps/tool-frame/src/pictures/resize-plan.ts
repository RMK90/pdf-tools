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

export interface Fitted {
  readonly blob: Blob;
  /** Share of the width and height that was kept. */
  readonly scale: number;
  /** At or below the target. Also true without one. */
  readonly reached: boolean;
}

/** From quality that cannot be told from the original down to where a face still looks right. */
const BEST = 0.92;
const LEAST = 0.45;
/** Tries at each step. The last two differ by less than a hundredth of the range. */
const QUALITY_STEPS = 6;
const SCALE_STEPS = 10;
/** Below this share of the width, a picture is of no use. */
const LEAST_SCALE = 0.05;

/**
 * Encodes a picture at the best quality that fits. Quality goes down first, and only when that is
 * not enough, pixels go as well. Takes the encoder as a function, so that it can be tested.
 */
export async function fitToBytes(
  encode: (scale: number, quality: number) => Promise<Blob>,
  {
    target,
    takesQuality,
  }: { readonly target?: number | undefined; readonly takesQuality: boolean },
): Promise<Fitted> {
  const best = await encode(1, BEST);
  if (target === undefined || best.size <= target) return { blob: best, scale: 1, reached: true };

  let smallest: Fitted = { blob: best, scale: 1, reached: false };
  let scale = 1;
  for (let step = 0; step < SCALE_STEPS; step++) {
    const least = takesQuality || scale !== 1 ? await encode(scale, LEAST) : best;
    if (least.size < smallest.blob.size) smallest = { blob: least, scale, reached: false };
    if (least.size <= target) {
      const blob = takesQuality ? await bestQuality(encode, scale, target, least) : least;
      return { blob, scale, reached: true };
    }
    // The size goes with the area, roughly. A little less, so that few steps are needed.
    scale *= Math.min(Math.sqrt(target / least.size) * 0.97, 0.9);
    if (scale < LEAST_SCALE) break;
  }
  return smallest;
}

/** The largest result within the target, between a quality that fits and one that does not. */
async function bestQuality(
  encode: (scale: number, quality: number) => Promise<Blob>,
  scale: number,
  target: number,
  least: Blob,
): Promise<Blob> {
  let [low, high, found] = [LEAST, BEST, least];
  for (let step = 0; step < QUALITY_STEPS; step++) {
    const middle = (low + high) / 2;
    const blob = await encode(scale, middle);
    if (blob.size <= target) [low, found] = [middle, blob];
    else high = middle;
  }
  return found;
}
