import * as mupdf from 'mupdf';
import { surveyImages, type ImageUse } from './images.ts';
import {
  LADDER,
  PRESETS,
  RASTER_LADDER,
  type CompressSettings,
  type ImageStep,
  type SizeSettings,
} from './presets.ts';
import { DecodedImages, rewriteImages } from './rewrite.ts';
import { writeProperties } from '../properties.ts';
import { lockOptions, protectionOptions } from '../protection.ts';

export { DOWNSAMPLE_THRESHOLD, LADDER, PRESETS, RASTER_LADDER, SCAN_FLOOR } from './presets.ts';
export type { CompressPreset, CompressSettings, ImageStep, SizeSettings } from './presets.ts';

/** What a compression gives back. Never larger than the input, unless that could not stay as it was. */
export interface Compressed {
  readonly bytes: Uint8Array;
  /** Nothing could be made smaller, so this is the input as it was. */
  readonly unchanged: boolean;
}

export interface SizedResult extends Compressed {
  /** The result is at or below the target. */
  readonly reached: boolean;
  /** The pages were turned into pictures. Only when asked for. */
  readonly rasterised: boolean;
  /** The fewest pixels per inch that a scan of a whole page was brought down to, if any was. */
  readonly scanDpi?: number | undefined;
  /** How many times a document was made and saved to find the result. */
  readonly passes: number;
}

/** The input, opened again each time, as each pass changes the document it works on. */
export interface Input {
  /** Only when the file needed one to open. */
  readonly password?: string | undefined;
  readonly open: () => mupdf.PDFDocument;
  readonly bytes: () => Uint8Array;
  readonly size: number;
}

type Progress = (share: number) => void;

/** Smaller saves: unused objects removed, objects renumbered and packed, streams compressed. */
const SAVE_OPTIONS = 'garbage=deduplicate,compress,compress-fonts,objstms';
const NOTHING = { print: false, copy: false, edit: false };
/** With the protection of the password rule (D-043), or with a new password. */
const saveOptions = (input: Input, { password }: Wish) =>
  `${SAVE_OPTIONS},${password === undefined ? protectionOptions(input.password) : lockOptions(password, NOTHING)}`;

/** What is wanted besides a smaller file, and that the input as it was does not give. */
type Wish = Pick<SizeSettings, 'stripMetadata' | 'password'>;
const mustBeNew = ({ stripMetadata = false, password }: Wish) =>
  stripMetadata || password !== undefined;

/** Up to this much decoded picture data is kept between passes of compress-to-size. */
const DECODED_LIMIT = 192_000_000;

export function compressPdf(input: Input, settings: CompressSettings, onProgress?: Progress) {
  const decoded = new DecodedImages(0);
  const { bytes } = makeVersion(
    input,
    undefined,
    PRESETS[settings.preset],
    settings,
    decoded,
    onProgress,
  );
  return notLarger(input, bytes, settings);
}

export function compressToSize(
  input: Input,
  settings: SizeSettings,
  onProgress?: Progress,
): SizedResult {
  const { target } = settings;
  if (input.size <= target) {
    const done = { reached: true, rasterised: false, passes: 0 };
    if (!mustBeNew(settings)) return { bytes: input.bytes(), unchanged: true, ...done };
    const { bytes } = makeVersion(input, undefined, null, settings, new DecodedImages(0));
    if (bytes.length <= target) return { bytes, unchanged: false, ...done };
  }
  const decoded = new DecodedImages(DECODED_LIMIT);
  let uses: ImageUse[] | undefined;
  let passes = 0;
  const most = 5 + (settings.rasterise === true ? 5 : 0);
  const sizes = new Map<string, Uint8Array>();
  const scans = new Map<Uint8Array, number | undefined>();
  const version = (step: ImageStep | null, rasterised: boolean): Uint8Array => {
    const key = `${String(rasterised)}:${String(step?.dpi)}:${String(step?.quality)}`;
    const known = sizes.get(key);
    if (known !== undefined) return known;
    passes += 1;
    onProgress?.(Math.min(passes / most, 0.95));
    let bytes: Uint8Array;
    if (rasterised && step !== null) {
      bytes = rasterisePdf(input, step, settings);
    } else {
      uses ??= withOpen(input, surveyImages);
      const made = makeVersion(input, uses, step, settings, decoded);
      bytes = made.bytes;
      scans.set(bytes, made.scanDpi);
    }
    sizes.set(key, bytes);
    return bytes;
  };
  try {
    const found = search(LADDER, (step) => version(step, false), target);
    if (found.reached || settings.rasterise !== true) {
      const result = notLarger(input, found.bytes, settings);
      const scanDpi = result.unchanged ? undefined : scans.get(found.bytes);
      return {
        ...result,
        ...(scanDpi === undefined ? {} : { scanDpi }),
        reached: found.reached,
        rasterised: false,
        passes,
      };
    }
    const pictures = search(RASTER_LADDER, (step) => version(step, true), target);
    const smaller = pictures.bytes.length < found.bytes.length ? pictures : found;
    return {
      ...notLarger(input, smaller.bytes, settings),
      reached: smaller.reached,
      rasterised: smaller === pictures,
      passes,
    };
  } finally {
    decoded.clear();
  }
}

/**
 * The largest version at or below the target, assuming that versions shrink along the ladder. Tries
 * the first and the last step, then halves the steps between. Without one, the smallest version.
 */
function search<Step>(
  ladder: readonly Step[],
  make: (step: Step) => Uint8Array,
  target: number,
): { bytes: Uint8Array; reached: boolean } {
  const at = (index: number) => {
    const step = ladder[index];
    if (step === undefined) throw new Error('No such step');
    return make(step);
  };
  const first = at(0);
  if (first.length <= target) return { bytes: first, reached: true };
  const last = at(ladder.length - 1);
  if (last.length > target) return { bytes: last, reached: false };
  // first is over the target and last is not.
  let [over, under, best] = [0, ladder.length - 1, last];
  while (under - over > 1) {
    const middle = Math.floor((over + under) / 2);
    const bytes = at(middle);
    if (bytes.length <= target) [under, best] = [middle, bytes];
    else over = middle;
  }
  return { bytes: best, reached: true };
}

/** The input itself may not be what is wanted, so then the new file it is, whatever its size. */
function notLarger(input: Input, bytes: Uint8Array, wish: Wish): Compressed {
  return bytes.length < input.size || mustBeNew(wish)
    ? { bytes, unchanged: false }
    : { bytes: input.bytes(), unchanged: true };
}

function withOpen<Result>(input: Input, use: (pdf: mupdf.PDFDocument) => Result): Result {
  const pdf = input.open();
  try {
    return use(pdf);
  } finally {
    pdf.destroy();
  }
}

/** Copied out of the memory of the engine, which otherwise holds every version until the browser tidies up. */
function savedBytes(pdf: mupdf.PDFDocument, options: string): Uint8Array {
  const buffer = pdf.saveToBuffer(options);
  try {
    return new Uint8Array(buffer.asUint8Array());
  } finally {
    buffer.destroy();
  }
}

/** One version of the document: pictures brought to the step, then saved compactly. */
function makeVersion(
  input: Input,
  known: readonly ImageUse[] | undefined,
  step: ImageStep | null,
  settings: Pick<SizeSettings, 'grayscale' | 'stripMetadata' | 'keepScans' | 'password'>,
  decoded: DecodedImages,
  onProgress?: Progress,
): { readonly bytes: Uint8Array; readonly scanDpi: number | undefined } {
  const pdf = input.open();
  try {
    const uses = known ?? surveyImages(pdf);
    const scanDpi = rewriteImages(pdf, uses, {
      step,
      grayscale: settings.grayscale === true,
      keepScans: settings.keepScans === true,
      decoded,
      onImage: (done, total) => onProgress?.(total === 0 ? 0.9 : (done / total) * 0.9),
    });
    tidy(pdf, settings.stripMetadata === true);
    return { bytes: savedBytes(pdf, saveOptions(input, settings)), scanDpi };
  } finally {
    pdf.destroy();
  }
}

/** Removes what no reader needs: page thumbnails, and the properties when asked. */
function tidy(pdf: mupdf.PDFDocument, stripMetadata: boolean): void {
  for (let index = 0; index < pdf.countPages(); index++) pdf.findPage(index).delete('Thumb');
  if (stripMetadata) writeProperties(pdf, 'remove');
}

/** The last resort: every page as one picture, at the size it had. Text, links and fields are lost. */
function rasterisePdf(
  input: Input,
  step: ImageStep,
  settings: Pick<SizeSettings, 'grayscale' | 'password'>,
): Uint8Array {
  const source = input.open();
  const output = new mupdf.PDFDocument();
  try {
    const space =
      settings.grayscale === true ? mupdf.ColorSpace.DeviceGray : mupdf.ColorSpace.DeviceRGB;
    for (let index = 0; index < source.countPages(); index++) {
      const page = source.loadPage(index);
      const [x0, y0, x1, y1] = page.getBounds();
      const scale = step.dpi / 72;
      const pixmap = page.toPixmap(mupdf.Matrix.scale(scale, scale), space, false, true);
      const image = new mupdf.Image(pixmap.asJPEG(step.quality));
      pixmap.destroy();
      const [width, height] = [x1 - x0, y1 - y0];
      const resources = output.addObject(output.newDictionary());
      resources.put('XObject', output.newDictionary());
      resources.get('XObject').put('Page', output.addImage(image));
      image.destroy();
      const contents = `q ${String(width)} 0 0 ${String(height)} 0 0 cm /Page Do Q`;
      output.insertPage(-1, output.addPage([0, 0, width, height], 0, resources, contents));
    }
    return savedBytes(output, saveOptions(input, settings));
  } finally {
    source.destroy();
    output.destroy();
  }
}
