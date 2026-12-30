import { brokenArabicPdf, brokenKind } from '../fixtures/broken-arabic.ts';
import { excelPdf } from '../fixtures/excel.ts';
import { manyHiddenPdf } from '../fixtures/hidden.ts';
import { photoJpeg } from '../fixtures/pictures.ts';
import { wordPdf } from '../fixtures/word.ts';
import { everydayZip } from '../fixtures/zips.ts';
import { fixtureFile, pdfFile } from './frame.ts';
import { picture } from './picture-ui.ts';

const photo = (name: string, size: [number, number]) =>
  picture(name, photoJpeg({ size }), 'image/jpeg');

/** Files that people could choose for a tool, for the tests that go through all of them. */
export function filesFor(id: string) {
  if (id === 'images-to-pdf' || id === 'convert-image' || id === 'compress-image') {
    return [photo('photo.jpg', [1200, 800]), photo('tall.jpg', [900, 1200])];
  }
  if (id === 'crop-image' || id === 'resize-image') return [photo('photo.jpg', [1200, 800])];
  if (id === 'fill-form') return [fixtureFile('form-detailed', 'form.pdf')];
  if (id === 'inspect') {
    const buffer = Buffer.from(manyHiddenPdf());
    return [{ name: 'offer.pdf', mimeType: 'application/pdf', buffer }];
  }
  if (id === 'repair-arabic') {
    const buffer = Buffer.from(brokenArabicPdf(brokenKind('wrong-letter'), 2));
    return [{ name: 'letter.pdf', mimeType: 'application/pdf', buffer }];
  }
  if (id === 'pdf-to-word') {
    const buffer = Buffer.from(wordPdf());
    return [{ name: 'report.pdf', mimeType: 'application/pdf', buffer }];
  }
  if (id === 'pdf-to-excel') {
    const buffer = Buffer.from(excelPdf());
    return [{ name: 'report.pdf', mimeType: 'application/pdf', buffer }];
  }
  if (id === 'zip') return [pdfFile('report.pdf', 3), photo('photo.jpg', [1200, 800])];
  if (id === 'unzip') {
    const buffer = Buffer.from(everydayZip());
    return [{ name: 'project.zip', mimeType: 'application/zip', buffer }];
  }
  if (id === 'merge' || id === 'compare' || id === 'bates') {
    return [pdfFile('first.pdf', 3), pdfFile('second.pdf', 4)];
  }
  return [pdfFile('report.pdf', 8)];
}
