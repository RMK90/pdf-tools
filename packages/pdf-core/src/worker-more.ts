import { more } from './more.ts';
import { startWorker } from './worker-main.ts';

/** The worker for tools with "needsMoreEngine". It has everything of the other one. */
startWorker(more);
