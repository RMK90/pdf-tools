import { bytesSource, createMupdfEngine, type PictureLayout } from '@pdf-tools/pdf-core/node';
import { describe, expect, test } from 'vitest';
import { FIELDS, fieldsPng, photoJpeg } from '../../../fixtures/pictures.ts';
import { geometryPdf } from '../../../fixtures/geometry.ts';
import { openPdf } from '../src/snapshot.ts';

const asItIs: PictureLayout = { page: 'image', orientation: 'auto', margin: 'none' };

async function pdfOf(picture: Uint8Array<ArrayBuffer>, layout = asItIs) {
  const engine = createMupdfEngine();
  const id = engine.newDocument();
  engine.addPicture(id, bytesSource(picture), layout);
  return new Uint8Array(await engine.save(id, { pack: true }).arrayBuffer());
}

/** The colours in the middle of each quarter of the first page. */
function quarters(pdf: Uint8Array<ArrayBuffer>) {
  const engine = createMupdfEngine();
  const { width, height, pixels } = engine.renderPage(engine.open(bytesSource(pdf)), 0, 1);
  const at = (x: number, y: number) => {
    const from = (Math.floor(y * height) * width + Math.floor(x * width)) * 4;
    return [...pixels.slice(from, from + 3)];
  };
  return {
    size: [width, height],
    topLeft: at(0.25, 0.25),
    topRight: at(0.75, 0.25),
    bottomLeft: at(0.25, 0.75),
    bottomRight: at(0.75, 0.75),
    middle: at(0.5, 0.5),
  };
}

const isNear = (one: readonly number[], other: readonly number[]) =>
  one.every((value, index) => Math.abs(value - (other[index] ?? 0)) <= 12);
const expectUpright = (seen: ReturnType<typeof quarters>) => {
  for (const [name, colour] of Object.entries(FIELDS)) {
    const found = seen[name as keyof typeof FIELDS];
    expect(isNear(found, colour), `${name}: ${found.join()}`).toBe(true);
  }
};

describe('a page from a picture', () => {
  test.each([1, 2, 3, 4, 5, 6, 7, 8])('is upright for a camera held as %i', async (orientation) => {
    const seen = quarters(await pdfOf(photoJpeg({ orientation })));
    expect(seen.size).toEqual([72, 48]);
    expectUpright(seen);
  });

  test('holds the JPEG as it was, without what the camera wrote', async () => {
    const pdf = await pdfOf(photoJpeg({ orientation: 1, place: 'SECRET', trailer: 'SECRET' }));
    expect(Buffer.from(pdf).toString('latin1')).not.toContain('SECRET');
    const image = openPdf(pdf).findPage(0).get('Resources', 'XObject', 'Picture');
    expect(image.get('Filter').asName()).toBe('DCTDecode');
    const stored = Buffer.from(image.readRawStream().asUint8Array());
    // The picture itself, from its first scan on, is the same byte for byte.
    const scan = (bytes: Buffer) => bytes.subarray(bytes.indexOf(Buffer.from([0xff, 0xda])));
    expect(scan(stored).equals(scan(Buffer.from(photoJpeg({}))))).toBe(true);
  });

  test('keeps see-through parts of a PNG, and none of its texts', async () => {
    const pdf = await pdfOf(fieldsPng(true));
    const page = openPdf(pdf).findPage(0);
    expect(page.get('Resources', 'XObject', 'Picture', 'SMask').isStream()).toBe(true);
    expect(quarters(pdf).middle).toEqual([255, 255, 255]);
    expectUpright(quarters(pdf));
    expect(Buffer.from(pdf).toString('latin1')).not.toContain('SECRET');
    expect(openPdf(pdf).getTrailer().get('Info').isNull()).toBe(true);
  });

  test.each([true, false])(
    'keeps pixels from a browser, a photograph or not: %s',
    async (isPhoto) => {
      const engine = createMupdfEngine();
      const source = engine.renderPage(
        engine.open(bytesSource(await pdfOf(fieldsPng(false)))),
        0,
        1,
      );
      const id = engine.newDocument();
      engine.addPicture(id, { ...source, isPhoto }, asItIs);
      const pdf = new Uint8Array(await engine.save(id, { pack: true }).arrayBuffer());
      expectUpright(quarters(pdf));
      const filter = openPdf(pdf).findPage(0).get('Resources', 'XObject', 'Picture', 'Filter');
      expect(filter.toString()).toBe(isPhoto ? '/DCTDecode' : '/FlateDecode');
    },
  );

  test('says so when a file is damaged', () => {
    const engine = createMupdfEngine();
    const id = engine.newDocument();
    const broken = bytesSource(new Uint8Array([1, 2, 3]));
    expect(() => {
      engine.addPicture(id, broken, asItIs);
    }).toThrow('engine-failure');
  });
});

describe('a picture of a page', () => {
  const engine = createMupdfEngine();
  const id = engine.open(bytesSource(geometryPdf()));

  test.each([
    ['png', 'image/png', '89504e47'],
    ['jpg', 'image/jpeg', 'ffd8ff'],
  ] as const)('is a real %s of the size asked for', async (format, type, start) => {
    const blob = engine.renderPicture(id, 0, { format, dpi: 144 });
    expect(blob.type).toBe(type);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(Buffer.from(bytes).toString('hex').startsWith(start)).toBe(true);
    const [size] = engine.pageSizes(id);
    const picture = engine.newDocument();
    engine.addPicture(picture, bytesSource(bytes), asItIs);
    // 144 dots per inch, shown at 96, is one and a half times the size.
    expect(engine.pageSizes(picture)[0]?.[0]).toBeCloseTo((size?.[0] ?? 0) * 1.5, 0);
  });

  test('is refused before it would fill the memory', () => {
    expect(() => engine.renderPicture(id, 0, { format: 'png', dpi: 5000 })).toThrow('too-large');
  });
});
