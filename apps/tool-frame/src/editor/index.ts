import type { Locale, ToolLabels } from '@pdf-tools/i18n/words';
import type { OptionField, PageGridSetup } from '@pdf-tools/tools';
import type { EditorMode, OptionValues } from '@pdf-tools/ui';
import '@pdf-tools/ui/parts.css';
import '@pdf-tools/ui/editor.css';
import { lineFonts, startLinesEngine } from '@pdf-tools/pdf-core/browser-lines';
import { editorMode, type Outside } from '@pdf-tools/ui/editor.tsx';
import type { Operation, WorkspaceSetup } from '../workspace.ts';
import { PagesFromElsewhere } from './added-pages.ts';
import { finishing } from './finish.ts';
import { orRefusal } from './lines.ts';
import { saveEdited } from './save.ts';

interface Editor {
  readonly mode: EditorMode;
  readonly setup: Pick<WorkspaceSetup, 'startEngine' | 'lineFonts' | 'addsPages'> & {
    readonly operate: Operation;
  };
}

/** What the editor does as another tool does it, and says as that one says it. */
interface OtherTool {
  readonly fields: readonly OptionField[];
  readonly labels: ToolLabels['options'];
}

/**
 * Everything of the tool that does several kinds of work on one file. Loaded only by its own page, so that no
 * other tool, and no build without it, has any of it.
 */
export function startEditor(
  locale: Locale,
  labels: ToolLabels,
  pages: PageGridSetup,
  { inspect, zip }: Readonly<Record<'inspect' | 'zip', OtherTool>>,
  outside: Outside,
): Editor {
  const ticked: OptionValues = Object.fromEntries(
    inspect.fields.map((field) => [field.name, field.default]),
  );
  const finish = finishing(ticked);
  return {
    mode: editorMode(locale, labels, pages, { kinds: inspect.labels, email: zip }, outside),
    setup: {
      operate: (engine, task, onProgress) =>
        orRefusal(saveEdited(engine, task, onProgress, finish)),
      startEngine: startLinesEngine,
      lineFonts,
      addsPages: (host) => new PagesFromElsewhere(host),
    },
  };
}
