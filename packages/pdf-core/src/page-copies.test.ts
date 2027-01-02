import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource } from './engine.ts';
import { createMupdfEngine } from './node.ts';

/** A copy of a page inside of its file, as the editor saves it (docs/tools/edit-pdf-pages.md). */
const engine = createMupdfEngine();
const open = (name: string) => engine.open(bytesSource(fixture(name).make()));

async function saved(id: number): Promise<mupdf.PDFDocument> {
  const bytes = new Uint8Array(await engine.save(id).arrayBuffer());
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
const fieldsOn = (id: number, page: number) =>
  engine
    .formFields(id)
    .fields.filter((field) => field.page === page)
    .map(({ name, value }) => [name, value]);
const keyOf = (id: number, name: string) =>
  engine.formFields(id).fields.find((field) => field.name === name)?.key ?? '?';
const pixels = (id: number, page: number) => engine.renderPage(id, page, 1).pixels;

test('a copy looks like its page and stands after all others', () => {
  for (const name of ['marks', 'form-pages', 'structure']) {
    const own = open(name);
    const count = engine.pageCount(own);
    const pages = Array.from({ length: count }, (_, page) => page).reverse();
    const id = engine.openWithCopies(own, pages);
    expect(engine.pageCount(id)).toBe(count * 2);
    for (const [at, page] of pages.entries())
      expect(pixels(id, count + at), `${name} ${String(page)}`).toEqual(pixels(own, page));
    expect(engine.pageCount(own)).toBe(count);
  }
});

test('a field on a copy is one of its own, also where it has several places', async () => {
  const own = open('form-pages');
  const id = engine.openWithCopies(own, [0, 1, 1]);
  expect(fieldsOn(id, 3)).toEqual([
    ['agree_2', 'Yes'],
    ['size_2', 'Small'],
  ]);
  expect(fieldsOn(id, 5)).toEqual([
    ['size_4', 'Small'],
    ['name_3', ''],
  ]);
  // Those of the file keep their keys.
  expect(engine.formFields(id).fields.slice(0, 5)).toEqual(engine.formFields(own).fields);
  const filled = engine.fillForm(
    id,
    { [keyOf(id, 'name')]: 'First', [keyOf(id, 'name_3')]: 'Third', [keyOf(id, 'agree_2')]: '' },
    { flatten: false },
  );
  const again = engine.open(bytesSource(new Uint8Array(await engine.save(filled).arrayBuffer())));
  expect(fieldsOn(again, 1)).toContainEqual(['name', 'First']);
  expect(fieldsOn(again, 4)).toContainEqual(['name_2', '']);
  expect(fieldsOn(again, 5)).toContainEqual(['name_3', 'Third']);
  expect(fieldsOn(again, 0)).toContainEqual(['agree', 'Yes']);
  expect(fieldsOn(again, 3)).toContainEqual(['agree_2', '']);
});

test('a mark on a copy is changed alone, with its replies', () => {
  const own = open('marks');
  const count = engine.pageCount(own);
  const id = engine.openWithCopies(own, [0]);
  expect(engine.marksOn(id, count)).toEqual(engine.marksOn(own, 0));
  const [mark] = engine.marksOn(id, count).filter(({ replies }) => replies.length > 0);
  const changed = engine.changeMarks(id, [{ page: count, id: mark?.id ?? -1, isRemoved: true }]);
  expect(engine.marksOn(changed, 0)).toEqual(engine.marksOn(own, 0));
  expect(engine.marksOn(changed, count)).toHaveLength(engine.marksOn(own, 0).length - 1);
  const recoloured = engine.changeMarks(id, [
    { page: count, id: mark?.id ?? -1, color: [0, 0, 1] },
  ]);
  expect(pixels(recoloured, 0)).toEqual(pixels(own, 0));
  expect(pixels(recoloured, count)).not.toEqual(pixels(own, 0));
});

test('pictures and letters are there once, and copies of copies come in turn', async () => {
  const own = open('structure');
  const count = engine.pageCount(own);
  const once = engine.openWithCopies(own, [0]);
  const twice = engine.openWithCopies(once, [0]);
  expect(engine.pageCount(twice)).toBe(count + 2);
  const pdf = await saved(twice);
  const contents = [0, count, count + 1].map((at) => pdf.findPage(at).get('Contents').toString());
  expect(new Set(contents).size).toBe(1);
});
