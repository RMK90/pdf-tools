import * as mupdf from 'mupdf';
import { beforeEach, describe, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { photoPagesPdf } from '../../../fixtures/compress.ts';
import { photograph } from '../../../fixtures/quality.ts';
import { surveyImages } from './compress/images.ts';
import { compressPdf, PRESETS, type CompressPreset } from './compress/index.ts';
import { bytesSource, type Engine } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});

const open = (bytes: Uint8Array) => {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};

interface ImageInfo {
  readonly width: number;
  readonly height: number;
  readonly filter: string;
  readonly space: string;
  readonly bits: number;
  readonly hasSoftMask: boolean;
  readonly raw: Uint8Array;
}

/** The images that the pages show, in the order the pages show them. */
function imagesOf(pdf: mupdf.PDFDocument): ImageInfo[] {
  const found: ImageInfo[] = [];
  for (let index = 0; index < pdf.countPages(); index++) {
    const xobjects = pdf.findPage(index).get('Resources').get('XObject');
    xobjects.forEach((value) => {
      const image = value.resolve();
      if (image.get('Subtype').asName() !== 'Image') return;
      const space = image.get('ColorSpace');
      found.push({
        width: image.get('Width').asNumber(),
        height: image.get('Height').asNumber(),
        filter: image.get('Filter').isName() ? image.get('Filter').asName() : '',
        space: space.isName() ? space.asName() : space.isArray() ? space.get(0).asName() : '',
        bits: image.get('BitsPerComponent').asNumber(),
        hasSoftMask: !image.get('SMask').isNull(),
        raw: new Uint8Array(value.readRawStream().asUint8Array()),
      });
    });
  }
  return found;
}

const pageText = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, index) =>
    pdf.loadPage(index).toStructuredText('').asText(),
  );

/** How many shapes and text runs the pages draw: these must not turn into pictures. */
function drawn(pdf: mupdf.PDFDocument) {
  const counts = { paths: 0, texts: 0, images: 0 };
  for (let index = 0; index < pdf.countPages(); index++) {
    const device = new mupdf.Device({
      fillPath: () => {
        counts.paths += 1;
      },
      fillText: () => {
        counts.texts += 1;
      },
      fillImage: () => {
        counts.images += 1;
      },
    });
    pdf.loadPage(index).run(device, mupdf.Matrix.identity);
    device.close();
  }
  return counts;
}

async function compress(
  name: string,
  preset: CompressPreset,
  more: { grayscale?: boolean; stripMetadata?: boolean } = {},
) {
  const input = fixture(name).make();
  const id = engine.open(bytesSource(input));
  const result = engine.compress(id, { preset, ...more });
  const output = new Uint8Array(await result.file.arrayBuffer());
  return { input, output, unchanged: result.unchanged, before: open(input), after: open(output) };
}

describe('compress', () => {
  test('defines each preset by resolution and quality, from light to strong', () => {
    expect(PRESETS.light.dpi).toBeGreaterThan(PRESETS.balanced.dpi);
    expect(PRESETS.balanced.dpi).toBeGreaterThan(PRESETS.strong.dpi);
    expect(PRESETS.light.quality).toBeGreaterThan(PRESETS.strong.quality);
  });

  test.each(['light', 'balanced', 'strong'] as const)(
    'brings photographs down to the resolution of %s, never above it',
    async (preset) => {
      const { input, output, after } = await compress('photos', preset);
      expect(output.length).toBeLessThan(input.length);
      for (const image of imagesOf(after)) {
        // Shown 6 inches wide.
        expect(image.width).toBe(Math.round(6 * PRESETS[preset].dpi));
        expect(image.filter).toBe('DCTDecode');
      }
    },
  );

  test('keeps text as text and shapes as shapes', async () => {
    const { before, after } = await compress('mixed', 'strong');
    expect(pageText(after)).toEqual(pageText(before));
    expect(drawn(after)).toEqual(drawn(before));
  });

  test('never makes a picture larger, and keeps one that would not get smaller', async () => {
    const { input, output, before, after } = await compress('optimised', 'light');
    expect(output.length).toBeLessThanOrEqual(input.length);
    expect(imagesOf(after)).toEqual(imagesOf(before));
  });

  test('returns the input as it was when the result would not be smaller', () => {
    const bytes = fixture('photos').make();
    const pdf = () => open(bytes);
    // The input claims to be smaller than any result can be.
    const input = { open: pdf, bytes: () => bytes, size: 10 };
    const result = compressPdf(input, { preset: 'strong' });
    expect(result.unchanged).toBe(true);
    expect(result.bytes).toBe(bytes);
  });

  test('keeps soft masks, CMYK and 1-bit pictures with their own compression', async () => {
    const { before, after } = await compress('masks', 'balanced');
    const [cmyk, faded, bits] = imagesOf(after);
    const [, , bitsBefore] = imagesOf(before);
    expect(cmyk).toMatchObject({ space: 'DeviceCMYK', width: 450 });
    expect(faded).toMatchObject({ space: 'DeviceRGB', hasSoftMask: true, width: 450 });
    expect(bits).toEqual(bitsBefore);
  });

  test('turns pictures grey only when asked', async () => {
    const colour = await compress('mixed', 'balanced');
    expect(imagesOf(colour.after).map(({ space }) => space)).toEqual(['DeviceRGB']);
    const grey = await compress('mixed', 'balanced', { grayscale: true });
    expect(imagesOf(grey.after).map(({ space }) => space)).toEqual(['DeviceGray']);
  });

  test('keeps the document properties unless asked to remove them', async () => {
    const kept = await compress('structure', 'balanced');
    const title = kept.before.getMetaData('info:Title');
    expect(title).toBeTruthy();
    expect(kept.after.getMetaData('info:Title')).toBe(title);
    const stripped = await compress('structure', 'balanced', { stripMetadata: true });
    expect(stripped.after.getMetaData('info:Title')).toBeFalsy();
    expect(stripped.after.getTrailer().get('Root', 'Metadata').isNull()).toBe(true);
  });

  test('a file of text only is never larger than it was', async () => {
    const { input, output } = await compress('plain', 'strong');
    expect(output.length).toBeLessThanOrEqual(input.length);
  });
});

test('a protected file stays protected, and its result can still be previewed', async () => {
  const { make, password } = fixture('encrypted-aes-256');
  const id = engine.open(bytesSource(make()), password);
  const { file, preview } = engine.compress(id, { preset: 'balanced', preview: 120 });
  expect(open(new Uint8Array(await file.arrayBuffer())).needsPassword()).toBe(true);
  expect(Math.max(preview?.width ?? 0, preview?.height ?? 0)).toBe(120);
});

describe('with a password of its own', () => {
  const PASSWORD = 'a password, "quoted"';
  const sizeOf = async (made: { readonly file: Blob }) => {
    const bytes = new Uint8Array(await made.file.arrayBuffer());
    expect(() => engine.open(bytesSource(bytes))).toThrow();
    const id = engine.open(bytesSource(bytes), PASSWORD);
    return { size: bytes.length, pages: engine.pageCount(id) };
  };

  test('a smaller file is locked as it is written', async () => {
    const bytes = fixture('images').make();
    const id = engine.open(bytesSource(bytes));
    const made = engine.compress(id, { preset: 'balanced', password: PASSWORD });
    const { size, pages } = await sizeOf(made);
    expect(made.unchanged).toBe(false);
    expect(size).toBeLessThan(bytes.length);
    expect(pages).toBe(engine.pageCount(id));
  });
  test('a file that cannot be made smaller is locked all the same', async () => {
    const small = engine.open(bytesSource(fixture('plain').make()));
    const packed = new Uint8Array(
      await engine.compress(small, { preset: 'balanced' }).file.arrayBuffer(),
    );
    const id = engine.open(bytesSource(packed));
    const made = engine.compress(id, { preset: 'balanced', password: PASSWORD });
    expect(made.unchanged).toBe(false);
    await sizeOf(made);
  });
  test('the target is meant for the file with its password', async () => {
    const bytes = fixture('images').make();
    const id = engine.open(bytesSource(bytes));
    const open = engine.compressToSize(id, { target: bytes.length });
    expect(open).toMatchObject({ unchanged: true, passes: 0 });
    for (const target of [bytes.length, Math.round(bytes.length * 0.6)]) {
      const made = engine.compressToSize(id, { target, password: PASSWORD });
      expect(made).toMatchObject({ reached: true, unchanged: false });
      expect((await sizeOf(made)).size).toBeLessThanOrEqual(target);
    }
  });
});

describe('compressToSize', () => {
  const toSize = async (name: string, target: number, rasterise = false) => {
    const input = fixture(name).make();
    const id = engine.open(bytesSource(input));
    const result = engine.compressToSize(id, { target, rasterise });
    return { input, result, output: new Uint8Array(await result.file.arrayBuffer()) };
  };

  test('reaches a target within the ladder, as close below it as the ladder allows', async () => {
    const { input, result, output } = await toSize('photos', 400_000);
    expect(result.reached).toBe(true);
    expect(output.length).toBeLessThanOrEqual(400_000);
    expect(output.length).toBeLessThan(input.length);
    expect(result.passes).toBeLessThanOrEqual(6);
    // A lighter step would have been over the target.
    expect(result.rasterised).toBe(false);
  });

  test('gives the same file for the same input and target', async () => {
    const first = await toSize('photos', 400_000);
    const second = await toSize('photos', 400_000);
    expect(second.output).toEqual(first.output);
  });

  test('reports the smallest size when the target is out of reach, without turning pages into pictures', async () => {
    const { result, output, input } = await toSize('mixed', 1_000);
    expect(result.reached).toBe(false);
    expect(result.rasterised).toBe(false);
    expect(output.length).toBeLessThan(input.length);
    expect(pageText(open(output))).toEqual(pageText(open(input)));
  });

  test('turns pages into pictures only when asked, to reach a target', async () => {
    // A colour scan: its floor is about 16 KB, and as pictures its pages make about 11 KB.
    const without = await toSize('scan-colour', 12_000);
    expect(without.result).toMatchObject({ reached: false, rasterised: false });
    const { result, output } = await toSize('scan-colour', 12_000, true);
    expect(result).toMatchObject({ reached: true, rasterised: true });
    expect(output.length).toBeLessThanOrEqual(12_000);
    const pdf = open(output);
    expect(pdf.countPages()).toBe(2);
    expect(drawn(pdf)).toEqual({ paths: 0, texts: 0, images: 2 });
  });

  describe('with scans kept readable', () => {
    /** A page of A4 with the same photograph in rows, each as wide as the share of the page. */
    const pageOf = (rows: number, across: number) => {
      const [width, height] = [595, 842];
      const pdf = new mupdf.PDFDocument();
      const { pixels, ...size } = photograph(1654, Math.round(2339 / rows));
      const drawn = new mupdf.Pixmap(
        mupdf.ColorSpace.DeviceRGB,
        [0, 0, size.width, size.height],
        false,
      );
      drawn.getPixels().set(pixels.filter((_, at) => at % 4 !== 3));
      const xobjects = pdf.addObject(pdf.newDictionary());
      const jpeg = drawn.asJPEG(92, false);
      let contents = '';
      for (let row = 0; row < rows; row++) {
        const name = `Im${String(row)}`;
        xobjects.put(name, pdf.addImage(new mupdf.Image(jpeg)));
        const [w, h] = [width * across, (height * across) / rows];
        contents += `q ${String(w)} 0 0 ${String(h)} 0 ${String(row * h)} cm /${name} Do Q\n`;
      }
      const resources = pdf.addObject(pdf.newDictionary());
      resources.put('XObject', xobjects);
      pdf.insertPage(-1, pdf.addPage([0, 0, width, height], 0, resources, contents));
      return new Uint8Array(pdf.saveToBuffer('').asUint8Array());
    };
    const smallest = async (input: Uint8Array, keepScans: boolean) => {
      const id = engine.open(bytesSource(input));
      const { scanDpi, file } = engine.compressToSize(id, { target: 1000, keepScans });
      const [first] = imagesOf(open(new Uint8Array(await file.arrayBuffer())));
      return { scanDpi, width: first?.width };
    };

    // 1654 pixels across A4 are 200 to the inch.
    test.each([
      ['one picture', 1],
      ['strips one below the other', 4],
    ])('no page of %s goes under 120 pixels per inch', async (_name, rows) => {
      expect(await smallest(pageOf(rows, 1), true)).toEqual({ scanDpi: 120, width: 992 });
      expect(await smallest(pageOf(rows, 1), false)).toEqual({ scanDpi: 72, width: 595 });
    });

    test('a picture on a part of a page is no scan', async () => {
      expect(await smallest(pageOf(1, 0.5), true)).toEqual({ scanDpi: undefined, width: 298 });
    });
  });
});

describe('memory', () => {
  test('a second and a third time take no more than the first', () => {
    const id = engine.open(bytesSource(photoPagesPdf(4)));
    const twice = () => {
      engine.compress(id, { preset: 'balanced' });
      engine.compressToSize(id, { target: 300_000 });
      return engine.memoryBytes();
    };
    const first = twice();
    twice();
    expect(twice()).toBe(first);
  });

  test('pictures looked at a few at a time give what all at once give', () => {
    for (const name of ['photos', 'scan-colour', 'masks', 'mixed']) {
      const pdf = open(fixture(name).make());
      const all = surveyImages(pdf);
      expect(all.length).toBeGreaterThan(0);
      expect(all.every(({ dpi }) => dpi !== undefined)).toBe(true);
      expect(surveyImages(pdf, 1)).toEqual(all);
    }
  });
});
