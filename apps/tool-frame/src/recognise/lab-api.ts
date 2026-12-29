import type { RecognisedText } from '@pdf-tools/reading';
import type { RecogniserLanguage } from './languages.ts';

declare global {
  /** For "e2e/recognise.spec.ts" and the timing script. */
  var recogniseLab: {
    /** Loads both engines, before a file is chosen. */
    load: (languages: readonly RecogniserLanguage[]) => Promise<void>;
    /** Reads the file that was chosen. "times" reads the whole file so often, as one longer file. */
    read: (options?: { readonly times?: number }) => Promise<RecognisedText>;
    cancel: () => void;
    /** Pages that were read so far, of all. */
    progress: (readonly [done: number, total: number])[];
  };
}
