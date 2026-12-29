import { recognisedProblems, type RecognisedText } from '@pdf-tools/reading';
import type * as mupdf from 'mupdf';
import { blobOf } from '../blob.ts';
import type { OnProgress } from '../engine.ts';
import { forgetSignatures } from '../redact/hidden.ts';
import { looksTheSame, onlyLayersDiffer } from './check-file.ts';
import { saysWhatWasRead } from './check-text.ts';
import { UnseenFont } from './font.ts';
import type { TextLayer } from './report.ts';
import { ownText } from './text-on-pages.ts';
import { addLayer, layerOf } from './write.ts';

export { textOnPages } from './text-on-pages.ts';

export interface TextLayerInput {
  /** Opens a copy of its own each time. */
  readonly open: () => mupdf.PDFDocument;
  readonly reopen: (bytes: Uint8Array) => mupdf.PDFDocument;
  /** How to save, with the password of the file. */
  readonly saveOptions: string;
}

/** Writing takes about this share of the work. Drawing every page twice to compare it is the rest. */
const WRITING = 0.3;

/**
 * Writes recognised text over the pages it was read from, unseen, so that it can be searched and copied.
 * Nothing is handed over before the saved file was opened again and checked (docs/tools/text-layer.md).
 */
export function addTextLayer(
  mu: typeof mupdf,
  { open, reopen, saveOptions }: TextLayerInput,
  recognised: RecognisedText,
  onProgress?: OnProgress,
): TextLayer {
  if (recognisedProblems(recognised).length > 0) throw new Error('Not as the contract says');
  const document = open();
  let before: mupdf.PDFDocument | undefined;
  let after: mupdf.PDFDocument | undefined;
  try {
    const say = steps(onProgress);
    const [hadText, hadLayer, withoutWords]: [number[], number[], number[]] = [[], [], []];
    const font = new UnseenFont();
    const written = recognised.pages.flatMap((read, at) => {
      if (read.page >= document.countPages()) throw new Error('No such page');
      const page = document.loadPage(read.page);
      try {
        const { state, places } = ownText(mu, page);
        if (state === 'text') hadText.push(read.page);
        if (state === 'layer') hadLayer.push(read.page);
        if (state === 'text' || state === 'layer') return [];
        const layer = layerOf(mu, read, document.findPage(read.page), places, font);
        if (layer.words > 0) return [{ read, layer }];
        withoutWords.push(read.page);
        return [];
      } finally {
        page.destroy();
        say(((at + 1) / recognised.pages.length) * WRITING);
      }
    });
    const leftAlone = { hadText, hadLayer, withoutWords };
    if (written.length === 0) return { outcome: 'nothing', ...leftAlone };

    const own = font.addTo(document);
    for (const { read, layer } of written)
      addLayer(document, document.findPage(read.page), layer, own);
    const wasSigned = forgetSignature(document);
    // Packed, or a file whose objects are packed would grow.
    const bytes = saved(document, `garbage,compress,objstms,${saveOptions}`);

    before = open();
    // Alike in both, because the engine draws a sign of its own into a field that has no signature.
    forgetSignature(before);
    after = reopen(bytes);
    if (before.countPages() !== after.countPages()) return { outcome: 'refused', reason: 'other' };
    for (const [at, { read }] of written.entries()) {
      const both = [before.loadPage(read.page), after.loadPage(read.page)] as const;
      try {
        if (!saysWhatWasRead(mu, ...both, read))
          return { outcome: 'refused', reason: 'text', page: read.page };
        if (!looksTheSame(mu, ...both))
          return { outcome: 'refused', reason: 'look', page: read.page };
      } finally {
        for (const page of both) page.destroy();
      }
      say(WRITING + ((at + 1) / written.length) * (1 - WRITING));
    }
    const pages = written.map(({ read }) => read.page);
    if (!onlyLayersDiffer(before, after, pages)) return { outcome: 'refused', reason: 'other' };
    return {
      outcome: 'done',
      file: blobOf(bytes, 'application/pdf'),
      pages,
      wasSigned,
      ...leftAlone,
    };
  } finally {
    for (const one of [document, before, after]) one?.destroy();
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
