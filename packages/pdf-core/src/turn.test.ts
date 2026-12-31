import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, type Engine, type DocumentId } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

const engine = createMupdfEngine();
const open = (name: string) =>
  engine.open(bytesSource(fixture(name).make()), fixture(name).password);
async function saved(from: Engine, id: DocumentId, like: DocumentId) {
  const bytes = await from.save(id, { protectLike: like }).arrayBuffer();
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
const rotations = (pdf: mupdf.PDFDocument) =>
  Array.from({ length: pdf.countPages() }, (_, page) => {
    const rotate = pdf.findPage(page).getInheritable('Rotate');
    return rotate.isNumber() ? rotate.asNumber() : 0;
  });

test('a turn is added to the one a page has, and the file keeps the rest', async () => {
  const id = open('structure');
  const [before] = [await saved(engine, id, id)];
  const turned = await saved(engine, engine.turn(id, [{ page: 1, by: 270 }]), id);
  const expected = rotations(before);
  expected[1] = ((expected[1] ?? 0) + 270) % 360;
  expect(rotations(turned)).toEqual(expected);
  expect(turned.getTrailer().get('Info', 'Title').asString()).toBe(
    before.getTrailer().get('Info', 'Title').asString(),
  );
  // The file in use stays as it is, for the next save with other turns.
  expect(rotations(await saved(engine, id, id))).toEqual(rotations(before));
});

test.each([90, 180, 270, -90, 450])(
  'a page that is turned in its file goes on by %i',
  async (by) => {
    const id = open('geometry');
    const before = rotations(await saved(engine, id, id));
    const all = before.map((_, page) => ({ page, by }));
    const after = rotations(await saved(engine, engine.turn(id, all), id));
    expect(after).toEqual(before.map((one) => (one + by + 360) % 360));
  },
);

test('a copy that was made here is turned itself, so that no further one is open', () => {
  const id = open('plain');
  const copy = engine.flatten(id, { forms: true, annotations: true });
  expect(engine.turn(copy, [{ page: 0, by: 90 }])).toBe(copy);
  expect(engine.turn(id, [{ page: 0, by: 90 }])).not.toBe(id);
});
