import { documentBlocks } from './blocks/index.ts';
import { addTextLayer, textOnPages } from './text-layer/index.ts';

/** For text recognition and for writing Word files. In a worker file of their own, as "more" is. */
export const moreText = { addTextLayer, documentBlocks, textOnPages };
export type TextEngine = typeof moreText;
