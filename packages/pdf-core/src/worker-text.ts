import { moreExcel } from './more-excel.ts';
import { moreLayout } from './more-layout.ts';
import { moreScans } from './more-scans.ts';
import { moreText } from './more-text.ts';
import { startWorker } from './worker-main.ts';

/** Set by the build of the tool frame: false in one without the tool for Excel files. */
declare const __EXCEL__: boolean;
/** False in one whose Word files hold the text alone. */
declare const __LAYOUT__: boolean;
/** False in one that does not look for the tables of scanned pages. */
declare const __SCAN_TABLES__: boolean;

/** The worker for tools with "needsTextEngine". It has everything of the small one. */
startWorker({
  ...moreText,
  ...(__EXCEL__ ? moreExcel : {}),
  ...(__LAYOUT__ ? moreLayout : {}),
  ...(__SCAN_TABLES__ ? moreScans : {}),
});
