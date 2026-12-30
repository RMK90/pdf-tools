import { crop, editPdf, metadata } from './edit.ts';
import { toolContent } from '@pdf-tools/i18n';
import { unzip, zip } from './archives.ts';
import { compress, compressToSize } from './compress.ts';
import {
  imagesToPdf,
  pdfToImages,
  resizeImage,
  convertImage,
  compressImage,
  cropImage,
} from './images.ts';
import { merge } from './merge.ts';
import { deletePages, extractPages, reorder, rotate, split } from './page-tools.ts';
import { inspect, protect, redact, unlock } from './protection.ts';
import { repair, repairArabic } from './repair.ts';
import { addText, fillForm, flatten, sign } from './signing.ts';
import { bates, headerFooter, pageNumbers, watermark } from './stamps.ts';
import { compare, ocr, pdfToExcel, pdfToText, pdfToWord } from './text.ts';
import type { ToolDefinition } from './types.ts';
import { findRegistryProblems } from './validate.ts';

/** Every tool on the site. Adding an entry here, and its text in packages/i18n, adds its pages. */
export const tools: readonly ToolDefinition[] = [
  merge,
  split,
  extractPages,
  deletePages,
  reorder,
  rotate,
  compress,
  compressToSize,
  imagesToPdf,
  pdfToImages,
  resizeImage,
  protect,
  unlock,
  sign,
  addText,
  fillForm,
  flatten,
  watermark,
  pageNumbers,
  bates,
  headerFooter,
  editPdf,
  crop,
  metadata,
  repair,
  convertImage,
  compressImage,
  pdfToText,
  pdfToWord,
  pdfToExcel,
  ocr,
  compare,
  cropImage,
  redact,
  inspect,
  repairArabic,
  zip,
  unzip,
];

const problems = findRegistryProblems(tools, toolContent);
if (problems.length > 0) throw new Error(`Invalid tool registry\n${problems.join('\n')}`);
