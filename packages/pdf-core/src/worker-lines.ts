import { moreLines } from './more-lines.ts';
import { reader } from './reader/index.ts';
import { startWorker } from './worker-main.ts';

/** The worker of the tool "Edit PDF". It has everything of the small one. */
startWorker({ ...moreLines, ...reader });
