import { cleanCopy, factsOf, lookAtPages } from './inspect/index.ts';
import { moreLines } from './more-lines.ts';
import { reader } from './reader/index.ts';
import { startWorker } from './worker-main.ts';

/**
 * The worker of the tool "Edit PDF". It has everything of the small one, and what "inspect" works with, for the
 * choice at the save to leave out hidden data.
 */
startWorker({ ...moreLines, ...reader, cleanCopy, factsOf, lookAtPages });
