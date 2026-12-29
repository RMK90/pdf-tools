import { documentBlocks } from './blocks/index.ts';
import { comparePdfs } from './compare/index.ts';
import { cleanCopy, factsOf, lookAtPages } from './inspect/index.ts';
import { redactPdf } from './redact/index.ts';
import { arabicReport, repairArabic } from './repair-arabic/index.ts';
import { addTextLayer, textOnPages } from './text-layer/index.ts';

/** Parts of the engine that only some tools need. They are in a worker file of their own. */
export const more = {
  addTextLayer,
  arabicReport,
  cleanCopy,
  comparePdfs,
  documentBlocks,
  factsOf,
  lookAtPages,
  redactPdf,
  repairArabic,
  textOnPages,
};
export type MoreEngine = typeof more;
