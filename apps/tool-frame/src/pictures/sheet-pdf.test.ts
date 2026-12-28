import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { sheetLayout } from '@pdf-tools/ui/id-photo.tsx';
import { photoJpeg } from '../../../../fixtures/pictures.ts';
import { sheetPdf } from './sheet-pdf.ts';

describe('a sheet of photos as a PDF', () => {
  const photo = { width: 35, height: 45 };
  const size = [413, 531] as const;
  const file = sheetPdf(
    { bytes: photoJpeg({ size: [...size] }), width: size[0], height: size[1] },
    photo,
    sheetLayout(photo, 'a4'),
  );
  const inMillimetres = (points: number) => (points / 72) * 25.4;

  test('is one page of the paper, and nothing in it had to be repaired', () => {
    const pdf = new mupdf.PDFDocument(file);
    expect(pdf.countPages()).toBe(1);
    expect(pdf.wasRepaired()).toBe(false);
    const [, , width, height] = pdf.loadPage(0).getBounds();
    // On its side, where more of them fit.
    expect(inMillimetres(width)).toBeCloseTo(297, 1);
    expect(inMillimetres(height)).toBeCloseTo(210, 1);
  });

  test('every photo on it has the millimetres that were chosen', () => {
    const pdf = mupdf.Document.openDocument(file, 'application/pdf');
    const placed: number[][] = [];
    pdf.loadPage(0).run(
      new mupdf.Device({
        fillImage: (_image, [a, , , d]) => {
          placed.push([inMillimetres(Math.abs(a)), inMillimetres(Math.abs(d))]);
        },
      }),
      mupdf.Matrix.identity,
    );
    expect(placed).toHaveLength(32);
    for (const [width = 0, height = 0] of placed) {
      expect(width).toBeCloseTo(35, 1);
      expect(height).toBeCloseTo(45, 1);
    }
  });
});
