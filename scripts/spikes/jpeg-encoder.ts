import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as mupdf from 'mupdf';
import { photoPixmap } from '../../fixtures/compress.ts';
import { fixture } from '../../fixtures/index.ts';
import { similarity } from '../../packages/golden/src/ssim.ts';
import { bytesSource } from '../../packages/pdf-core/src/engine.ts';
import { createMupdfEngine } from '../../packages/pdf-core/src/mupdf-engine.ts';

/**
 * The measurements of docs/spikes/S11-jpeg-encoder.md: every colour picture that compression
 * encodes on the fixtures, encoded by MuPDF and by MozJPEG at equal similarity. MozJPEG is not a
 * dependency: unpack @jsquash/jpeg somewhere and give that folder.
 *
 * Usage: node scripts/spikes/jpeg-encoder.ts <folder of the package>
 */
interface Pixels {
  readonly width: number;
  readonly height: number;
  /** RGBA. */
  readonly data: Uint8ClampedArray<ArrayBuffer>;
}
interface MozOptions {
  readonly quality: number;
  readonly auto_subsample: boolean;
  readonly chroma_subsample: number;
}
interface Moz {
  init(module: WebAssembly.Module): Promise<void>;
  default(pixels: Pixels, options: MozOptions): Promise<ArrayBuffer>;
}
// Keeps the memory of the encoder in sight. It only ever grows.
let heap: WebAssembly.Memory | undefined;
const Instance = WebAssembly.Instance;
WebAssembly.Instance = class extends Instance {
  constructor(...given: ConstructorParameters<typeof Instance>) {
    super(...given);
    heap ??= Object.values(this.exports).find((item) => item instanceof WebAssembly.Memory);
  }
};
const folder = path.resolve(process.argv[2] ?? '.');
const moz = (await import(pathToFileURL(path.join(folder, 'encode.js')).href)) as Moz;
await moz.init(
  await WebAssembly.compile(readFileSync(path.join(folder, 'codec/enc/mozjpeg_enc.wasm'))),
);

function pixelsOf(pixmap: mupdf.Pixmap): Pixels {
  const [width, height, stride] = [pixmap.getWidth(), pixmap.getHeight(), pixmap.getStride()];
  const samples = pixmap.getPixels();
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let channel = 0; channel < 3; channel++)
        data[(y * width + x) * 4 + channel] = samples[y * stride + x * 3 + channel] ?? 0;
  return { width, height, data };
}

interface Picture {
  readonly name: string;
  readonly quality: number;
  readonly pixels: Pixels;
  readonly ours: Uint8Array<ArrayBuffer>;
  readonly time: number;
}

// Made first: the fixtures use the same encoder themselves.
const inputs = (['photos', 'scan-colour', 'mixed', 'masks'] as const).map((name) => ({
  name,
  bytes: fixture(name).make(),
}));

// What the compress tool hands to its encoder, taken as it runs.
const pictures: Picture[] = [];
let skipped = 0;
let current = '';
// eslint-disable-next-line @typescript-eslint/unbound-method -- called with its own "this" below
const original = mupdf.Pixmap.prototype.asJPEG;
mupdf.Pixmap.prototype.asJPEG = function (quality: number, ...rest) {
  const started = performance.now();
  const jpeg = original.call(this, quality, ...rest);
  const time = performance.now() - started;
  if (this.getNumberOfComponents() === 3) {
    const [pixels, ours] = [pixelsOf(this), new Uint8Array(jpeg)];
    pictures.push({ name: current, quality, pixels, ours, time });
  } else skipped++;
  return jpeg;
};
const engine = createMupdfEngine();
for (const { name, bytes } of inputs) {
  for (const preset of ['light', 'balanced', 'strong'] as const) {
    current = `${name}, ${preset}`;
    engine.compress(engine.open(bytesSource(bytes)), { preset });
    engine.closeAll();
  }
}
// Pictures that already have about the resolution of a step are not scaled down, so they keep their
// grain. The fixtures above are all scaled down, which smooths it away.
for (const [name, quality] of [
  ['grain, light', 85],
  ['grain, balanced', 75],
  ['grain, strong', 60],
] as const) {
  for (const seed of [1, 2]) {
    current = name;
    photoPixmap(900, 600, seed).asJPEG(quality);
  }
}
mupdf.Pixmap.prototype.asJPEG = original;

const decode = (jpeg: Uint8Array): Pixels => pixelsOf(new mupdf.Image(jpeg).toPixmap());
/** One colour channel as a grey picture, so that the similarity sees colour too. */
const channel = ({ width, height, data }: Pixels, at: number) => {
  const pixels = new Uint8Array(data.length);
  for (let index = 0; index < data.length; index += 4) {
    pixels.fill(data[index + at] ?? 0, index, index + 3);
    pixels[index + 3] = 255;
  }
  return { width, height, pixels };
};
/** The middle of a picture. Comparing all of a large one for each setting would take minutes. */
function middle({ width, height, data }: Pixels): Pixels {
  const [w, h] = [Math.min(width, 480), Math.min(height, 480)];
  const [left, top] = [(width - w) >> 1, (height - h) >> 1];
  const cut = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((top + y) * width + left) * 4;
    cut.set(data.subarray(from, from + w * 4), y * w * 4);
  }
  return { width: w, height: h, data: cut };
}
const lightness = (whole: Pixels, other: Pixels) => {
  const [a, b] = [middle(whole), middle(other)];
  return similarity(
    { ...a, pixels: new Uint8Array(a.data) },
    { ...b, pixels: new Uint8Array(b.data) },
  );
};
const colour = (whole: Pixels, other: Pixels) => {
  const [a, b] = [middle(whole), middle(other)];
  return Math.min(...[0, 1, 2].map((at) => similarity(channel(a, at), channel(b, at))));
};

/** The mean squared error of all colours over the whole picture. */
function error(a: Pixels, b: Pixels): number {
  let sum = 0;
  for (let index = 0; index < a.data.length; index++)
    sum += ((a.data[index] ?? 0) - (b.data[index] ?? 0)) ** 2;
  return sum / a.data.length;
}

/** The smallest file of MozJPEG that is at least as similar, over its quality setting. */
async function smallest(
  pixels: Pixels,
  chroma: number,
  isGood: (back: Pixels) => boolean,
): Promise<{ bytes: number; quality: number; time: number } | undefined> {
  let [low, high] = [1, 100];
  let best: { bytes: number; quality: number; time: number } | undefined;
  while (low <= high) {
    const quality = Math.floor((low + high) / 2);
    const started = performance.now();
    const jpeg = await moz.default(pixels, {
      quality,
      auto_subsample: false,
      chroma_subsample: chroma,
    });
    const time = performance.now() - started;
    if (isGood(decode(new Uint8Array(jpeg)))) {
      best = { bytes: jpeg.byteLength, quality, time };
      high = quality - 1;
    } else low = quality + 1;
  }
  return best;
}

const kb = (bytes: number) => (bytes / 1000).toFixed(1);
const less = (theirs: number, ours: number) => `${((1 - theirs / ours) * 100).toFixed(0)}%`;
const byKind = new Map<string, { ours: number; light: number; strict: number }>();
const totals = { ours: 0, light: 0, strict: 0, oursTime: 0, theirsTime: 0, pixels: 0 };
console.log(
  '| Pictures of | Size | MuPDF quality | MuPDF (KB) | MozJPEG, same lightness (KB) | Smaller | MozJPEG, same colours and pixel error too (KB) | Smaller | Its quality | MuPDF (ms) | MozJPEG (ms) |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const seen = new Set<string>();
for (const { name, quality, pixels, ours, time } of pictures) {
  // Several pages may hold the same picture.
  const key = `${name} ${String(ours.length)}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const back = decode(ours);
  const [light, all] = [lightness(pixels, back), colour(pixels, back)];
  const wrong = error(pixels, back);
  const byLight = await smallest(pixels, 2, (theirs) => lightness(pixels, theirs) >= light);
  const strictly = (theirs: Pixels) =>
    lightness(pixels, theirs) >= light &&
    colour(pixels, theirs) >= all &&
    error(pixels, theirs) <= wrong;
  const found = [await smallest(pixels, 1, strictly), await smallest(pixels, 2, strictly)];
  const strict = found
    .filter((result) => result !== undefined)
    .sort((a, b) => a.bytes - b.bytes)[0];
  // No setting reaches it: the present encoder stays, so nothing is saved.
  const [a, b] = [byLight?.bytes ?? ours.length, strict?.bytes ?? ours.length];
  const kind = name.replace(/,.*/, '');
  const sum = byKind.get(kind) ?? { ours: 0, light: 0, strict: 0 };
  byKind.set(kind, { ours: sum.ours + ours.length, light: sum.light + a, strict: sum.strict + b });
  totals.ours += ours.length;
  totals.light += a;
  totals.strict += b;
  totals.oursTime += time;
  totals.theirsTime += strict?.time ?? 0;
  totals.pixels += pixels.width * pixels.height;
  console.log(
    `| ${name} | ${String(pixels.width)} × ${String(pixels.height)} | ${String(quality)} | ${kb(ours.length)} | ${kb(a)} | ${less(a, ours.length)} | ${kb(b)}${strict === undefined ? ' (not reached)' : ''} | ${less(b, ours.length)} | ${String(strict?.quality ?? '')} | ${time.toFixed(0)} | ${(strict?.time ?? 0).toFixed(0)} |`,
  );
}
console.log(
  `| **All** | ${(totals.pixels / 1e6).toFixed(1)} MP | | ${kb(totals.ours)} | ${kb(totals.light)} | ${less(totals.light, totals.ours)} | ${kb(totals.strict)} | ${less(totals.strict, totals.ours)} | | ${totals.oursTime.toFixed(0)} | ${totals.theirsTime.toFixed(0)} |`,
);
console.log(
  '\n| Pictures of | Smaller, same lightness | Smaller, same colours and pixel error too |',
);
console.log('| --- | --- | --- |');
for (const [kind, { ours, light, strict }] of byKind)
  console.log(`| ${kind} | ${less(light, ours)} | ${less(strict, ours)} |`);
console.log(`\n${String(skipped)} pictures in grey or CMYK were left out.`);
console.log(`Memory of MozJPEG: ${((heap?.buffer.byteLength ?? 0) / 1e6).toFixed(0)} MB`);
