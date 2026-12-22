import * as mupdf from 'mupdf';
import { DOWNSAMPLE_THRESHOLD, type ImageStep } from './presets.ts';

/** A picture that the presets may make smaller, with what is known about where pages show it. */
export interface ImageUse {
  /** The number of its object. Stays the same when the same file is opened again. */
  readonly object: number;
  readonly width: number;
  readonly height: number;
  /** Of the largest place a page shows it. Unknown when no page was seen to show it. */
  readonly dpi: number | undefined;
  readonly rawLength: number;
  /** Its soft mask, when no other picture shares it. Brought down with it, without loss. */
  readonly softMask: number | undefined;
}

type Pointed = { readonly pointer: number };

/**
 * Finds the pictures that can be recompressed: 8 bits per sample, in grey, RGB or CMYK, with or
 * without an ICC profile. Left alone: 1-bit pictures and stencil masks, indexed and special colour
 * spaces, colour-key masks, soft masks themselves, and anything no page was seen to show.
 */
export function surveyImages(pdf: mupdf.PDFDocument): ImageUse[] {
  const candidates = new Map<number, { object: mupdf.PDFObject; image: mupdf.Image }>();
  const maskUsers = new Map<number, number>();
  for (let number = 1; number < pdf.countObjects(); number++) {
    const object = pdf.newIndirect(number);
    if (!object.isStream() || object.get('Subtype').asName() !== 'Image') continue;
    const mask = object.get('SMask');
    if (mask.isIndirect())
      maskUsers.set(mask.asIndirect(), (maskUsers.get(mask.asIndirect()) ?? 0) + 1);
    if (!isRecompressible(object)) continue;
    try {
      candidates.set(number, { object, image: pdf.loadImage(object) });
    } catch {
      // A picture the engine cannot read is left as it is.
    }
  }
  for (const mask of maskUsers.keys()) candidates.delete(mask);

  // The engine gives every use of a picture the one image it loaded, so it is known by its pointer.
  const byPointer = new Map<number, number>();
  for (const [number, { image }] of candidates)
    byPointer.set((image as unknown as Pointed).pointer, number);
  const dpi = new Map<number, number>();
  const device = new mupdf.Device({
    fillImage(image, ctm) {
      const number = byPointer.get((image as unknown as Pointed).pointer);
      const found = number === undefined ? undefined : candidates.get(number);
      if (number === undefined || found === undefined) return;
      // Points across and down, at 72 to the inch.
      const across = Math.hypot(ctm[0], ctm[1]);
      const down = Math.hypot(ctm[2], ctm[3]);
      if (across === 0 || down === 0) return;
      const here = Math.min(
        (found.image.getWidth() * 72) / across,
        (found.image.getHeight() * 72) / down,
      );
      dpi.set(number, Math.min(here, dpi.get(number) ?? Infinity));
    },
  });
  try {
    for (let index = 0; index < pdf.countPages(); index++) {
      pdf.loadPage(index).run(device, mupdf.Matrix.identity);
    }
  } finally {
    device.close();
  }

  return [...candidates].map(([number, { object, image }]) => {
    const mask = object.get('SMask');
    const softMask =
      mask.isIndirect() && maskUsers.get(mask.asIndirect()) === 1 ? mask.asIndirect() : undefined;
    return {
      object: number,
      width: image.getWidth(),
      height: image.getHeight(),
      dpi: dpi.get(number),
      rawLength: object.readRawStream().getLength(),
      softMask,
    };
  });
}

function isRecompressible(object: mupdf.PDFObject): boolean {
  if (object.get('ImageMask').isBoolean() && object.get('ImageMask').asBoolean()) return false;
  if (object.get('BitsPerComponent').asNumber() !== 8) return false;
  // A colour-key mask names exact colours, which lossy compression would no longer match.
  if (object.get('Mask').isArray() || !object.get('SMaskInData').isNull()) return false;
  const space = object.get('ColorSpace');
  if (space.isName()) return ['DeviceGray', 'DeviceRGB', 'DeviceCMYK'].includes(space.asName());
  return space.isArray() && space.get(0).asName() === 'ICCBased';
}

/** The size a picture is brought to: never larger, and only when it is well above the step. */
export function targetSize(use: ImageUse, step: ImageStep | null): [number, number] {
  if (step === null || use.dpi === undefined || use.dpi <= step.dpi * DOWNSAMPLE_THRESHOLD) {
    return [use.width, use.height];
  }
  const scale = step.dpi / use.dpi;
  return [Math.max(1, Math.round(use.width * scale)), Math.max(1, Math.round(use.height * scale))];
}
