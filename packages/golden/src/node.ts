import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import type { SuiteEngine } from './suite.ts';

/** The engine in this process, with files given as blobs, as they are in browsers. */
export function nodeEngine(): SuiteEngine {
  const engine = createMupdfEngine();
  return {
    ...engine,
    addPicture: async (id, picture, layout) => {
      engine.addPicture(
        id,
        picture instanceof Blob
          ? bytesSource(new Uint8Array(await picture.arrayBuffer()))
          : picture,
        layout,
      );
    },
    open: async (file, password) =>
      engine.open(bytesSource(new Uint8Array(await file.arrayBuffer())), password),
  };
}
