import { comparePdfs } from './compare/index.ts';
import { cleanCopy, factsOf, lookAtPages } from './inspect/index.ts';
import { redactPdf } from './redact/index.ts';

/** Parts of the engine that only some tools need. They are in a worker file of their own. */
export const more = { cleanCopy, comparePdfs, factsOf, lookAtPages, redactPdf };
export type MoreEngine = typeof more;
