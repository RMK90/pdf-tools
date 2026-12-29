import { documentBlocks } from './blocks/index.ts';
import { toWord } from './docx/from-pdf.ts';
import { lookForWord, stillUnreadable } from './docx/look.ts';
import { addTextLayer, textOnPages } from './text-layer/index.ts';

/** For text recognition and for writing Word files. In a worker file of their own, as "more" is. */
export const moreText = {
  addTextLayer,
  documentBlocks,
  lookForWord,
  stillUnreadable,
  textOnPages,
  toWord,
};
export type TextEngine = typeof moreText;
