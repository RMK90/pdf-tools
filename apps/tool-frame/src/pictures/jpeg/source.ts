import {
  jpegWritten,
  stepsFor,
  stepsOf,
  BEST,
  type Sampling,
  type Written,
} from '@pdf-tools/pdf-core/jpeg-steps';
import { pictureKind } from '../kind.ts';
import type { JpegSettings } from './write.ts';

/** What a picture says about how it was written. Nothing when it keeps the colour of every dot. */
export function howWritten(bytes: Uint8Array): Written | undefined {
  const kind = pictureKind(bytes);
  if (kind === 'jpeg') return jpegWritten(bytes);
  // This format has no other.
  if (kind === 'webp-photo') return { sampling: [2, 2] };
  if (kind === 'heic') {
    const about = after(bytes, 'hvcC')?.[16];
    const chroma = about === undefined ? 1 : about & 3;
    return { sampling: [chroma === 1 || chroma === 2 ? 2 : 1, chroma === 1 ? 2 : 1] };
  }
  if (kind === 'avif') {
    const about = after(bytes, 'av1C')?.[2] ?? 0b1100;
    return { sampling: [(about & 0b1000) === 0 ? 1 : 2, (about & 0b100) === 0 ? 1 : 2] };
  }
  return undefined;
}

/** The names of the parts stand near the beginning. */
const HEAD = 100_000;
function after(bytes: Uint8Array, name: string): Uint8Array | undefined {
  const codes = Array.from(name, (letter) => letter.charCodeAt(0));
  const end = Math.min(HEAD, bytes.length - 24);
  for (let at = 0; at < end; at++)
    if (codes.every((code, index) => bytes[at + index] === code)) return bytes.subarray(at + 4);
  return undefined;
}

/** The colour of every dot, where a picture says nothing about it. */
const FULL: Sampling = [1, 1];

/**
 * How to write a JPG that is made of this source. Without a quality as good as the source allows. A limit
 * for the size can ask for less: then half of the colours go first, as nobody would choose otherwise.
 */
export function settingsFor(
  source: Written | undefined,
  quality = BEST,
): Pick<JpegSettings, 'steps' | 'sampling'> {
  if (quality < BEST) return { steps: stepsOf(quality), sampling: [2, 2] };
  const [own, asked] = [stepsFor(source?.steps), stepsOf(quality)];
  const finer = (which: 0 | 1) =>
    own[which].map((step, at) => Math.min(step, asked[which][at] ?? step));
  return { steps: [finer(0), finer(1)], sampling: source?.sampling ?? FULL };
}
