import { isolate } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { useIsBeside } from '../media.ts';
import type { ToolModel } from '../model.ts';
import { moveEdit, PageGrid, TileActions } from '../page-grid.tsx';
import type { PageEdit, PagesState } from '../pages.ts';
import type { StageView } from '../stage-view.ts';
import { useLanguage } from '../text.tsx';

interface Props {
  readonly model: ToolModel;
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  /** The page that is open, by its number in the file from 0. */
  readonly page: number;
  readonly keys: string;
  readonly onOpen: (page: number) => void;
  readonly onEdit: (edit: PageEdit) => void;
}

/** The pages: small ones to drag, and buttons for the one that is open. */
export function usePagesTab({
  model,
  pages,
  setup,
  page,
  keys,
  onOpen,
  onEdit,
}: Props): StageView & {
  /** The small pages, where there is room for them beside the page. */
  readonly column: ComponentChildren;
} {
  const { t } = useLanguage();
  const isBeside = useIsBeside();
  const [moves, setMoves] = useState(0);
  /** Somebody tried to delete the only page that is left. */
  const [isRefused, setIsRefused] = useState(false);
  const isLast = pages.items.length === 1;
  const edit = (wanted: PageEdit) => {
    const deletes = wanted.type === 'remove';
    setIsRefused(deletes && isLast);
    if (deletes && isLast) return;
    // A deleted page leaves the small pages, and undo brings it back.
    onEdit(deletes ? { ...wanted, leaves: true } : wanted);
  };
  const open = pages.items.findIndex((item) => item.page === page);
  const list = (
    <PageGrid
      pages={pages}
      setup={setup}
      images={model.pageImages}
      name={isolate(model.state.files[0]?.file.name ?? '')}
      isAside
      strip={{ page, keys, moves, onOpen }}
      onPartsBySize={(maxBytes, onProgress) => model.partsBySize(maxBytes, onProgress)}
      onEdit={edit}
    />
  );
  return {
    column: isBeside && list,
    // The strip says what to do. What the text tab asks for would be wrong here.
    first: { step: 'first.reorder', isNeeded: false },
    problem: isRefused && isLast ? t('pages.keepOne') : undefined,
    options: (
      <>
        <TileActions
          pages={pages}
          targets={[open]}
          focused={open}
          canRotate={setup.canRotate}
          canDelete={setup.canDelete === true}
          isInLine={false}
          onMove={(positions, step) => {
            edit(moveEdit(positions, step));
            setMoves((count) => count + 1);
          }}
          onEdit={(wanted) => {
            edit(wanted);
            // A turned page can change the height of all, and is to stay in view.
            setMoves((count) => count + 1);
          }}
        />
        <p class="hint">{t('first.reorder')}</p>
        {!isBeside && list}
      </>
    ),
  };
}
