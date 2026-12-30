import * as mupdf from 'mupdf';
import { describe, expect, it } from 'vitest';
import { harderCases, hiddenCases, innocentCases } from '../../../../fixtures/hidden.ts';
import { propertiesPdf } from '../../../../fixtures/properties.ts';
import { photoJpeg } from '../../../../fixtures/pictures.ts';
import { writeProperties } from '../properties.ts';
import { protectionOptions } from '../protection.ts';
import { hasCameraNotes, lookAgain, type Trace } from './index.ts';

const all: readonly Trace[] = [
  'properties',
  'private-notes',
  'thumbnails',
  'attachments',
  'scripts',
  'launch',
  'submit',
  'web-links',
  'comments',
  'answers',
  'hidden-layers',
  'versions',
  'password',
];

/** What is in each file of the study. The others hide words that no entry gives away. */
const inFile: Readonly<Record<string, Trace>> = {
  properties: 'properties',
  xmp: 'properties',
  comment: 'comments',
  'hidden-layer': 'hidden-layers',
  attachment: 'attachments',
  'script-on-open': 'scripts',
  launch: 'launch',
  submit: 'submit',
  'web-link': 'web-links',
  'filled-field': 'answers',
  thumbnail: 'thumbnails',
  'earlier-version': 'versions',
  'private-notes': 'private-notes',
  'attachment-as-comment': 'attachments',
  'bytes-after-the-end': 'versions',
  'text-under-comment': 'comments',
};

/** Saved by the engine, as every result is. */
function saved(
  file: Uint8Array,
  options: string,
  change?: (document: mupdf.PDFDocument) => void,
): Uint8Array {
  const document = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  if (document === null) throw new Error('Not a PDF');
  change?.(document);
  return document.saveToBuffer(options).asUint8Array().slice();
}

describe('looking again at a finished file', () => {
  for (const { name, make } of [...hiddenCases, ...harderCases, ...innocentCases]) {
    const expected = name in inFile ? [inFile[name]] : [];
    it.each([false, true])(`finds what is in "${name}", packed: %s`, async (packed) => {
      expect(await lookAgain(make(packed), undefined, { without: all })).toEqual(expected);
    });
  }

  it('reads files that the engine packed and locked', async () => {
    for (const options of ['', 'garbage,compress,objstms'])
      for (const password of ['secret', 'كلمة سرّ 🔐', undefined]) {
        const file = saved(propertiesPdf('list'), `${options},${protectionOptions(password)}`);
        const left = await lookAgain(file, password, { without: all });
        const lock = password === undefined ? [] : ['password'];
        expect(left).toEqual(['properties', 'private-notes', ...lock]);
      }
  });

  it('does not say that a file is fine when it cannot read it', async () => {
    const file = saved(propertiesPdf('list'), `objstms,${protectionOptions('secret')}`);
    expect(await lookAgain(file, 'other', { without: all })).toEqual(['unreadable']);
    expect(await lookAgain(file.slice(0, 300), 'secret', { without: all })).toEqual(['unreadable']);
  });

  describe('compares what a file says about itself', () => {
    const says = {
      title: 'Zoë – “12 €”',
      author: 'محمد بن علي',
      subject: 'a (b) \\ c',
      keywords: '',
    };
    // A test for each kind of file: all in one ran out of time on a busy computer.
    for (const kind of ['list', 'xmp'] as const)
      for (const password of [undefined, 'secret'])
        it.each([false, true])(
          `${kind}, password: ${String(password)}, packed: %s`,
          async (isPacked) => {
            const options = `garbage,${protectionOptions(password)}`;
            const file = propertiesPdf(kind, { isPacked });
            const right = saved(file, options, (one) => {
              writeProperties(one, says);
            });
            expect(await lookAgain(right, password, { says })).toEqual([]);
            expect(await lookAgain(saved(file, options), password, { says })).toEqual(['says']);
            expect(await lookAgain(right, password, { says: { ...says, title: 'x' } })).toEqual([
              'says',
            ]);
          },
        );
  });

  it('counts pages that nothing leads to', async () => {
    const file = saved(propertiesPdf('list'), '', (document) => {
      document.addObject({ Type: document.newName('Page') });
    });
    expect(await lookAgain(file, undefined, { pages: 2 })).toEqual([]);
    expect(await lookAgain(file, undefined, { pages: 1 })).toEqual(['pages']);
  });

  it('finds what a camera wrote', () => {
    const plain = photoJpeg({});
    const exif = Buffer.from('Exif\0\0place', 'latin1');
    const block = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif]);
    const withNotes = Buffer.concat([plain.subarray(0, 2), block, plain.subarray(2)]);
    expect(hasCameraNotes(plain)).toBe(false);
    expect(hasCameraNotes(withNotes)).toBe(true);
  });
});
