import * as mupdf from 'mupdf';

import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { damageCases } from '../../../fixtures/damage-cases.ts';
import { fixture } from '../../../fixtures/index.ts';
import { greyJpeg2000 } from '../../../fixtures/jpeg2000.ts';
import { bytesSource, type Engine, type RepairedFile } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});
afterEach(() => {
  engine.closeAll();
});

const repair = (file: Uint8Array<ArrayBuffer>, password?: string): RepairedFile =>
  engine.repair(engine.openDamaged(bytesSource(file), password));

/** Read by a fresh document, not by the state that wrote it. */
async function reopened(result: RepairedFile, password = '') {
  if (!('file' in result)) throw new Error(`There is no file: ${result.outcome}`);
  const bytes = new Uint8Array(await result.file.arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const locked = pdf.needsPassword();
  if (locked) pdf.authenticatePassword(password);
  const texts = Array.from({ length: pdf.countPages() }, (_, page) =>
    pdf.loadPage(page).toStructuredText('').asText().trim(),
  );
  return { locked, texts, isSound: !pdf.wasRepaired() };
}

describe('a damaged file', () => {
  test.each(damageCases().map((item) => [item.name, item] as const))('%s', async (_, item) => {
    const { outcome, pages, empty, pictures, isOrderUnsure = false, reason, password } = item;
    const result = repair(item.file, password);
    expect(result.outcome).toBe(outcome);
    if (result.outcome === 'nothing') {
      expect(result.reason).toBe(reason);
      expect(result).not.toHaveProperty('file');
      return;
    }
    if (result.outcome === 'sound') throw new Error('Damage was not seen');
    if (pages !== undefined) expect(result.pages).toBe(pages);
    if (empty !== undefined) expect(result.empty).toEqual(empty);
    expect(result.damagedPictures).toEqual(pictures ?? []);
    expect(result.isOrderUnsure).toBe(isOrderUnsure);

    const saved = await reopened(result, password);
    expect(saved.isSound).toBe(true);
    expect(saved.locked).toBe(password !== undefined);
    expect(saved.texts).toHaveLength(result.pages);
    // The pages said to be empty are those without text, no more and no less.
    expect(saved.texts.flatMap((text, page) => (text === '' ? [page] : []))).toEqual(result.empty);
    if (outcome === 'whole') expect(result.empty).toEqual([]);
  });
});

test.each(['plain', 'structure', 'forms', 'scanned', 'masks', 'geometry'])(
  'a file that is not damaged is left alone: %s',
  (name) => {
    expect(repair(fixture(name).make())).toEqual({ outcome: 'sound' });
  },
);

test('a page that was always empty is not taken for damage', () => {
  const pdf = new mupdf.PDFDocument();
  pdf.insertPage(-1, pdf.addPage([0, 0, 200, 200], 0, {}, ''));
  const file = new Uint8Array(pdf.saveToBuffer('').asUint8Array());
  expect(repair(file)).toEqual({ outcome: 'sound' });
});

/** One page with a picture that the engine hands out as it is, without decoding it. */
function withJpeg2000(picture: Uint8Array): Uint8Array<ArrayBuffer> {
  const pdf = new mupdf.PDFDocument();
  const image = pdf.addStream(picture, {});
  for (const [key, value] of Object.entries({ Width: 64, Height: 64, BitsPerComponent: 8 }))
    image.put(key, value);
  for (const [key, value] of Object.entries({
    Type: 'XObject',
    Subtype: 'Image',
    ColorSpace: 'DeviceGray',
    Filter: 'JPXDecode',
  }))
    image.put(key, pdf.newName(value));
  const resources = pdf.addObject({ XObject: { Im: image } });
  const box: [number, number, number, number] = [0, 0, 200, 200];
  pdf.insertPage(
    -1,
    pdf.addPage(box, 0, resources, 'q 100 0 0 100 50 50 cm /Im Do Q 0 0 9 9 re f'),
  );
  return new Uint8Array(pdf.saveToBuffer('').asUint8Array());
}

test('a JPEG 2000 picture is judged by whether it can be read, not by its length', () => {
  const picture = greyJpeg2000(64);
  expect(repair(withJpeg2000(picture))).toEqual({ outcome: 'sound' });
  expect(repair(withJpeg2000(picture.fill(0, 0, 60)))).toMatchObject({
    outcome: 'partly',
    empty: [],
    damagedPictures: [0],
  });
});

test('a damaged file that is locked asks for its password, and takes no wrong one', () => {
  const file = damageCases().find(({ name }) => name === 'locked, wrong offsets')?.file;
  if (file === undefined) throw new Error('The case is gone');
  const code = 'encrypted-needs-password';
  expect(() => engine.openDamaged(bytesSource(file))).toThrow(code);
  expect(() => engine.openDamaged(bytesSource(file), 'wrong')).toThrow(code);
});

test('what is no PDF at all is refused', () => {
  const text = new TextEncoder().encode('Just some text');
  expect(() => engine.openDamaged(bytesSource(text))).toThrow('unsupported-file');
});
