import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { brokenArabicPdf, brokenKind } from '../../../../fixtures/broken-arabic.ts';
import { drawnPdf } from '../../../../fixtures/redact.ts';
import { wordsOf } from './words.ts';

test('a word is where the page shows it, whichever way it is turned', () => {
  const words = [
    'BT /F 11 Tf 1 0 0 1 100 700 Tm (Straight) Tj ET',
    'BT /F 11 Tf 0 1 -1 0 300 400 Tm (Upwards) Tj ET',
    'BT /F 11 Tf 0 -1 1 0 400 400 Tm (Downwards) Tj ET',
  ].join(' ');
  const document = mupdf.Document.openDocument(drawnPdf(words), 'application/pdf');
  const [page = []] = wordsOf(document, () => undefined);
  const boxOf = (text: string) => page.find((word) => word.text === text)?.box;
  const points = (box: ReturnType<typeof boxOf>) =>
    box && [box.x * 595, box.y * 842, box.width * 595, box.height * 842].map(Math.round);
  const [x, y, width, height] = points(boxOf('Straight')) ?? [];
  expect([x, (y ?? 0) > 128 && (y ?? 0) < 142, (width ?? 0) > 35, (height ?? 0) < 20]).toEqual([
    100,
    true,
    true,
    true,
  ]);
  // From 400 points above the bottom, up and down.
  const up = points(boxOf('Upwards')) ?? [];
  expect(up[0]).toBeGreaterThan(285);
  expect((up[0] ?? 0) + (up[2] ?? 0)).toBeLessThan(306);
  expect((up[1] ?? 0) + (up[3] ?? 0)).toBe(442);
  const down = points(boxOf('Downwards')) ?? [];
  expect(down[1]).toBe(442);
  expect(down[2]).toBeLessThan(20);
});

test('a label for copying is left aside, since a redacted page has none any more', () => {
  const file = brokenArabicPdf(brokenKind('printed-dots'));
  const plain = mupdf.Document.openDocument(file, 'application/pdf').asPDF();
  const contents = plain?.findPage(0).get('Contents');
  const labels = /\/Span <<.*?>>> BDC/g;
  const content = contents?.readStream().asString() ?? '';
  expect(content.match(labels)?.length).toBeGreaterThan(20);
  contents?.writeStream(content.replace(labels, '/Span BMC'));
  const wordsIn = (document: mupdf.Document) =>
    wordsOf(document, () => undefined).flatMap((page) => page.map(({ key }) => key));
  if (!plain) throw new Error('Not a PDF');
  expect(wordsIn(mupdf.Document.openDocument(file, 'application/pdf'))).toEqual(wordsIn(plain));
});
