import { moreText } from './more-text.ts';
import { startWorker } from './worker-main.ts';

/** The worker for tools with "needsTextEngine". It has everything of the small one. */
startWorker(moreText);
