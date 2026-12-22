import * as mupdf from 'mupdf';
import { describe, expect, test, vi } from 'vitest';
import { damage } from './damaged.ts';
import { encryptedPdf, type EncryptionMethod } from './encrypted.ts';
import { formPdf } from './forms.ts';
import { geometryPdf } from './geometry.ts';
import { cmykJpeg, greyJpeg, imagesPdf, pngWithAlpha, scannedPdf, scannedText } from './images.ts';
import { fixtures } from './index.ts';
import { structurePdf } from './structure.ts';

// Files of photographs of several MB take seconds to make and compress on a slow CI runner.
vi.setConfig({ testTimeout: 30_000 });

function open(bytes: Uint8Array): mupdf.PDFDocument {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
const textOf = (pdf: mupdf.PDFDocument, page = 0) =>
  pdf.loadPage(page).toStructuredText('').asText();

test.each(fixtures.map((fixture) => [fixture.name, fixture] as const))(
  '%s: the same bytes every time',
  (_name, { make }) => {
    expect(Buffer.compare(make(), make())).toBe(0);
  },
);

test('names are unique', () => {
  const names = fixtures.map(({ name }) => name);
  expect(new Set(names).size).toBe(names.length);
});

describe('encrypted', () => {
  const methods: [EncryptionMethod, string][] = [
    ['rc4-40', 'Standard V1 R2 40-bit RC4'],
    ['rc4-128', 'Standard V2 R3 128-bit RC4'],
    ['aes-128', 'Standard V4 R4 128-bit AES'],
    ['aes-256', 'Standard V5 R6 256-bit AES'],
  ];

  test.each(methods)('%s: opens with either password and with no other', (method, reported) => {
    const pdf = open(encryptedPdf({ method, user: 'user', owner: 'owner' }));
    expect(pdf.needsPassword()).toBe(true);
    expect(pdf.authenticatePassword('wrong')).toBe(0);
    expect(pdf.authenticatePassword('owner')).toBe(4);
    expect(pdf.authenticatePassword('user')).toBe(2);
    expect(pdf.getMetaData('encryption')).toBe(reported);
    expect(textOf(pdf)).toContain('Secret page 1');
    expect(pdf.getMetaData('info:Title')).toBe('Encrypted عنوان');
    expect(pdf.wasRepaired()).toBe(false);
  });

  test.each(methods)('%s: an owner password alone only limits what is allowed', (method) => {
    const pdf = open(encryptedPdf({ method, user: '', owner: 'owner', allow: ['print'] }));
    expect(pdf.needsPassword()).toBe(false);
    const allowed = (['print', 'copy', 'edit', 'annotate'] as const).map((name) =>
      pdf.hasPermission(name),
    );
    expect(allowed).toEqual([true, false, false, false]);
  });

  test('a password can hold separators, quotes, spaces and Arabic', () => {
    const user = 'a,b;c="d" \\ كلمة';
    const pdf = open(encryptedPdf({ method: 'aes-256', user, owner: 'owner' }));
    expect(pdf.authenticatePassword(user)).toBe(2);
  });
});

test.each(['truncated', 'broken-xref', 'missing-trailer', 'garbage-prefix'] as const)(
  'damaged, %s: not a valid file, but the pages are still there',
  (kind) => {
    const pdf = open(damage(kind));
    expect(pdf.countPages()).toBeGreaterThan(0);
    expect(textOf(pdf)).toContain('Damaged page 1');
    // A prefix before the header is common enough for readers to accept it as it is.
    if (kind !== 'garbage-prefix') expect(pdf.wasRepaired()).toBe(true);
  },
);

test('damaged, truncated-in-dictionary: the engine gives up', () => {
  expect(() => open(damage('truncated-in-dictionary'))).toThrow();
});

test('forms: a field of every type', () => {
  const widgets = open(formPdf()).loadPage(0).getWidgets();
  expect(widgets.map((widget) => [widget.getName(), widget.getFieldType()])).toEqual([
    ['name', 'text'],
    ['الاسم', 'text'],
    ['agree', 'checkbox'],
    ['size', 'radiobutton'],
    ['size', 'radiobutton'],
    ['country', 'combobox'],
    ['colours', 'listbox'],
    ['signature', 'signature'],
  ]);
});

test('structure: bookmarks, links, labels, attachments, annotations', () => {
  const pdf = open(structurePdf());
  expect(pdf.loadOutline()).toMatchObject([
    {
      title: 'Chapter 1',
      page: 0,
      down: [{ title: 'Section 1.1', page: 1, down: [{ title: 'Detail 1.1.1', page: 2 }] }],
    },
    { title: 'الفصل الثاني', page: 3 },
  ]);
  const links = pdf.loadPage(0).getLinks();
  expect(links.map((link) => link.isExternal())).toEqual([false, false, true]);
  expect(links.slice(0, 2).map((link) => pdf.resolveLink(link))).toEqual([2, 3]);
  expect([0, 1, 2, 3].map((page) => pdf.loadPage(page).getLabel())).toEqual(['i', 'ii', '1', '2']);
  expect(Object.keys(pdf.getEmbeddedFiles())).toEqual(['notes.txt']);
  const types = pdf
    .loadPage(1)
    .getAnnotations()
    .map((annotation) => annotation.getType());
  expect(types).toEqual(['Text', 'Highlight', 'Square', 'FreeText', 'Ink']);
});

test('geometry: sizes, rotations and boxes as a reader sees them', () => {
  const pdf = open(geometryPdf());
  const sizes = Array.from({ length: pdf.countPages() }, (_, page) => {
    const [x0, y0, x1, y1] = pdf.loadPage(page).getBounds();
    return [x1 - x0, y1 - y0];
  });
  expect(sizes).toEqual([
    [595, 842],
    [792, 612],
    [420, 595],
    [842, 595],
    [595, 842],
    [842, 595],
    [200, 300],
    [300, 400],
  ]);
});

test('images: files that decode to the expected kind', () => {
  const [grey, cmyk, png] = [greyJpeg(), cmykJpeg(), pngWithAlpha()].map(
    (bytes) => new mupdf.Image(bytes),
  );
  expect(grey?.getColorSpace()?.isGray()).toBe(true);
  expect(cmyk?.getColorSpace()?.isCMYK()).toBe(true);
  expect(png?.toPixmap().getAlpha()).toBe(1);
});

test('images: every image on the page is drawn', () => {
  const pixmap = open(imagesPdf())
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false);
  const colourAt = (x: number, y: number) =>
    [...pixmap.getPixels().slice(y * pixmap.getStride() + x * 3)].slice(0, 3);
  // The centre of each image, from the top of the page down.
  for (const y of [120, 280, 440, 600]) expect(colourAt(150, y)).not.toEqual([255, 255, 255]);
});

test('scanned: pages without a text layer, whose text is known', () => {
  const pdf = open(scannedPdf(2));
  expect(pdf.countPages()).toBe(2);
  expect(textOf(pdf).trim()).toBe('');
  expect(scannedText(2)).toContain('Scan page 2 line 1');
  const pixmap = pdf
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceGray, false);
  const dark = pixmap.getPixels().filter((value) => value < 128).length;
  expect(dark).toBeGreaterThan(500);
});

test('text: each has its source as ground truth', () => {
  const withText = fixtures.filter(({ text }) => text !== undefined).map(({ name }) => name);
  expect(withText).toEqual(
    expect.arrayContaining([
      'text-arabic',
      'text-mixed',
      'text-arabic-digits',
      'text-diacritics',
      'scanned',
    ]),
  );
});
