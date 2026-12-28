import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { propertiesPdf } from '../../../fixtures/properties.ts';
import { bytesSource } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';

const engine = createMupdfEngine();
const open = (name: string) => engine.open(bytesSource(fixture(name).make()));
const savedBytes = async (id: number) => new Uint8Array(await engine.save(id).arrayBuffer());

/** Everything in a file, unpacked, so that nothing left behind goes unseen. */
function everything(bytes: Uint8Array): string {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const parts: string[] = [];
  /** Strings may be written in several ways, so each is read. */
  const read = (object: mupdf.PDFObject) => {
    if (object.isString()) parts.push(object.asString());
    else if (object.isDictionary() || object.isArray()) {
      object.forEach((value, key) => {
        parts.push(String(key));
        if (!value.isIndirect()) read(value);
      });
    }
  };
  read(pdf.getTrailer());
  for (let at = 1; at < pdf.countObjects(); at++) {
    const object = pdf.newIndirect(at);
    read(object.resolve());
    if (object.isStream()) parts.push(object.readStream().asString());
  }
  return parts.join('\n');
}

describe('properties of a document', () => {
  test('are read from the file', () => {
    expect(engine.properties(open('properties'))).toEqual({
      title: 'Quarterly report',
      author: 'Ann Example',
      // Only the XML part has one.
      subject: 'A description',
      keywords: 'one, two',
    });
  });

  test('come from the XML part where the short list has none', () => {
    expect(engine.properties(open('properties-xmp'))).toEqual({
      title: 'Ideas & plans',
      author: 'Ann Example, Bo Example',
      subject: 'A description',
      keywords: 'alpha, beta',
    });
  });

  test('are changed, in any script, and empty ones are gone', async () => {
    const id = engine.setProperties(open('properties'), {
      title: 'تقرير',
      author: '',
      subject: 'S',
      keywords: '',
    });
    const bytes = await savedBytes(id);
    expect(engine.properties(engine.open(bytesSource(bytes)))).toEqual({
      title: 'تقرير',
      author: '',
      subject: 'S',
      keywords: '',
    });
    // The XML part said the old things, and many programs believe it first.
    expect(everything(bytes)).not.toMatch(/Ann Example|Ideas/);
    // Not asked to go.
    expect(everything(bytes)).toContain('Example Writer');
  });

  test('all removed, nothing of them is left anywhere in the file', async () => {
    const words =
      /Quarterly|Ann Example|one, two|Example Writer|xmpmeta|CreationDate|Camera 7|PieceInfo/g;
    const before = everything(fixture('properties').make());
    expect(new Set(before.match(words)).size).toBe(8);
    const id = engine.setProperties(open('properties'), 'remove');
    expect(everything(await savedBytes(id))).not.toMatch(words);
    expect(engine.pageCount(id)).toBe(1);
  });

  // Many programs write the table of places and most objects compressed. There the engine loses the
  // first change of the list that leads to the properties.
  describe.each(['list', 'xmp'] as const)(
    'in a file with a compressed table, from the %s',
    (kind) => {
      const words =
        /Quarterly|Ann Example|one, two|Example Writer|xmpmeta|CreationDate|Camera 7|PieceInfo/g;
      const openPacked = () => engine.open(bytesSource(propertiesPdf(kind, { isPacked: true })));

      test('all removed, nothing of them is left', async () => {
        expect(everything(propertiesPdf(kind, { isPacked: true }))).toMatch(words);
        const bytes = await savedBytes(engine.setProperties(openPacked(), 'remove'));
        expect(everything(bytes)).not.toMatch(words);
      });

      test('new ones are written', async () => {
        const wanted = { title: 'New', author: 'Cy', subject: '', keywords: '' };
        const bytes = await savedBytes(engine.setProperties(openPacked(), wanted));
        expect(engine.properties(engine.open(bytesSource(bytes)))).toEqual(wanted);
      });

      test('compressing removes them too, when asked', async () => {
        const { file } = engine.compress(openPacked(), { preset: 'balanced', stripMetadata: true });
        const bytes = new Uint8Array(await file.arrayBuffer());
        const nothing = { title: '', author: '', subject: '', keywords: '' };
        expect(engine.properties(engine.open(bytesSource(bytes)))).toEqual(nothing);
      });
    },
  );
});
