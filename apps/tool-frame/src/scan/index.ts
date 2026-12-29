import type { Locale, ToolLabels } from '@pdf-tools/i18n/words';
import type { ScanMode } from '@pdf-tools/ui';
import { scanMode } from '@pdf-tools/ui/scan.tsx';
import { pdfOfPictures } from '../pictures/operations.ts';
import { loadRecogniser } from '../recognise/index.ts';
import type { WorkspaceSetup } from '../workspace.ts';
import { ScanLanguages } from './languages.ts';
import { readScan } from './read-scan.ts';

interface Scan {
  readonly mode: ScanMode;
  readonly setup: Pick<WorkspaceSetup, 'beforeFile' | 'operate' | 'picturesToPdf' | 'startsItself'>;
}

/**
 * Everything of the tool that reads scans. Loaded only by its own page, so that no other tool, and no
 * build without it, has any of it.
 */
export function startScan(locale: Locale, labels: ToolLabels, all: readonly Locale[]): Scan {
  const languages = new ScanLanguages(locale, loadRecogniser);
  const others = all.filter((language) => language !== locale);
  return {
    mode: scanMode({ locale, labels, languages, others }),
    setup: {
      beforeFile: {
        ready: () => languages.ready(),
        again: () => {
          languages.again();
        },
        end: () => {
          languages.end();
        },
      },
      operate: readScan(() => languages.loaded),
      startsItself: true,
      picturesToPdf: async (engine, pictures) => {
        const { name, blob } = await pdfOfPictures(engine, pictures);
        return new File([blob], name, { type: 'application/pdf' });
      },
    },
  };
}
