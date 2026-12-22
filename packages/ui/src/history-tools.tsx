import type { ComponentChildren } from 'preact';
import { Icon } from './icon.tsx';
import type { PageEdit, PagesState } from './pages.ts';
import { useLanguage } from './text.tsx';

/** Colours of parts, which repeat after this many. The number on each part tells them apart. */
export const PART_COLOURS = 8;

/** Undo and redo, and whatever else starts again, such as a reset. */
export function HistoryTools({
  pages,
  onEdit,
  children,
}: {
  pages: PagesState;
  onEdit: (edit: PageEdit) => void;
  children?: ComponentChildren;
}) {
  const { t } = useLanguage();
  return (
    <div class="page-tools">
      {(['undo', 'redo'] as const).map((way) => {
        const isPossible = (way === 'undo' ? pages.past : pages.future).length > 0;
        return (
          <button
            key={way}
            type="button"
            class="button"
            data-kind="plain"
            aria-disabled={!isPossible}
            onClick={() => {
              if (isPossible) onEdit({ type: way });
            }}
          >
            <Icon name={way} />
            {t(way === 'undo' ? 'pages.undo' : 'pages.redo')}
          </button>
        );
      })}
      {children}
    </div>
  );
}
