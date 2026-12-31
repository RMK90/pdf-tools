import { comparePdfs } from './compare/index.ts';
import { cleanCopy, factsOf, lookAtPages } from './inspect/index.ts';
import { redactPdf } from './redact/index.ts';
import { arabicReport, repairArabic } from './repair-arabic/index.ts';
import type { ExcelEngine } from './more-excel.ts';
import type { LinesEngine } from './more-lines.ts';
import type { LayoutEngine } from './more-layout.ts';
import type { ScansEngine } from './more-scans.ts';
import type { TextEngine } from './more-text.ts';
import type { ReaderEngine } from './reader/index.ts';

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
  ExcelEngine &
  LayoutEngine &
  LinesEngine &
  ScansEngine &
  ReaderEngine;
