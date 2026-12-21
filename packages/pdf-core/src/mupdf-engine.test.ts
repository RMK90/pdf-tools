import * as mupdf from 'mupdf';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { collect, generatePdf } from '../../../fixtures/pdf.ts';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, type DocumentId, type Engine } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

const makePdf = (pages: number, label: string) =>
  collect(generatePdf({ kind: 'mixed', pages, bytes: 40_000, label }));

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});
afterEach(() => {
  engine.closeAll();
});

const open = (bytes: Uint8Array<ArrayBuffer>, password?: string) =>
  engine.open(bytesSource(bytes), password);

/** Reads a saved result with a fresh document, not with the state that wrote it. */
async function pageTexts(id: DocumentId): Promise<string[]> {
  const saved = mupdf.Document.openDocument(await engine.save(id).arrayBuffer(), 'application/pdf');
  return Array.from({ length: saved.countPages() }, (_, index) =>
    saved.loadPage(index).toStructuredText('').asText(),
  );
}

test('counts pages', () => {
  expect(engine.pageCount(open(makePdf(3, 'A')))).toBe(3);
});

test('renders a page as opaque RGBA pixels at the given scale', () => {
  const { width, height, pixels } = engine.renderPage(open(makePdf(1, 'A')), 0, 0.5);
  expect([width, height]).toEqual([306, 396]);
  expect(pixels).toHaveLength(306 * 396 * 4);
  const isPainted = (at: number) => (pixels[at * 4] ?? 255) < 128;
  const all = Array.from({ length: width * height }, (_, at) => at);
  expect(all.some(isPainted)).toBe(true);
  expect(all.every((at) => pixels[at * 4 + 3] === 255)).toBe(true);
  expect([...pixels.slice(0, 4)]).toEqual([255, 255, 255, 255]);
});

test('merges pages of all files in the given order', async () => {
  const merged = engine.merge([open(makePdf(2, 'Second')), open(makePdf(1, 'First'))]);
  expect(engine.pageCount(merged)).toBe(3);
  const texts = await pageTexts(merged);
  expect(texts.map((text) => text.split(' line ')[0])).toEqual([
    'Second page 1',
    'Second page 2',
    'First page 1',
  ]);
});

test('a merge leaves its sources usable, and does not need them afterwards', async () => {
  const [a, b] = [open(makePdf(1, 'A')), open(makePdf(1, 'B'))];
  const merged = engine.merge([a, b]);
  expect(engine.pageCount(a)).toBe(1);
  engine.close(a);
  engine.close(b);
  expect(await pageTexts(merged)).toHaveLength(2);
});

test('saves a PDF', async () => {
  const blob = engine.save(open(makePdf(1, 'A')));
  expect(blob.type).toBe('application/pdf');
  expect(await blob.slice(0, 5).text()).toBe('%PDF-');
});

describe('errors carry a code and nothing about the document', () => {
  const codeOf = (action: () => unknown): unknown => {
    try {
      action();
    } catch (error) {
      return error;
    }
    return undefined;
  };

  test('a file that is not a PDF', () => {
    const text = new TextEncoder().encode('Quarterly report');
    expect(codeOf(() => open(text))).toMatchObject({
      code: 'unsupported-file',
      message: 'unsupported-file',
    });
  });

  test('a PDF that is damaged beyond repair', () => {
    const broken = fixture('damaged-truncated-in-dictionary').make();
    expect(codeOf(() => open(broken))).toMatchObject({ code: 'corrupt', message: 'corrupt' });
  });

  test('a missing or wrong password', () => {
    const doc = mupdf.Document.openDocument(makePdf(1, 'A'), 'application/pdf').asPDF();
    const locked = new Uint8Array(
      doc?.saveToBuffer('encrypt=aes-256,user-password=right').asUint8Array() ?? [],
    );
    expect(codeOf(() => open(locked))).toMatchObject({ code: 'encrypted-needs-password' });
    expect(codeOf(() => open(locked, 'wrong'))).toMatchObject({ code: 'encrypted-needs-password' });
    expect(engine.pageCount(open(locked, 'right'))).toBe(1);
  });

  test('a document that was closed', () => {
    const id = open(makePdf(1, 'A'));
    engine.close(id);
    expect(codeOf(() => engine.pageCount(id))).toMatchObject({ code: 'engine-failure' });
  });
});

test('reports the size of its memory', () => {
  expect(engine.memoryBytes()).toBeGreaterThan(1_000_000);
});

test('extracts the text of a page', () => {
  const id = open(makePdf(2, 'A'));
  expect(engine.extractText(id, 1)).toContain('A page 2 line 1: synthetic text');
});

describe('files that open freely but limit what may be done', () => {
  const restricted = () => fixture('encrypted-owner-only').make();

  test('are marked until their password is given', () => {
    expect(engine.isRestricted(open(restricted()))).toBe(true);
    expect(engine.isRestricted(open(restricted(), 'owner'))).toBe(false);
    expect(engine.isRestricted(open(makePdf(1, 'A')))).toBe(false);
  });

  test('do not open with a wrong password', () => {
    expect(() => open(restricted(), 'wrong')).toThrow('encrypted-needs-password');
  });

  test('a file that needs a password to open is not marked once it is given', () => {
    const { make, password } = fixture('encrypted-aes-128');
    expect(engine.isRestricted(open(make(), password))).toBe(false);
  });
});

test('renders a page to fit a square, whatever its size', () => {
  const id = open(fixture('geometry').make());
  const sizes = [0, 1].map((page) => {
    const { width, height } = engine.renderPage(id, page, { fit: 100 });
    return [width, height];
  });
  expect(sizes).toEqual([
    [71, 100],
    [100, 78],
  ]);
});
