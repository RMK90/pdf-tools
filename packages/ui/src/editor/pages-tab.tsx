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
      onEdit={onEdit}
    />
  );
  return {
    column: isBeside && list,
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
            onEdit(moveEdit(positions, step));
            setMoves((count) => count + 1);
          }}
          onEdit={onEdit}
        />
        <p class="hint">{t('first.reorder')}</p>
        {!isBeside && list}
      </>
    ),
  };
}
