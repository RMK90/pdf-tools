import { comparePdfs } from './compare/index.ts';
import { cleanCopy, factsOf, lookAtPages } from './inspect/index.ts';
import { redactPdf } from './redact/index.ts';
import { arabicReport, repairArabic } from './repair-arabic/index.ts';
import type { KeepsLayout } from './blocks/layout.ts';
import type { ExcelEngine } from './more-excel.ts';
import type { TextEngine } from './more-text.ts';

/** Parts of the engine that only some tools need. They are in a worker file of their own. */
export const more = {
  arabicReport,
  cleanCopy,
  comparePdfs,
  factsOf,
  lookAtPages,
  redactPdf,
  repairArabic,
};

/** All that a worker file can hold besides the parts that every tool may use. */
export type EngineParts = typeof more &
  TextEngine &
  ExcelEngine & {
    /** Only in builds that can keep the layout of a document. */
    readonly keepsLayout: KeepsLayout;
  };
