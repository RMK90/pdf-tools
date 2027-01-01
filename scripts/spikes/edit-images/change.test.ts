import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { fitted, moved, removed, replaced, unitOf, write } from './change.ts';
import { isPaintedAt, lookAt, lookFor } from './look.ts';
import { walkPictures, type Drawn } from './pictures.ts';
import { ourPicture, OURS, saved } from './try.ts';

/** A page of 200 by 200 with a picture of 8 by 4 pixels, and another that the content draws as it says. */
function file(content: string, more: Record<string, string> = {}) {
  const document = new mupdf.PDFDocument();
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, 8, 4], false);
  pixmap.getPixels().fill(77).set([200, 10, 30, 9, 180, 40, 7]);
  const picture = document.addImage(new mupdf.Image(pixmap));
  const names = document.newDictionary();
  names.put('Im0', picture);
  for (const [name, inner] of Object.entries(more)) {
    const form = document.newDictionary();
    form.put('Type', document.newName('XObject'));
    form.put('Subtype', document.newName('Form'));
    form.put('BBox', [0, 0, 200, 200]);
    const own = document.newDictionary();
    own.put('Im0', picture);
    const resources = document.newDictionary();
    resources.put('XObject', own);
    form.put('Resources', resources);
    names.put(name, document.addStream(inner, form));
  }
  const resources = document.newDictionary();
  resources.put('XObject', names);
  for (let at = 0; at < 2; at++)
    document.insertPage(-1, document.addPage([0, 0, 200, 200], 0, resources, content));
  const again = new mupdf.PDFDocument(saved(document));
  const raw = pictures(again)[0]?.object?.readRawStream().asUint8Array().slice();
  if (raw === undefined) throw new Error('No picture');
  return { document: again, raw };
}
function pictures(document: mupdf.PDFDocument, at = 0): Drawn[] {
  const found: Drawn[] = [];
  walkPictures(document.findPage(at), { onPicture: (one) => found.push(one) });
  return found;
}

const LIMITED = '0.5 g 0 0 20 20 re f q 10 10 40 20 re W n q 40 0 0 20 10 10 cm /Im0 Do Q Q';

describe('a picture that moves', () => {
  test('takes its own limit with it, and nothing else', () => {
    const { document } = file(LIMITED);
    const before = lookAt(document, 0);
    const own = pictures(document);
    write(document, document.findPage(0), moved(own, [1, 0, 0, 1, 100, 50]));
    const after = lookAt(new mupdf.PDFDocument(saved(document)), 0);
    expect(isPaintedAt(before, [40, 0, 0, 20, 10, 10])).toBe(1);
    expect(isPaintedAt(after, [40, 0, 0, 20, 10, 10])).toBe(0);
    expect(isPaintedAt(after, [40, 0, 0, 20, 110, 60])).toBe(1);
    // In the middle of its new place, where its old limit would have cut it away.
    const at = (200 - 70) * 2 * after.stride + 130 * 2 * 3;
    expect(after.pixels[at]).toBeLessThan(200);
  });

  test('comes out of a form with the form, when that holds nothing else', () => {
    const { document } = file('q 2 0 0 2 0 0 cm /Fm0 Do Q', {
      Fm0: 'q 20 0 0 10 5 5 cm /Im0 Do Q',
    });
    const [own] = pictures(document);
    expect(own && unitOf(own).content.form).toBe(0);
    write(document, document.findPage(0), moved([own as Drawn], [1, 0, 0, 1, 30, 0]));
    const after = new mupdf.PDFDocument(saved(document));
    expect(isPaintedAt(lookAt(after, 0), [40, 0, 0, 20, 40, 10])).toBe(1);
    expect(isPaintedAt(lookAt(after, 1), [40, 0, 0, 20, 10, 10])).toBe(1);
  });

  test('leaves what stands beside it in a form, and the same form on other pages', () => {
    const { document } = file('/Fm0 Do', {
      Fm0: '1 0 0 rg 0 0 5 5 re f q 20 0 0 10 50 50 cm /Im0 Do Q',
    });
    const own = pictures(document);
    write(document, document.findPage(0), moved(own, [1, 0, 0, 1, 30, 0]));
    const after = new mupdf.PDFDocument(saved(document));
    expect(isPaintedAt(lookAt(after, 0), [20, 0, 0, 10, 80, 50])).toBe(1);
    expect(isPaintedAt(lookAt(after, 1), [20, 0, 0, 10, 50, 50])).toBe(1);
  });
});

describe('another picture in its place', () => {
  test('stands upright where the old one was drawn upside down', () => {
    const { document } = file('q 60 0 0 -40 10 100 cm /Im0 Do Q');
    const own = pictures(document);
    const { edits, at } = replaced(own, 'New', { area: [10, 60, 70, 100], turn: 0, ratio: 1.5 });
    expect(at).toEqual([60, 0, 0, 40, 10, 60]);
    write(document, document.findPage(0), edits, {
      pictures: new Map([['New', document.addImage(ourPicture())]]),
      drops: true,
    });
    const after = lookAt(new mupdf.PDFDocument(saved(document)), 0);
    expect(after.pictures).toHaveLength(1);
    expect(isPaintedAt(after, at, OURS)).toBe(1);
  });

  test('keeps its shape, in the middle, also on a page that is turned', () => {
    expect(fitted([0, 0, 100, 100], 0, 2)).toEqual([100, 0, 0, 50, 0, 25]);
    const turned = fitted([0, 0, 100, 100], 90, 2).map((one) => one + 0);
    expect(turned).toEqual([0, 100, -50, 0, 75, 0]);
  });
});

describe('a picture that is taken out', () => {
  test('is still in the file while a list names it, and gone when none does', async () => {
    const one = (drops: boolean, pages: readonly number[]) => {
      const { document, raw } = file('q 40 0 0 20 10 10 cm /Im0 Do Q');
      for (const at of pages)
        write(document, document.findPage(at), removed(pictures(document, at)), { drops });
      return lookFor(saved(document), raw, [8, 4]);
    };
    expect((await one(false, [0, 1])).bytes).toBe(true);
    expect((await one(true, [0])).bytes).toBe(true);
    expect(await one(true, [0, 1])).toEqual({ bytes: false, alike: 0, holders: [] });
  });
});
