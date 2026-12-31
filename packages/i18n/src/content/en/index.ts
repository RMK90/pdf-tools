import type { LocalContent } from '../types.ts';
import { addText } from './add-text.ts';
import { bates } from './bates.ts';
import { compare } from './compare.ts';
import { compress } from './compress.ts';
import { compressImage } from './compress-image.ts';
import { compressToSize } from './compress-to-size.ts';
import { convertImage } from './convert-image.ts';
import { crop } from './crop.ts';
import { cropImage } from './crop-image.ts';
import { deletePages } from './delete-pages.ts';
import { editPdf } from './edit-pdf.ts';
import { extractPages } from './extract-pages.ts';
import { fillForm } from './fill-form.ts';
import { flatten } from './flatten.ts';
import { headerFooter } from './header-footer.ts';
import { imagesToPdf } from './images-to-pdf.ts';
import { merge } from './merge.ts';
import { metadata } from './metadata.ts';
import { ocr } from './ocr.ts';
import { pageNumbers } from './page-numbers.ts';
import { pdfToImages } from './pdf-to-images.ts';
import { pdfToText } from './pdf-to-text.ts';
import { pdfToExcel } from './pdf-to-excel.ts';
import { pdfToWord } from './pdf-to-word.ts';
import { protect } from './protect.ts';
import { inspect } from './inspect.ts';
import { redact } from './redact.ts';
import { reorder } from './reorder.ts';
import { repair } from './repair.ts';
import { repairArabic } from './repair-arabic.ts';
import { resizeImage } from './resize-image.ts';
import { rotate } from './rotate.ts';
import { sign } from './sign.ts';
import { split } from './split.ts';
import { unlock } from './unlock.ts';
import { watermark } from './watermark.ts';
import { zip } from './zip.ts';
import { unzip } from './unzip.ts';

/** Page text by tool id. Every tool in the registry needs an entry. */
export const en: Readonly<Record<string, LocalContent>> = {
  merge,
  split,
  'extract-pages': extractPages,
  'delete-pages': deletePages,
  reorder,
  rotate,
  compress,
  'compress-to-size': compressToSize,
  'images-to-pdf': imagesToPdf,
  'pdf-to-images': pdfToImages,
  'resize-image': resizeImage,
  protect,
  unlock,
  sign,
  'add-text': addText,
  'edit-pdf': editPdf,
  'fill-form': fillForm,
  flatten,
  watermark,
  compare,
  redact,
  inspect,
  'page-numbers': pageNumbers,
  bates,
  'header-footer': headerFooter,
  crop,
  metadata,
  repair,
  'repair-arabic': repairArabic,
  'convert-image': convertImage,
  'compress-image': compressImage,
  'pdf-to-text': pdfToText,
  'pdf-to-word': pdfToWord,
  'pdf-to-excel': pdfToExcel,
  ocr,
  'crop-image': cropImage,
  zip,
  unzip,
};
