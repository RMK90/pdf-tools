import * as mupdf from 'mupdf';
import { beforeEach, describe, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, type Engine, type MergeOptions } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});

type Pdf = mupdf.PDFDocument;

/** Merges fixtures, saves, and reads the result with a fresh document. */
async function merge(names: readonly string[], options?: MergeOptions) {
  const ids = names.map((name) => {
    const { make, password } = fixture(name);
    return engine.open(bytesSource(make()), password);
  });
  const saved = await engine.save(engine.merge(ids, options)).arrayBuffer();
  const pdf = mupdf.Document.openDocument(saved, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return { pdf, bytes: new Uint8Array(saved) };
}

const root = (pdf: Pdf) => pdf.getTrailer().get('Root');
const pagesOf = (pdf: Pdf) => Array.from({ length: pdf.countPages() }, (_, page) => page);
const linkTargets = (pdf: Pdf, page: number) =>
  pdf
    .loadPage(page)
    .getLinks()
    .map((link) => (link.isExternal() ? link.getURI() : pdf.resolveLink(link)));
const fieldNames = (pdf: Pdf) =>
  pagesOf(pdf).flatMap((page) =>
    pdf
      .loadPage(page)
      .getWidgets()
      .map((widget) => widget.getName()),
  );
const titles = (pdf: Pdf) => {
  type Item = { title: string | undefined; page: number | undefined; down?: Item[] };
  const list = (items: Item[]): unknown[] =>
    items.map(({ title, page, down }) => [title, page, ...(down ? [list(down)] : [])]);
  return list((pdf.loadOutline() ?? []) as Item[]);
};

describe('links', () => {
  test('lead to the same pages as before, in their new place', async () => {
    const { pdf } = await merge(['plain', 'structure']);
    expect(linkTargets(pdf, 3)).toEqual([5, 6, 'https://example.com/']);
  });

  test('of every kind work when two files use the same names', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    expect(linkTargets(pdf, 0).slice(0, 3)).toEqual([1, 0, 1]);
    expect(linkTargets(pdf, 2).slice(0, 3)).toEqual([3, 2, 3]);
  });

  test('without a target in their own file do not lead into another file', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    expect(linkTargets(pdf, 0)).toHaveLength(5);
    expect(linkTargets(pdf, 0)[3]).toBe(1);
    const targets = linkTargets(pdf, 2);
    expect(targets.at(-1)).toBe('https://example.com/');
    expect(
      targets.slice(3, -1).filter((target) => typeof target === 'number' && target >= 0),
    ).toEqual([]);
  });

  test('the first file keeps the names of its destinations', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    const names: string[] = [];
    root(pdf)
      .get('Names', 'Dests', 'Names')
      .forEach((item, index) => {
        if (Number(index) % 2 === 0) names.push(item.asString());
      });
    expect(names).toEqual(
      expect.arrayContaining(['chapter', 'chapter_2', 'old', 'old_2', 'nowhere']),
    );
    expect(names).toHaveLength(5);
  });
});

describe('bookmarks', () => {
  const structure = (from: number) => [
    ['Chapter 1', from, [['Section 1.1', from + 1, [['Detail 1.1.1', from + 2]]]]],
    ['الفصل الثاني', from + 3],
  ];

  test('are kept one after the other by default', async () => {
    const { pdf } = await merge(['structure', 'plain', 'structure']);
    expect(titles(pdf)).toEqual([...structure(0), ...structure(7)]);
  });

  test('can stand below one entry per file, also for files without any', async () => {
    const { pdf } = await merge(['structure', 'plain'], {
      outline: 'nest',
      titles: ['one', 'ملف'],
    });
    expect(titles(pdf)).toEqual([
      ['one', 0, structure(0)],
      ['ملف', 4],
    ]);
  });

  test('can be left out', async () => {
    const { pdf } = await merge(['structure', 'structure'], { outline: 'none' });
    expect(pdf.loadOutline()).toBeNull();
  });

  test('keep colour, style, position and whether they are closed', async () => {
    const { pdf } = await merge(['plain', 'collision-first', 'structure']);
    const outlines = root(pdf).get('Outlines');
    const first = outlines.get('First');
    expect(first.get('C').toString(true)).toBe('[1 0 0]');
    expect(first.get('F').asNumber()).toBe(2);
    expect(first.get('Count').asNumber()).toBe(-1);
    expect(first.get('A', 'D', 1).asName()).toBe('XYZ');
    // One closed entry, and four that show.
    expect(outlines.get('Count').asNumber()).toBe(5);
    expect(titles(pdf)[0]).toEqual(['Start of the first file', 3, [['Chapter', 4]]]);
  });
});

describe('form fields', () => {
  test('a name that is taken gets the next free number', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    expect(fieldNames(pdf)).toEqual([
      ...['name', 'address.city', 'signature'],
      // "name_2" belongs to another field of the second file, so "name" cannot become that.
      ...['name_3', 'name_2', 'address_2.city', 'signature_2'],
    ]);
  });

  test('each keeps its own value', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    const values = [0, 2].map((page) => pdf.findPage(page).get('Annots', 0, 'V').asString());
    expect(values).toEqual(['Value of the first file', 'Value of the second file']);
  });

  test('the same file twice gives two independent sets', async () => {
    const { pdf } = await merge(['forms', 'forms']);
    const names = fieldNames(pdf);
    expect(names.slice(0, 2)).toEqual(['name', 'الاسم']);
    expect(names.slice(8, 10)).toEqual(['name_2', 'الاسم_2']);
  });

  test('defaults and fonts of each form stay with its fields', async () => {
    const { pdf } = await merge(['collision-first', 'collision-second']);
    const form = root(pdf).get('AcroForm');
    const fonts = form.get('DR', 'Font');
    expect(fonts.get('F1', 'BaseFont').asName()).toBe('Helvetica');
    expect(fonts.get('F1_2', 'BaseFont').asName()).toBe('Times-Roman');
    const look = (field: number) => [
      form.get('Fields', field, 'DA').asString(),
      form.get('Fields', field, 'Q').asNumber(),
    ];
    expect(look(0)).toEqual(['/F1 12 Tf 0 g', 1]);
    expect(look(3)).toEqual(['/F1_2 12 Tf 0 g', 1]);
    expect(look(4)).toEqual(['0 g /F1_2 9 Tf', 1]);
  });

  test('a signature loses its value, because it no longer matches the file', async () => {
    const { pdf } = await merge(['collision-first', 'plain']);
    const signature = root(pdf).get('AcroForm', 'Fields', 2);
    expect(signature.get('FT').asName()).toBe('Sig');
    expect(signature.get('V').isNull()).toBe(true);
  });
});

test('annotations refer to their new page, and replies and popups to each other', async () => {
  const { pdf } = await merge(['plain', 'collision-first']);
  const page = pdf.findPage(3);
  const annotations: mupdf.PDFObject[] = [];
  page.get('Annots').forEach((annotation) => annotations.push(annotation));
  const pages = annotations.map((item) => item.get('P')).filter((item) => !item.isNull());
  expect(new Set(pages.map((item) => item.asIndirect()))).toEqual(new Set([page.asIndirect()]));

  const note = annotations.find((item) => item.get('Subtype').asName() === 'Text');
  expect(note?.get('Popup', 'Parent').asIndirect()).toBe(note?.asIndirect());
});

test('nothing of the source files comes along unasked', async () => {
  const { pdf, bytes } = await merge(['collision-first', 'collision-second']);
  // Two page trees would mean that a reference has pulled in a whole source file.
  expect(
    Buffer.from(bytes)
      .toString('latin1')
      .match(/\/Type\s*\/Pages\b/g),
  ).toHaveLength(1);
  expect(
    Buffer.from(bytes)
      .toString('latin1')
      .match(/\/Type\s*\/Page\b/g),
  ).toHaveLength(4);
  expect(pdf.getTrailer().get('Info').isNull()).toBe(true);
  expect(bytes.length).toBeLessThan(20_000);
});

describe('page labels', () => {
  const labels = (pdf: Pdf) => pagesOf(pdf).map((page) => pdf.loadPage(page).getLabel());

  test('stay with their pages, and files without any count from 1', async () => {
    const { pdf } = await merge(['plain', 'structure', 'collision-second']);
    expect(labels(pdf)).toEqual(['1', '2', '3', 'i', 'ii', '1', '2', 'B-5', 'B-6']);
  });

  test('are not invented when no file has any', async () => {
    const { pdf } = await merge(['plain', 'images']);
    expect(root(pdf).get('PageLabels').isNull()).toBe(true);
  });
});

test('protected files merge with their password into a file without one', async () => {
  const { pdf } = await merge(['encrypted-aes-256', 'encrypted-rc4-40', 'structure']);
  expect(pdf.needsPassword()).toBe(false);
  expect(pdf.countPages()).toBe(8);
  expect(pdf.loadPage(2).toStructuredText('').asText()).toContain('Secret page 1');
});

test('reports progress up to the end', () => {
  const id = engine.open(bytesSource(fixture('plain').make()));
  const shares: number[] = [];
  engine.merge([id, id], { outline: 'keep' }, (share) => shares.push(share));
  expect(shares.at(-1)).toBe(1);
  expect(shares).toEqual(shares.toSorted((a, b) => a - b));
  expect(shares.length).toBeGreaterThan(2);
});
