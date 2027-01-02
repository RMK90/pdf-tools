import { createSays, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { EditorMode } from '../editor-mode.ts';
import type { FinishWords } from './finish.tsx';
import type { Outside } from './frame/outside.ts';
import { EditorWindow } from './frame/window.tsx';
import { editorParts } from './parts.ts';
import { beginWith } from './steps.ts';

export type { Outside } from './frame/outside.ts';

/**
 * Several kinds of work on one file, with one undo and one save, in a window of its own (docs/tools/edit-pdf.md).
 * "frame/window.tsx" has the file and the save, "frame/work.tsx" the tools, the bars and the pages. What a tool does
 * comes from its hook, as a `StageView`, and its state from `editorParts`.
 */
export function editorMode(
  locale: Locale,
  { says: own }: ToolLabels,
  setup: PageGridSetup,
  words: FinishWords,
  outside: Outside,
): EditorMode {
  const says = createSays(locale, own);
  return {
    begin: beginWith(editorParts),
    Window: (props) => <EditorWindow {...props} {...{ says, locale, setup, words, outside }} />,
    lost: outside.isLost ? says('lost') : undefined,
  };
}
