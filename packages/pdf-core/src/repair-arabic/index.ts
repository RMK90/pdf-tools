import type * as mupdf from 'mupdf';
import { blobOf } from '../blob.ts';
import type { OnProgress } from '../engine.ts';
import { forgetSignatures } from '../redact/hidden.ts';
import {
  everyEntryHasSource,
  everyGoneLabelIsInTable,
  looksAsBefore,
  onlyTablesDiffer,
} from './check.ts';
import { examplesOf } from './examples.ts';
import { planRepair, repeatsIn, writeTables } from './plan.ts';
import { forgetRepeats } from './repeats.ts';
import type { ArabicReport, RepairedArabic } from './report.ts';
import { writeTable } from './table.ts';

export interface ArabicInput {
  /** Opens a copy of its own each time. */
  readonly open: () => mupdf.PDFDocument;
  readonly reopen: (bytes: Uint8Array) => mupdf.PDFDocument;
  /** How to save, with the password of the file. */
  readonly saveOptions: string;
}

/** Looking for what to repair takes about this share of the work. Comparing pages is the rest. */
const LOOKING = 0.2;

export function arabicReport(
  mu: typeof mupdf,
  open: () => mupdf.PDFDocument,
  onProgress?: OnProgress,
): ArabicReport {
  const document = open();
  try {
    const plan = planRepair(mu, document, steps(onProgress));
    const { fonts, letters, hasPictures, repairs, unreadable } = plan;
    const found = { letters, hasPictures, repairs, unreadable };
    const examples = fonts.length === 0 ? [] : examplesOf(open, fonts);
    return { ...found, fonts: fonts.length, examples, isSigned: forgetSignature(document) };
  } finally {
    document.destroy();
  }
}

/**
 * Writes the tables of the fonts anew, from the names and lists that the fonts themselves have. Nothing is
 * handed over before the saved file was opened again and checked (docs/tools/repair-arabic.md).
 */
export function repairArabic(
  mu: typeof mupdf,
  { open, reopen, saveOptions }: ArabicInput,
  onProgress?: OnProgress,
): RepairedArabic {
  const before = open();
  const document = open();
  let after: mupdf.PDFDocument | undefined;
  try {
    const say = steps(onProgress);
    const { fonts, streams, repairs, unreadable } = planRepair(mu, before, (share) => {
      say(share * LOOKING);
    });
    if (fonts.length === 0) return { outcome: 'nothing' };
    writeTables(document, fonts, ({ after: table, size }) => writeTable(table, size));
    const pages = [...new Set(fonts.flatMap((font) => font.pages))];
    forgetRepeats(document, pages, streams, repeatsIn(fonts));
    const wasSigned = forgetSignature(document);
    const isAdded = !wasSigned && canBeAdded(document);
    const bytes = saved(
      document,
      // Packed, or a file whose objects are packed would grow by a third.
      isAdded ? 'incremental,compress' : `garbage,compress,objstms,${saveOptions}`,
    );

    // Alike in both, because the engine draws a sign of its own into a field that has no signature.
    forgetSignature(before);
    after = reopen(bytes);
    const isSeen = looksAsBefore(mu, before, after, fonts, (share) => {
      say(LOOKING + share * (1 - LOOKING));
    });
    if (!isSeen) return { outcome: 'refused', reason: 'look' };
    if (!everyEntryHasSource(mu, before, after, fonts))
      return { outcome: 'refused', reason: 'source' };
    if (!everyGoneLabelIsInTable(before, after, fonts, streams))
      return { outcome: 'refused', reason: 'source' };
    if (!onlyTablesDiffer(before, after, fonts, streams))
      return { outcome: 'refused', reason: 'other' };
    return {
      outcome: 'done',
      file: blobOf(bytes, 'application/pdf'),
      repairs,
      fonts: fonts.length,
      unreadable,
      wasSigned,
    };
  } finally {
    for (const one of [before, document, after]) one?.destroy();
  }
}

/** Any change breaks a signature, so the copy does not say that it is signed. Its picture stays in the file. */
function forgetSignature(document: mupdf.PDFDocument): boolean {
  const root = document.getTrailer().get('Root');
  const form = root.get('AcroForm');
  const wasSigned = forgetSignatures(form) || root.get('Perms').isDictionary();
  if (!wasSigned) return false;
  root.delete('Perms');
  if (form.isDictionary()) form.delete('SigFlags');
  return true;
}

/**
 * Whether what changed can stand behind the file, whose own bytes stay as they are. Written anew, each
 * number of the file is rounded by the engine: the box of a page of 841.91998 becomes 841.92, and Poppler,
 * which reads such numbers more exactly, draws whole lines a pixel off. A locked file is locked anew (D-043).
 */
const canBeAdded = (document: mupdf.PDFDocument) =>
  document.canBeSavedIncrementally() && document.getTrailer().get('Encrypt').isNull();

function saved(document: mupdf.PDFDocument, options: string): Uint8Array {
  const buffer = document.saveToBuffer(options);
  try {
    return buffer.asUint8Array().slice();
  } finally {
    buffer.destroy();
  }
}

/** Says the progress only when it is a percent more: every message costs time. */
function steps(onProgress: OnProgress = () => undefined): OnProgress {
  let said = 0;
  return (share) => {
    const percent = Math.floor(share * 100);
    if (percent > said) onProgress((said = percent) / 100);
  };
}
