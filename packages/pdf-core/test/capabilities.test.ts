import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { collect, generatePdf } from '../../../fixtures/pdf.ts';

/**
 * What MuPDF can and cannot do for each Phase 1 tool. The matrix in docs/spikes/S03-mupdf.md
 * quotes these tests. A failure after an engine update means that the matrix has changed.
 */

type Pdf = mupdf.PDFDocument;

function parse(bytes: Uint8Array): Pdf {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
}
const sample = (pages = 3) =>
  parse(collect(generatePdf({ kind: 'mixed', pages, bytes: 60_000, label: 'Sample' })));
const reopen = (pdf: Pdf, options = '') => parse(pdf.saveToBuffer(options).asUint8Array().slice());
const textOf = (pdf: Pdf, page = 0) => pdf.loadPage(page).toStructuredText('').asText();
const firstLines = (pdf: Pdf) =>
  Array.from({ length: pdf.countPages() }, (_, page) => textOf(pdf, page).split(' line ')[0]);

function picture(width = 200, height = 100): mupdf.Pixmap {
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
  pixmap.clear(100);
  return pixmap;
}

/** Draws on top of a page without touching what is there. */
function stamp(pdf: Pdf, content: string, font: mupdf.PDFObject): void {
  const page = pdf.findPage(0);
  page.get('Resources', 'Font').put('Stamp', font);
  const contents = pdf.newArray();
  contents.push(page.get('Contents'));
  contents.push(pdf.addStream(content, {}));
  page.put('Contents', contents);
}

function withTextField(): Pdf {
  const pdf = sample(1);
  const field = pdf.addObject({ Rect: [100, 100, 300, 130], F: 4 });
  field.put('Type', pdf.newName('Annot'));
  field.put('Subtype', pdf.newName('Widget'));
  field.put('FT', pdf.newName('Tx'));
  field.put('T', pdf.newString('name'));
  field.put('DA', pdf.newString('/Helv 12 Tf 0 g'));
  const font = pdf.addSimpleFont(new mupdf.Font('Helvetica'));
  pdf.findPage(0).put('Annots', [field]);
  pdf
    .getTrailer()
    .get('Root')
    .put('AcroForm', { Fields: [field], DR: { Font: { Helv: font } } });
  return reopen(pdf);
}

function withLinkAndShape(): Pdf {
  const pdf = sample();
  const page = pdf.loadPage(0);
  page.createLink([10, 10, 50, 50], 'https://example.com');
  const shape = page.createAnnotation('Square');
  shape.setRect([60, 60, 90, 90]);
  shape.update();
  return reopen(pdf);
}

describe('page tools', () => {
  test('merge: copies pages, but drops links, annotations, form fields and bookmarks', () => {
    const source = withLinkAndShape();
    source.outlineIterator().insert({ title: 'Start', uri: '#page=1', open: true });
    const target = new mupdf.PDFDocument();
    target.graftPage(-1, source, 0);
    target.graftPage(-1, withTextField(), 0);
    const merged = reopen(target);
    expect(merged.countPages()).toBe(2);
    expect(merged.loadPage(0).getLinks()).toHaveLength(0);
    expect(merged.loadPage(0).getAnnotations()).toHaveLength(0);
    expect(merged.loadPage(1).getWidgets()).toHaveLength(0);
    expect(merged.loadOutline()).toBeNull();
  });

  test('merge: links and annotations can be copied separately', () => {
    const source = withLinkAndShape();
    const target = new mupdf.PDFDocument();
    const map = target.newGraftMap();
    map.graftPage(-1, source, 0);
    const copies = target.newArray();
    source
      .findPage(0)
      .get('Annots')
      .forEach((annotation) => {
        // A link back to the page would pull the whole source document along.
        annotation.delete('P');
        copies.push(map.graftObject(annotation));
      });
    target.findPage(0).put('Annots', copies);
    const page = reopen(target).loadPage(0);
    expect(page.getLinks()).toHaveLength(1);
    expect(page.getAnnotations()).toHaveLength(1);
  });

  test('split, extract-pages, delete-pages, reorder: rearrangePages', () => {
    const pdf = sample();
    pdf.rearrangePages([2, 0]);
    expect(firstLines(reopen(pdf, 'garbage'))).toEqual(['Sample page 3', 'Sample page 1']);
  });

  test('split, extract-pages, delete-pages, reorder: rearrangePages keeps annotations', () => {
    const pdf = withLinkAndShape();
    pdf.rearrangePages([1, 0]);
    const page = reopen(pdf).loadPage(1);
    expect([page.getLinks().length, page.getAnnotations().length]).toEqual([1, 1]);
  });

  test('split by bookmarks: loadOutline gives titles and page numbers', () => {
    const pdf = sample();
    pdf.outlineIterator().insert({ title: 'Third', uri: '#page=3', open: true });
    expect(reopen(pdf).loadOutline()).toMatchObject([{ title: 'Third', page: 2 }]);
  });

  test('rotate: Rotate entry of the page', () => {
    const pdf = sample();
    pdf.findPage(0).put('Rotate', 90);
    expect(reopen(pdf).loadPage(0).getBounds()).toEqual([0, 0, 792, 612]);
  });

  test('crop: setPageBox', () => {
    const pdf = sample();
    pdf.loadPage(0).setPageBox('CropBox', [50, 50, 300, 400]);
    expect(reopen(pdf).loadPage(0).getBounds()).toEqual([0, 0, 250, 350]);
  });
});

describe('images and size', () => {
  test('compress, compress-to-size: images can be replaced by smaller ones', () => {
    const pdf = parse(collect(generatePdf({ kind: 'images', pages: 1, bytes: 1_000_000 })));
    // Replacements are new objects, so the end is fixed before the first one is added.
    const end = pdf.countObjects();
    for (let id = 1; id < end; id++) {
      const old = pdf.newIndirect(id);
      if (!old.isStream() || String(old.get('Subtype')) !== '/Image') continue;
      const pixels = pdf.loadImage(old).toPixmap();
      const [width, height] = [pixels.getWidth(), pixels.getHeight()];
      const corners: mupdf.Point[] = [
        [0, 0],
        [width, 0],
        [width, height],
        [0, height],
      ];
      const smaller = pixels.warp(corners, width / 2, Math.ceil(height / 2)).asJPEG(40);
      const image = pdf.addImage(new mupdf.Image(smaller));
      old.writeRawStream(image.readRawStream());
      for (const key of ['Width', 'Height', 'Filter', 'ColorSpace', 'BitsPerComponent']) {
        old.put(key, image.get(key));
      }
    }
    expect(pdf.saveToBuffer('garbage=compact').getLength()).toBeLessThan(100_000);
  });

  test('images-to-pdf: reads JPEG and PNG', () => {
    const pdf = new mupdf.PDFDocument();
    for (const bytes of [picture().asJPEG(80), picture().asPNG()]) {
      const image = pdf.addImage(new mupdf.Image(bytes));
      const content = 'q 400 0 0 200 50 50 cm /Im Do Q';
      pdf.insertPage(-1, pdf.addPage([0, 0, 595, 842], 0, { XObject: { Im: image } }, content));
    }
    expect(reopen(pdf).countPages()).toBe(2);
  });

  test('images-to-pdf: does not read WebP, so the browser has to decode it', () => {
    const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
    expect(() => new mupdf.Image(new Uint8Array(webp))).toThrow(/unknown image file format/);
  });

  test('pdf-to-images: toPixmap, asPNG and asJPEG at a chosen resolution', () => {
    const scale = mupdf.Matrix.scale(300 / 72, 300 / 72);
    const pixmap = sample().loadPage(0).toPixmap(scale, mupdf.ColorSpace.DeviceRGB);
    expect([pixmap.getWidth(), pixmap.getHeight()]).toEqual([2550, 3300]);
    expect([...pixmap.asPNG().slice(1, 4)]).toEqual([...Buffer.from('PNG')]);
    expect([...pixmap.asJPEG(80).slice(0, 2)]).toEqual([0xff, 0xd8]);
  });

  test('resize-image: warp to exact pixels', () => {
    const smaller = picture().warp(
      [
        [0, 0],
        [200, 0],
        [200, 100],
        [0, 100],
      ],
      50,
      25,
    );
    expect([smaller.getWidth(), smaller.getHeight()]).toEqual([50, 25]);
  });
});

describe('protection and structure', () => {
  test('protect: AES-256 with permissions', () => {
    const pdf = reopen(sample(), 'encrypt=aes-256,user-password=u,owner-password=o,permissions=4');
    expect(pdf.needsPassword()).toBe(true);
    expect(pdf.authenticatePassword('wrong')).toBe(0);
    expect(pdf.authenticatePassword('u')).toBeGreaterThan(0);
    expect([pdf.hasPermission('print'), pdf.hasPermission('copy')]).toEqual([true, false]);
  });

  test('protect: a password must be quoted, or its commas are read as options', () => {
    const password = 'a,b "c" كلمة';
    const save = (value: string) => reopen(sample(), `encrypt=aes-256,user-password=${value}`);
    expect(() => save(password)).toThrow();
    const quoted = save(`"${password.replaceAll('"', '""')}"`);
    expect(quoted.authenticatePassword(password)).toBeGreaterThan(0);
  });

  test.each(['rc4-40', 'rc4-128', 'aes-128', 'aes-256'])('unlock: %s', (method) => {
    const locked = reopen(sample(), `encrypt=${method},user-password=u`);
    expect(locked.authenticatePassword('u')).toBeGreaterThan(0);
    const unlocked = reopen(locked, 'encrypt=none');
    expect(unlocked.needsPassword()).toBe(false);
    expect(unlocked.countPages()).toBe(3);
  });

  test('repair: rebuilds a file whose end is cut off', () => {
    const bytes = sample().saveToBuffer('').asUint8Array().slice();
    const damaged = parse(bytes.subarray(0, bytes.length - 300));
    expect(damaged.wasRepaired()).toBe(true);
    const repaired = reopen(damaged);
    expect(repaired.wasRepaired()).toBe(false);
    expect(firstLines(repaired)).toEqual(['Sample page 1', 'Sample page 2', 'Sample page 3']);
  });

  test('linearise: not supported', () => {
    expect(() => sample().saveToBuffer('linearize')).toThrow(/no longer supported/);
  });

  test('metadata: reads, writes and strips', () => {
    const pdf = sample();
    pdf.setMetaData('info:Title', 'عنوان');
    const saved = reopen(pdf);
    expect(saved.getMetaData('info:Title')).toBe('عنوان');
    saved.getTrailer().delete('Info');
    expect(reopen(saved, 'garbage').getMetaData('info:Title')).toBeUndefined();
  });
});

describe('content and forms', () => {
  test('watermark, page-numbers, header-footer: Latin text on top of a page', () => {
    const pdf = sample();
    const font = pdf.addSimpleFont(new mupdf.Font('Helvetica'));
    stamp(pdf, 'q BT /Stamp 40 Tf 100 100 Td (DRAFT) Tj ET Q', font);
    expect(textOf(reopen(pdf))).toContain('DRAFT');
  });

  test('fill-form, flatten: fills a text field, then turns it into page content', () => {
    const pdf = withTextField();
    const [field] = pdf.loadPage(0).getWidgets();
    field?.setTextValue('Filled in');
    field?.update();
    const filled = reopen(pdf);
    expect(filled.loadPage(0).getWidgets()[0]?.getValue()).toBe('Filled in');
    filled.bake(true, true);
    const flat = reopen(filled);
    expect(flat.loadPage(0).getWidgets()).toHaveLength(0);
    expect(textOf(flat)).toContain('Filled in');
  });

  test('sign: drawn strokes and images, then flattened', () => {
    const pdf = sample();
    const page = pdf.loadPage(0);
    const strokes = page.createAnnotation('Ink');
    strokes.setInkList([
      [
        [10, 10],
        [50, 60],
        [90, 20],
      ],
    ]);
    strokes.update();
    const image = page.createAnnotation('Stamp');
    image.setRect([100, 100, 200, 150]);
    image.setStampImage(new mupdf.Image(picture()));
    image.update();
    const signed = reopen(pdf);
    expect(signed.loadPage(0).getAnnotations()).toHaveLength(2);
    signed.bake();
    expect(reopen(signed).loadPage(0).getAnnotations()).toHaveLength(0);
  });
});
