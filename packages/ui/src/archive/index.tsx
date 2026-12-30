import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { ArchiveMode } from '../archive-mode.ts';
import { unzipMode, type ZipContents } from './unzip.tsx';
import { zipMode } from './zip.tsx';

export { MOST_ROWS, type ZipContents } from './unzip.tsx';

type Setup = { readonly locale: Locale; readonly labels: ToolLabels } & (
  | { readonly type: 'zip' }
  | {
      readonly type: 'unzip';
      /** What was read of a ZIP before it counts as open. */
      readonly contentsOf: (file: File) => ZipContents | undefined;
    }
);

/** The parts of the tools for ZIP files, see "archive-mode.ts". */
export function archiveMode(setup: Setup): ArchiveMode {
  const says = createSays(setup.locale, setup.labels.says);
  return setup.type === 'zip' ? zipMode(says) : unzipMode(says, setup.contentsOf);
}

export type Says = ReturnType<typeof createSays>;
