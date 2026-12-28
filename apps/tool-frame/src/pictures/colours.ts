import { stepsOf } from '@pdf-tools/pdf-core/jpeg-steps';
import type { WriteJpeg } from './jpeg/write.ts';
import { p3Profile, spaceOf, type Space } from './profile.ts';
import { colourSpaceOf, rowsOf } from './rows.ts';

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Colours {
  /** To draw in. */
  readonly space: Space;
  /** What the file has to say about its numbers. Nothing for those of an ordinary screen. */
  readonly profile?: Uint8Array;
}

/** How a page and a worker each draw. */
export interface Drawing {
  /** Of a new canvas with eight pixels on each side. */
  readonly context: (space: Space) => Context | null;
  readonly open: (
    file: Blob,
  ) => Promise<{ readonly image: CanvasImageSource; readonly close: () => void }>;
}

const SIDE = 8;
const STRONG = [250, 20, 20, 255];

/**
 * The colours in which to draw and write a picture. Those of a phone are kept where there is a canvas for
 * them. Elsewhere the browser converts them, and the strongest are cut off. One that hands over the
 * numbers as they stand, as Firefox can be told to, gets them named, or all colours would look paler.
 */
export async function coloursFor(
  file: Uint8Array,
  { context, open }: Drawing,
  write: WriteJpeg | undefined,
): Promise<Colours> {
  if ((await spaceOf(file)) === 'srgb') return { space: 'srgb' };
  const profile = p3Profile();
  const wide = context('display-p3');
  if (wide !== null && colourSpaceOf(wide) === 'display-p3')
    return { space: 'display-p3', profile };
  const plain = context('srgb');
  if (write === undefined || plain === null) return { space: 'srgb' };
  const pixels = Uint8ClampedArray.from(
    { length: SIDE * SIDE * 4 },
    (_, at) => STRONG[at % 4] ?? 0,
  );
  const sample = await write(
    (from, count) => pixels.subarray(from * SIDE * 4, (from + count) * SIDE * 4),
    { width: SIDE, height: SIDE },
    { steps: stepsOf(1), sampling: [1, 1], profile },
  );
  const { image, close } = await open(sample);
  try {
    plain.drawImage(image, 0, 0);
    const green = rowsOf(plain)(0, 1)[1] ?? 0;
    // Converted, this red has no green left.
    return green > 10 ? { space: 'srgb', profile } : { space: 'srgb' };
  } finally {
    close();
  }
}
