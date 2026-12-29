import { moreExcel } from './more-excel.ts';
import { moreText } from './more-text.ts';
import { startWorker } from './worker-main.ts';

/** Set by the build of the tool frame: false in one without the tool for Excel files. */
declare const __EXCEL__: boolean;

/** The worker for tools with "needsTextEngine". It has everything of the small one. */
startWorker(__EXCEL__ ? { ...moreText, ...moreExcel } : moreText);
