import type { Locale } from '../locales.ts';
import { addText } from './add-text.ts';
import { compress } from './compress.ts';
import { compressToSize } from './compress-to-size.ts';
import { deletePages } from './delete-pages.ts';
import { extractPages } from './extract-pages.ts';
import { crop } from './crop.ts';
import { metadata } from './metadata.ts';
import { fillForm } from './fill-form.ts';
import { flatten } from './flatten.ts';
import { headerFooter } from './header-footer.ts';
import { imagesToPdf } from './images-to-pdf.ts';
import { merge } from './merge.ts';
import { bates } from './bates.ts';
import { compare } from './compare.ts';
import { redact } from './redact.ts';
import { pageNumbers } from './page-numbers.ts';
import { pdfToImages } from './pdf-to-images.ts';
import { protect } from './protect.ts';
import { compressImage } from './compress-image.ts';
import { cropImage } from './crop-image.ts';
import { convertImage } from './convert-image.ts';
import { pdfToText } from './pdf-to-text.ts';
import { repair } from './repair.ts';
import { reorder } from './reorder.ts';
import { resizeImage } from './resize-image.ts';
import { rotate } from './rotate.ts';
import { sign } from './sign.ts';
import { watermark } from './watermark.ts';
import { split } from './split.ts';
import { unlock } from './unlock.ts';
import type { ToolContent } from './types.ts';

/** Page text by tool id. Every tool in the registry needs an entry. */
export const toolContent: Readonly<Record<string, ToolContent<Locale>>> = {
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
  'fill-form': fillForm,
  flatten,
  watermark,
  compare,
  redact,
  'page-numbers': pageNumbers,
  bates,
  'header-footer': headerFooter,
  crop,
  metadata,
  repair,
  'convert-image': convertImage,
  'compress-image': compressImage,
  'pdf-to-text': pdfToText,
  'crop-image': cropImage,
};
