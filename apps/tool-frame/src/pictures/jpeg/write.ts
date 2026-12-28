import { EngineError } from '@pdf-tools/pdf-core';
import { ZIGZAG, type Sampling, type Steps } from '@pdf-tools/pdf-core/jpeg-steps';

/**
 * Writes a JPG with our own encoder, "encoder.c". A browser chooses the subsampling by itself and says
 * nothing about it, so coloured letters lost their colour (docs/tools/images.md, "Writing a JPG").
 */
export interface JpegSettings {
  readonly steps: Steps;
  readonly sampling: Sampling;
  /** Dots on an inch, for programs that print. */
  readonly dpi?: number;
  /** Of the colours, when they are not the usual ones of a screen. */
  readonly profile?: Uint8Array;
}

/** RGBA of these rows, all of them seen. Called from the top down, after a few of them for a look. */
export type Rows = (from: number, count: number) => Uint8ClampedArray | Uint8Array;

export type WriteJpeg = (
  rows: Rows,
  size: { readonly width: number; readonly height: number },
  settings: JpegSettings,
  /** Waited for between strips, where the page has to stay awake. */
  rest?: () => Promise<void> | undefined,
) => Promise<Blob>;

interface Encoder {
  readonly memory: WebAssembly.Memory;
  readonly steps: () => number;
  readonly lists: () => number;
  readonly rows: () => number;
  readonly out: () => number;
  readonly begin: (width: number, across: number, down: number) => number;
  readonly add: (count: number) => number;
  readonly counted: () => void;
  readonly end: () => number;
}

/** Rows that are asked for at once. A whole number of blocks for every sampling. */
const STRIP = 128;
/** Thin looks all over the picture tell which symbols are frequent: so many rows, one of so many times. */
const LOOK = 16;
const ONE_OF = 6;
/** The format has 16 bits for each side. */
const LONGEST = 65_535;

export async function startJpeg(wasm: BufferSource): Promise<WriteJpeg> {
  const module = await WebAssembly.compile(wasm);
  return async (rows, { width, height }, { steps, sampling, dpi, profile }, rest) => {
    if (width > LONGEST || height > LONGEST) throw new EngineError('too-large');
    // A new one each time: memory of WebAssembly never shrinks.
    const { exports } = await WebAssembly.instantiate(module);
    const encoder = exports as unknown as Encoder;
    const bytes = (at: number, length: number) => new Uint8Array(encoder.memory.buffer, at, length);
    bytes(encoder.steps(), 128).set(steps.flat());
    const [across, down] = sampling;
    if (encoder.begin(width, across, down) === 0) throw new EngineError('too-large');

    const parts: Uint8Array<ArrayBuffer>[] = [];
    const add = (from: number, strip: number) => {
      const pixels = rows(from, strip);
      const high = 8 * down;
      for (let y = 0; y < strip; y += high) {
        const count = Math.min(high, strip - y);
        bytes(encoder.rows(), count * width * 4).set(
          pixels.subarray(y * width * 4, (y + count) * width * 4),
        );
        const written = encoder.add(count);
        if (written > 0) parts.push(bytes(encoder.out(), written).slice());
      }
    };
    const every = height > LOOK * ONE_OF * 4 ? ONE_OF : 1;
    for (let from = LOOK * Math.floor(every / 2); from < height; from += LOOK * every) {
      add(from, Math.min(LOOK, height - from));
      await rest?.();
    }
    encoder.counted();
    parts.push(
      headOf(
        { width, height },
        { steps, sampling, ...(dpi && { dpi }), ...(profile && { profile }) },
        listsOf(encoder),
      ),
    );
    for (let from = 0; from < height; from += STRIP) {
      add(from, Math.min(STRIP, height - from));
      await rest?.();
    }
    const last = encoder.end();
    if (last > 0) parts.push(bytes(encoder.out(), last).slice());
    parts.push(Uint8Array.of(0xff, 0xd9));
    return new Blob(parts, { type: 'image/jpeg' });
  };
}

/** The four tables of codes, each with its own length. */
function listsOf({ memory, lists }: Encoder): Uint8Array[] {
  return [0, 1, 2, 3].map((table) => {
    const all = new Uint8Array(memory.buffer, lists() + table * 272, 272);
    const count = all.subarray(0, 16).reduce((sum, one) => sum + one, 0);
    return all.slice(0, 16 + count);
  });
}

const word = (value: number) => [value >> 8, value & 255];
const block = (marker: number, body: readonly number[]) => [
  0xff,
  marker,
  ...word(body.length + 2),
  ...body,
];
const letters = (text: string) => Array.from(text, (letter) => letter.charCodeAt(0));

function headOf(
  { width, height }: { readonly width: number; readonly height: number },
  { steps, sampling: [across, down], dpi, profile }: JpegSettings,
  lists: readonly Uint8Array[],
): Uint8Array<ArrayBuffer> {
  const density = dpi === undefined ? [0, ...word(1), ...word(1)] : [1, ...word(dpi), ...word(dpi)];
  return Uint8Array.from([
    ...[0xff, 0xd8],
    ...block(0xe0, [...letters('JFIF\0'), 1, 1, ...density, 0, 0]),
    ...(profile === undefined ? [] : block(0xe2, [...letters('ICC_PROFILE\0'), 1, 1, ...profile])),
    ...block(
      0xdb,
      steps.flatMap((table, at) => [at, ...ZIGZAG.map((place) => table[place] ?? 1)]),
    ),
    ...block(0xc0, [
      ...[8, ...word(height), ...word(width), 3],
      ...[1, across * 16 + down, 0, 2, 0x11, 1, 3, 0x11, 1],
    ]),
    ...block(
      0xc4,
      // Lightness first, each with its steady part before the waves.
      lists.flatMap((list, at) => [(at % 2) * 16 + (at >> 1), ...list]),
    ),
    ...block(0xda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0]),
  ]);
}
