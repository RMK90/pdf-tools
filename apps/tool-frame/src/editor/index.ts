import type { Locale, ToolLabels } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { EditorMode } from '@pdf-tools/ui';
import '@pdf-tools/ui/editor.css';
import { lineFonts, startLinesEngine } from '@pdf-tools/pdf-core/browser-lines';
import { editorMode } from '@pdf-tools/ui/editor.tsx';
import type { Operation, WorkspaceSetup } from '../workspace.ts';
import { PagesFromElsewhere } from './added-pages.ts';
import { orRefusal } from './lines.ts';
import { saveEdited } from './save.ts';

interface Editor {
  readonly mode: EditorMode;
  readonly setup: Pick<WorkspaceSetup, 'startEngine' | 'lineFonts' | 'addsPages'> & {
    readonly operate: Operation;
  };
}

/**
 * Everything of the tool that does several kinds of work on one file. Loaded only by its own page, so that no
 * other tool, and no build without it, has any of it.
 */
export function startEditor(locale: Locale, labels: ToolLabels, pages: PageGridSetup): Editor {
  return {
    mode: editorMode(locale, labels, pages),
    setup: {
      operate: (engine, task, onProgress) => orRefusal(saveEdited(engine, task, onProgress)),
      startEngine: startLinesEngine,
      lineFonts,
      addsPages: (host) => new PagesFromElsewhere(host),
    },
  };
}
