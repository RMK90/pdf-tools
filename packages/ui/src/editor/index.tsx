import { createSays, isolate, type Locale, type ToolLabels } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { EditorMode, EditorProps } from '../editor-mode.ts';
import type { HistoryEdit } from '../history-tools.tsx';
import { useMedia } from '../media.ts';
import { PageGrid } from '../page-grid.tsx';
import type { PageEdit } from '../pages.ts';
import { textInput } from '../text-items.ts';
import { TextTool } from '../text-tool.tsx';
import { isRearranged } from '../unchanged.ts';
import { Fold } from '../workspace.tsx';
import { changeTexts, emptyEditor, pagesMoved, step, turnOf } from './steps.ts';

/** Room for a column of pages beside the page and the options, as in "workspace.css". */
const HAS_COLUMN = '(width >= 64rem)';

/**
 * Text on the pages and the order of the pages, with one undo (docs/tools/edit-pdf.md). The stage is that of
 * "add-text", and the pages are those of "reorder".
 */
export function editorMode(
  locale: Locale,
  { says: own }: ToolLabels,
  setup: PageGridSetup,
): EditorMode {
  const says = createSays(locale, own);

  function Tool({ model, pages, form, state, onState }: EditorProps) {
    const hasColumn = useMedia(HAS_COLUMN);
    const movePages = (edit: PageEdit) => {
      const before = model.state.pages?.past;
      model.editPages(edit);
      if (model.state.pages?.past !== before) onState(pagesMoved);
    };
    const travel = (edit: HistoryEdit) => {
      const turn = turnOf(state, edit);
      onState((now) => step(now, edit));
      if (turn === 'pages') model.editPages(edit);
      return turn === 'text';
    };
    const list = (
      <PageGrid
        pages={pages}
        setup={setup}
        images={model.pageImages}
        name={isolate(model.state.files[0]?.file.name ?? '')}
        isAside
        strip={{
          page: state.texts.page,
          keys: says('keys'),
          onOpen: (page) => {
            onState((now) => changeTexts(now, (texts) => ({ ...texts, page, group: undefined })));
          },
        }}
        onPartsBySize={(maxBytes, onProgress) => model.partsBySize(maxBytes, onProgress)}
        onEdit={movePages}
      />
    );
    return (
      <TextTool
        model={model}
        pages={pages}
        form={form}
        state={state.texts}
        onChange={(by) => {
          onState((now) => changeTexts(now, by));
        }}
        together={{
          order: pages.items.map(({ page }) => page),
          history: state,
          onHistory: travel,
          column: hasColumn ? list : undefined,
          folded: hasColumn ? undefined : (
            <Fold name="pages" title={says('pages')}>
              {list}
            </Fold>
          ),
        }}
      />
    );
  }

  return {
    begin: emptyEditor,
    Tool,
    input: ({ texts }) => textInput(texts),
    problem: ({ texts }, pages) =>
      texts.items.length > 0 || pages === undefined || isRearranged(pages)
        ? undefined
        : says('needsOne'),
  };
}
