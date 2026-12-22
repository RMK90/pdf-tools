import * as mupdf from 'mupdf';
import { beforeEach, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, type Engine, type PagePick } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});

/** Assembles pages of one fixture, saves, and reads the result with a fresh document. */
function assemble(name: string, pages: readonly (number | [number, number])[]) {
  const document = engine.open(bytesSource(fixture(name).make()));
  const picks: PagePick[] = pages.map((item) =>
    typeof item === 'number'
      ? { document, page: item }
      : { document, page: item[0], rotation: item[1] },
  );
  const saved = engine.save(engine.assemble(picks)).arrayBuffer();
  return saved.then((bytes) => {
    const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
    if (pdf === null) throw new Error('Not a PDF');
    return pdf;
  });
}

type OutlineItems = NonNullable<ReturnType<mupdf.PDFDocument['loadOutline']>>;

const pagesOf = (pdf: mupdf.PDFDocument) => Array.from({ length: pdf.countPages() }, (_, i) => i);
const firstLines = (pdf: mupdf.PDFDocument) =>
  pagesOf(pdf).map((page) => pdf.loadPage(page).toStructuredText('').asText().split('\n')[0]);
const outline = (pdf: mupdf.PDFDocument) => {
  const walk = (items: OutlineItems): unknown[] =>
    items.map(({ title, page, down }) => (down ? [title, page, walk(down)] : [title, page]));
  return walk(pdf.loadOutline() ?? []);
};
const links = (pdf: mupdf.PDFDocument) =>
  pagesOf(pdf).map((page) =>
    pdf
      .loadPage(page)
      .getLinks()
      .map((link) => (link.isExternal() ? link.getURI() : pdf.resolveLink(link))),
  );
const widgets = (pdf: mupdf.PDFDocument) =>
  pagesOf(pdf).map((page) =>
    pdf
      .loadPage(page)
      .getWidgets()
      .map((widget) => widget.getName()),
  );
const fieldNames = (pdf: mupdf.PDFDocument) => {
  const names: string[] = [];
  pdf
    .getTrailer()
    .get('Root', 'AcroForm', 'Fields')
    .forEach((field) => {
      names.push(field.get('T').asString());
    });
  return names;
};
const labels = (pdf: mupdf.PDFDocument) =>
  pagesOf(pdf).map((page) => pdf.loadPage(page).getLabel());

test('pages come in the order asked for, each with its own label', async () => {
  const pdf = await assemble('form-pages', [2, 0, 1]);
  expect(firstLines(pdf)).toEqual(['Form page 3', 'Form page 1', 'Form page 2']);
  expect(labels(pdf)).toEqual(['X-7', 'X-5', 'X-6']);
});

test('a range of labels goes on counting where the kept pages start', async () => {
  // Page labels of "structure": i, ii, then 1, 2.
  expect(labels(await assemble('structure', [1, 3]))).toEqual(['ii', '2']);
});

test('rotation is added to the rotation a page has, and nothing else about it changes', async () => {
  const pdf = await assemble('form-pages', [
    [0, 90],
    [1, 270],
    [2, -90],
  ]);
  expect(pagesOf(pdf).map((page) => pdf.findPage(page).get('Rotate').asNumber())).toEqual([
    90, 270, 270,
  ]);
  expect(pagesOf(pdf).map((page) => pdf.findPage(page).get('MediaBox').toString())).toEqual(
    Array(3).fill('[0 0 595 842]'),
  );
  const twice = await assemble('form-pages', [[0, 180]]);
  expect(twice.findPage(0).get('Rotate').asNumber()).toBe(180);
});

test('links to pages left out go, the others lead to the new place of their page', async () => {
  // Page 1 links to page 3. Page 3 links to page 2 by name. Page 2 links outside.
  expect(links(await assemble('form-pages', [0, 1]))).toEqual([[], ['https://example.com/']]);
  expect(links(await assemble('form-pages', [2, 1, 0]))).toEqual([
    [1],
    ['https://example.com/'],
    [0],
  ]);
});

test('named destinations of pages left out go', async () => {
  const names = async (pages: number[]) => {
    const pdf = await assemble('form-pages', pages);
    const found: string[] = [];
    pdf
      .getTrailer()
      .get('Root', 'Names', 'Dests', 'Names')
      .forEach((item) => {
        if (item.isString()) found.push(item.asString());
      });
    return found;
  };
  expect(await names([1, 2])).toEqual(['second']);
  expect(await names([0, 2])).toEqual([]);
});

test('bookmarks of pages left out go, groups with nothing left go, the rest is moved', async () => {
  expect(outline(await assemble('form-pages', [2, 1]))).toEqual([
    ['Group', undefined, [['Page 2', 1]]],
    ['Page 3', 0],
  ]);
  expect(outline(await assemble('form-pages', [0, 2]))).toEqual([['Page 3', 1]]);
  // In "structure", Chapter 1 (page 1) holds Section 1.1 (page 2), which holds Detail (page 3).
  expect(outline(await assemble('structure', [2, 3]))).toEqual([
    ['Detail 1.1.1', 0],
    ['الفصل الثاني', 1],
  ]);
});

test('form fields go with their pages, and a field on several pages keeps the widgets kept', async () => {
  const second = await assemble('form-pages', [1]);
  expect(widgets(second)).toEqual([['size', 'name']]);
  expect(fieldNames(second)).toEqual(['size', 'name']);
  expect(second.getTrailer().get('Root', 'AcroForm', 'Fields').get(0).get('Kids').length).toBe(1);

  const third = await assemble('form-pages', [2]);
  expect(fieldNames(third)).toEqual(['notes']);
  expect(widgets(await assemble('form-pages', [0, 1, 2]))).toEqual([
    ['agree', 'size'],
    ['size', 'name'],
    ['notes'],
  ]);
});

test('pages from two documents can be mixed', async () => {
  const first = engine.open(bytesSource(fixture('form-pages').make()));
  const second = engine.open(bytesSource(fixture('structure').make()));
  const saved = await engine
    .save(
      engine.assemble([
        { document: second, page: 3 },
        { document: first, page: 1 },
        { document: second, page: 0 },
      ]),
    )
    .arrayBuffer();
  const pdf = mupdf.Document.openDocument(saved, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  expect(firstLines(pdf)).toEqual(['Structure page 4', 'Form page 2', 'Structure page 1']);
  expect(labels(pdf)).toEqual(['2', 'X-6', 'i']);
});

test('the result says nothing about the file it came from', async () => {
  const pdf = await assemble('structure', [0]);
  expect(pdf.getTrailer().get('Info').isNull()).toBe(true);
  expect(pdf.getTrailer().get('Root', 'Metadata').isNull()).toBe(true);
});

test('page sizes are known without drawing, turned by the rotation of each page', () => {
  const document = engine.open(bytesSource(fixture('geometry').make()));
  const sizes = engine.pageSizes(document);
  expect(sizes).toHaveLength(engine.pageCount(document));
  for (const [index, [width, height]] of sizes.entries()) {
    const { width: drawnWidth, height: drawnHeight } = engine.renderPage(document, index, 1);
    expect([Math.round(width), Math.round(height)]).toEqual([drawnWidth, drawnHeight]);
  }
});

test('the pages of the top-level bookmarks, for splitting at them', () => {
  // Chapter 1 leads to page 1 and the second chapter to page 4. The rest is further down.
  expect(engine.outlinePages(engine.open(bytesSource(fixture('structure').make())))).toEqual([
    0, 3,
  ]);
  expect(engine.outlinePages(engine.open(bytesSource(fixture('plain').make())))).toEqual([]);
});

test('files from groups of pages are the ones made one by one, with the same password', async () => {
  const secret = fixture('encrypted-aes-128');
  const { password = '' } = secret;
  const document = engine.open(bytesSource(secret.make()), password);
  const plain = engine.open(bytesSource(fixture('structure').make()));
  const said: number[] = [];
  const groups = [[0, 1], [3], [2, 0]];
  const parts = engine.assembleEach(plain, groups, (share) => said.push(share));
  expect(parts).toHaveLength(3);
  for (const [at, part] of parts.entries()) {
    const picks = (groups[at] ?? []).map((page) => ({ document: plain, page }));
    const alone = engine.save(engine.assemble(picks), { protectLike: plain });
    expect(await part.bytes()).toEqual(await alone.bytes());
  }
  expect(said).toEqual([1 / 3, 2 / 3, 1]);

  const [locked] = engine.assembleEach(document, [[0]]);
  const pdf = mupdf.Document.openDocument((await locked?.bytes()) ?? '', 'application/pdf');
  expect(pdf.needsPassword()).toBe(true);
  expect(pdf.authenticatePassword(password)).not.toBe(0);
});

test('thousands of files say how far they are a hundred times at most', () => {
  const document = engine.open(bytesSource(fixture('structure').make()));
  let said = 0;
  engine.assembleEach(
    document,
    Array.from({ length: 1000 }, () => [0]),
    () => said++,
  );
  expect(said).toBe(100);
});
