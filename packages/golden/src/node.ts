import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import type { SuiteEngine } from './suite.ts';

/** The engine in this process, with files given as blobs, as they are in browsers. */
export function nodeEngine(): SuiteEngine {
  const engine = createMupdfEngine();
  return {
    ...engine,
    open: async (file, password) =>
      engine.open(bytesSource(new Uint8Array(await file.arrayBuffer())), password),
  };
}
