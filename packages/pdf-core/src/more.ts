import { comparePdfs } from './compare/index.ts';
import { redactPdf } from './redact/index.ts';

/** Parts of the engine that only some tools need. They are in a worker file of their own. */
export const more = { comparePdfs, redactPdf };
export type MoreEngine = typeof more;
