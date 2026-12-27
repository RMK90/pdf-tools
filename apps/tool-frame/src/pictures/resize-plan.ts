export { resizeOf, resizePlan, type Resize, type ResizePlan } from '@pdf-tools/ui/resize-plan.ts';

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
      const blob = takesQuality
        ? await bestQuality((quality) => encode(scale, quality), target, least)
        : least;
      return { blob, scale, reached: true };
    }
    // The size goes with the area, roughly. A little less, so that few steps are needed.
    scale *= Math.min(Math.sqrt(target / least.size) * 0.97, 0.9);
    if (scale < LEAST_SCALE) break;
  }
  return smallest;
}

/** Below what "fitToBytes" goes to: here no pixels can go instead. */
const LEAST_EXACT = 0.3;

/**
 * Encodes a picture whose pixels are given, so that the file lies between two sizes. A form that asks
 * for "10 to 20 KB" asks for exact pixels too, so quality is all there is. Gives the nearest size that
 * can be made when a limit cannot be met. The caller says so.
 */
export async function fitBetween(
  encode: (quality: number) => Promise<Blob>,
  { from = 0, to = Infinity }: { readonly from?: number; readonly to?: number },
): Promise<Blob> {
  const best = await encode(BEST);
  if (best.size > to) {
    const least = await encode(LEAST_EXACT);
    return least.size > to ? least : bestQuality(encode, to, least, [LEAST_EXACT, BEST]);
  }
  if (best.size >= from) return best;
  const most = await encode(1);
  return most.size <= to ? most : bestQuality(encode, to, best, [BEST, 1]);
}

/** The largest result within the target, between a quality that fits and one that does not. */
async function bestQuality(
  encode: (quality: number) => Promise<Blob>,
  target: number,
  fits: Blob,
  [least, most]: readonly [number, number] = [LEAST, BEST],
): Promise<Blob> {
  let [low, high, found] = [least, most, fits];
  for (let step = 0; step < QUALITY_STEPS; step++) {
    const middle = (low + high) / 2;
    const blob = await encode(middle);
    if (blob.size <= target) [low, found] = [middle, blob];
    else high = middle;
  }
  return found;
}
