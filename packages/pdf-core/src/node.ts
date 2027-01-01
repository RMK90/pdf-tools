import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import type { ByteSource } from './engine.ts';
import { more } from './more.ts';
import { moreExcel } from './more-excel.ts';
import { moreLayout } from './more-layout.ts';
import { moreLines } from './more-lines.ts';
import { moreScans } from './more-scans.ts';
import { moreText } from './more-text.ts';
import { createMupdfEngine as create } from './mupdf-engine.ts';
import { reader } from './reader/index.ts';

/**
 * The engine for scripts and tests in Node. Everything above the byte source is the code that runs
 * in the browser's worker.
 */
export {
  bytesSource,
  EngineError,
  type ByteSource,
  type Engine,
  type FileText,
  type FlattenSettings,
  type FontSet,
  type LineFontSet,
  type Forbidden,
  type FormField,
  type FormInfo,
  type FormValues,
  type MergeOptions,
  type PageAnnotation,
  type PictureFormat,
  type PictureLayout,
  type PicturePixels,
  type RemoteContent,
  type SaveOptions,
  type StampContent,
  type StampPlace,
  type TextStyle,
} from './engine.ts';
/** The whole engine. */
export const createMupdfEngine = () =>
  create({
    ...more,
    ...moreText,
    ...moreExcel,
    ...moreLayout,
    ...moreLines,
    ...moreScans,
    ...reader,
  });
export { lookAgain, type Left, type Promised, type Trace } from './look-again/index.ts';
export { readText } from './text/read-text.ts';
export { fontFiles, lineFontFiles } from './text/font-files.ts';
export { protectionOptions } from './protection.ts';

export interface OpenFile {
  readonly source: ByteSource;
  readonly close: () => void;
}

/** Reads from disk on demand, as the browser's worker does with FileReaderSync. */
export function openFile(path: string): OpenFile {
  const file = openSync(path, 'r');
  return {
    source: {
      size: fstatSync(file).size,
      read(position, length) {
        const bytes = new Uint8Array(length);
        return bytes.subarray(0, readSync(file, bytes, 0, length, position));
      },
    },
    close: () => {
      closeSync(file);
    },
  };
}
export type { PageCrop, SeenBox } from './crop.ts';
export type { PageTurn } from './turn.ts';
export type { DocumentProperties } from './properties.ts';
export {
  isPageText,
  things,
  type CleanCopy,
  type Finding,
  type Inspected,
  type InspectedPages,
  type PageText,
  type Removed,
  type Thing,
} from './inspect/things.ts';
