import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { Icon, type IconName } from './icon.tsx';
import { useLanguage } from './text.tsx';

/** Colours of parts, which repeat after this many. The number on each part tells them apart. */
export const PART_COLOURS = 8;

export interface HistoryEdit {
  readonly type: 'undo' | 'redo';
}

/** Undo and redo, and whatever else starts again, such as a reset. */
export function HistoryTools({
  pages,
  onEdit,
  children,
}: {
  pages: { readonly past: readonly unknown[]; readonly future: readonly unknown[] };
  onEdit: (edit: HistoryEdit) => void;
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

const TYPING = 'textarea, input:not([type=radio], [type=checkbox])';

/** The same as icons in a line, maybe with what takes everything back at the end. */
export function HistoryIcons({
  pages: { past, future },
  onEdit,
  reset,
}: {
  pages: { readonly past: readonly unknown[]; readonly future: readonly unknown[] };
  onEdit: (edit: HistoryEdit) => void;
  reset?: { icon: IconName; label: string; isPossible: boolean; act: () => void };
}) {
  const { t } = useLanguage();
  const button = (icon: IconName, label: string, isPossible: boolean, act: () => void) => (
    <button
      type="button"
      class="icon-button"
      aria-label={label}
      title={label}
      aria-disabled={!isPossible}
      onClick={() => {
        if (isPossible) act();
      }}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <>
      {button('undo', t('pages.undo'), past.length > 0, () => {
        onEdit({ type: 'undo' });
      })}
      {button('redo', t('pages.redo'), future.length > 0, () => {
        onEdit({ type: 'redo' });
      })}
      {reset !== undefined && button(reset.icon, reset.label, reset.isPossible, reset.act)}
    </>
  );
}

/** The keys for undo and redo, wherever the focus is. */
export function useUndoKeys(onEdit: (edit: HistoryEdit) => void): void {
  const now = useRef(onEdit);
  now.current = onEdit;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      undoKeys(event, (edit) => {
        now.current(edit);
      });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}

/** Ctrl or Cmd with Z undoes, and with Shift, or Ctrl with Y, redoes. Text fields keep their own. */
export function undoKeys(event: KeyboardEvent, onEdit: (edit: HistoryEdit) => void): void {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  if ((event.target as Element).closest(TYPING) !== null) return;
  const letter = letterOf(event);
  if (letter === 'z') {
    event.preventDefault();
    onEdit({ type: event.shiftKey ? 'redo' : 'undo' });
  } else if (letter === 'y') {
    event.preventDefault();
    onEdit({ type: 'redo' });
  }
}

/** The letter of a key, whichever language the keyboard writes in. */
export function letterOf(event: KeyboardEvent): string | undefined {
  const key = event.key.toLowerCase();
  if (/^[a-z]$/.test(key)) return key;
  return /^Key[A-Z]$/.test(event.code) ? event.code.slice(3).toLowerCase() : undefined;
}
