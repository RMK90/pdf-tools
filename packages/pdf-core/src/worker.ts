import { reader } from './reader/index.ts';
import { startWorker } from './worker-main.ts';

/** Set by the build of the tool frame: false in one without the editor. */
declare const __EDITOR__: boolean;

startWorker(__EDITOR__ ? reader : undefined);
