import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import type { ByteSource } from './engine.ts';

/**
 * The engine for scripts and tests in Node. Everything above the byte source is the code that runs
 * in the browser's worker.
 */
export {
  bytesSource,
  EngineError,
  type ByteSource,
  type Engine,
  type Forbidden,
  type MergeOptions,
  type PictureFormat,
  type PictureLayout,
  type PicturePixels,
  type SaveOptions,
} from './engine.ts';
export { createMupdfEngine } from './mupdf-engine.ts';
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
