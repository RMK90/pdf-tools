import { bytesSource, createMupdfEngine, protectionOptions } from '@pdf-tools/pdf-core/node';
import * as mupdf from 'mupdf';
import { beforeAll, describe, expect, test } from 'vitest';
import { AWKWARD_PASSWORD, fixture } from '../../../fixtures/index.ts';
import { snapshotPdf, type PdfSnapshot } from '../src/index.ts';

/**
 * Correct behaviour that was missing at some point. A gap that is still open is "test.fails": it is
 * expected to fail, and reports a failure once the behaviour is right. Then change it to "test".
 */

describe('merge keeps what surrounds the pages', () => {
  const before = 3;
  const structure = snapshotPdf(fixture('structure').make());
  const forms = snapshotPdf(fixture('forms').make());
  let merged: PdfSnapshot;

  // Three plain pages come first, so that every page number has to move.
  beforeAll(async () => {
    const engine = createMupdfEngine();
    const ids = ['plain', 'structure', 'forms'].map((name) =>
      engine.open(bytesSource(fixture(name).make())),
    );
    merged = snapshotPdf(new Uint8Array(await engine.save(engine.merge(ids)).arrayBuffer()));
  });

  test('the pages themselves are there', () => {
    expect(merged.pages).toHaveLength(before + structure.pages.length + forms.pages.length);
    expect(merged.pages[before]?.text).toBe(structure.pages[0]?.text);
  });

  test('bookmarks, pointing at the moved pages', () => {
    const moved = (items: PdfSnapshot['outline']): PdfSnapshot['outline'] =>
      items.map(({ title, page, children }) => ({
        title,
        page: page === null ? null : page + before,
        children: moved(children),
      }));
    expect(merged.outline).toEqual(moved(structure.outline));
  });

  test('links', () => {
    expect(merged.pages[before]?.links).toEqual(structure.pages[0]?.links);
  });

  test('annotations', () => {
    expect(merged.pages[before + 1]?.annotations).toEqual(structure.pages[1]?.annotations);
  });

  test('form fields', () => {
    expect(merged.fields).toEqual(forms.fields);
  });
});

describe('results are protected with any password (closed in S09, D-043)', () => {
  const lock = (password: string) => {
    const document = mupdf.Document.openDocument(fixture('plain').make(), 'application/pdf');
    // The engine takes its options as one string: the value is quoted, so a comma cannot end it.
    const saved = document.asPDF()?.saveToBuffer(protectionOptions(password));
    return new Uint8Array(saved?.asUint8Array() ?? []);
  };
  const opens = (password: string) => snapshotPdf(lock(password), password).pages.length === 3;

  test('a simple password', () => {
    expect(opens('secret')).toBe(true);
  });

  test('a password with a comma', () => {
    expect(opens('one,two')).toBe(true);
  });

  test('a password with commas, quotes and Arabic', () => {
    expect(opens(AWKWARD_PASSWORD)).toBe(true);
  });

  test('a password with a backslash and a quote at its end', () => {
    expect(opens('x\\y"')).toBe(true);
  });
});
