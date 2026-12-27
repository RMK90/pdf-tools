import { isolate } from '@pdf-tools/i18n/words';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PART_COLOURS, undoKeys } from './history-tools.tsx';
import { Icon } from './icon.tsx';
import type { PageEdit, PagesState } from './pages.ts';
import { PartsList } from './parts-panel.tsx';
import { formatRanges } from './ranges.ts';
import { seenOf, useSeen } from './scroll-box.ts';
import { drawnParts, outputParts } from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';
import { keepInside } from './viewer.tsx';

interface Props {
  readonly pages: PagesState;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Rows of the list are this tall, in pixels, so that only those in view are drawn. */
const ROW = 52;
const SPARE_ROWS = 3;
/** Files named at most in one line; the line itself is cut off where it ends. */
const NAMED_FILES = 8;

/** The files that a split will make: a result to look at, or a list to change. */
export function SplitFiles(props: Props) {
  return props.pages.plan.way === 'pick' ? <PartsList {...props} /> : <CutFiles {...props} />;
}

function CutFiles({ pages: { plan }, onEdit }: Props) {
  const { t, parts: words } = useLanguage();
  const id = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const [{ top, height }, setSeen] = useState({ top: 0, height: 0 });
  useSeen(
    () => scroller.current,
    (box) => {
      const next = seenOf(box);
      setSeen((seen) => (seen.top === next.top && seen.height === next.height ? seen : next));
    },
  );
  const total = plan.parts.length;
  const isCut = total > 1;
  const drawn = drawnParts(plan);
  const first = Math.max(0, Math.floor(top / ROW) - SPARE_ROWS);
  const last = Math.min(total - 1, Math.ceil((top + height) / ROW) + SPARE_ROWS);
  const rows = [];
  for (let index = first; isCut && index <= last; index++) {
    const part = plan.parts[index] ?? [];
    const [page = 0] = part;
    const file = drawn.get(page);
    const isOut = file === 'out' || file === undefined;
    const row = `${id}-${String(page)}`;
    rows.push(
      <li
        key={page}
        class="cut-file"
        data-cut-file={index}
        data-part={isOut ? undefined : file % PART_COLOURS}
        data-out={isOut}
        aria-posinset={index + 1}
        aria-setsize={total}
        style={{ insetBlockStart: `${String(index * ROW)}px`, blockSize: `${String(ROW)}px` }}
      >
        <span class="part-swatch" aria-hidden="true">
          {isOut ? '–' : file + 1}
        </span>
        <p id={`${row}-pages`} class="cut-file-pages">
          <strong>
            {part.length === 1 ? (
              t('pages.page', { number: page + 1 })
            ) : (
              <Parts of={words('parts.pages', { pages: formatRanges(part) })} />
            )}
          </strong>
          <span class="hint">
            {isOut ? (
              t('parts.leftOut')
            ) : (
              <Parts of={words('parts.pageCount', { count: part.length })} />
            )}
          </span>
        </p>
        <button
          type="button"
          class="button"
          data-kind="plain"
          id={`${row}-out`}
          aria-labelledby={`${row}-out ${row}-pages`}
          aria-pressed={isOut}
          onClick={() => {
            onEdit({ type: 'parts', edit: { type: 'leave-out', part: index } });
          }}
        >
          {t('parts.leaveOut')}
        </button>
      </li>,
    );
  }
  return (
    <div class="parts" data-cuts="">
      <p class="parts-title">
        <strong>{t('parts.label')}</strong>
      </p>
      {!isCut && <p class="hint">{t('parts.none')}</p>}
      <div ref={scroller} class="part-scroller" hidden={!isCut}>
        <ol
          class="part-list"
          aria-label={t('parts.label')}
          style={{ blockSize: `${String(total * ROW)}px` }}
        >
          {rows}
        </ol>
      </div>
    </div>
  );
}

/**
 * On a phone, the files in one line above the main button. It opens their list over the page, so
 * that the list never scrolls inside the page.
 */
export function FilesLine({ pages, onEdit }: Props) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { plan } = pages;
  const isPick = plan.way === 'pick';
  const files = outputParts(plan);
  // Nothing is cut yet: the line says why there is nothing to do, see Start.
  if (!isPick && plan.parts.length === 1) return null;
  const [first = '', ...others] = files
    .slice(0, NAMED_FILES)
    .map((file) => isolate(formatRanges(file)));
  const list = others.reduce((before, file) => t('parts.listNext', { list: before, file }), first);
  const text =
    files.length === 0
      ? t('parts.label')
      : t('parts.summary', {
          count: files.length,
          list: files.length > NAMED_FILES ? t('parts.listMore', { list }) : list,
        });
  return (
    <div
      class="files-line"
      onKeyDown={(event) => {
        undoKeys(event, onEdit);
      }}
    >
      <button
        type="button"
        class="button"
        data-kind="plain"
        data-files=""
        ref={opener}
        aria-haspopup="dialog"
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <span>{text}</span>
        <Icon name="up" />
      </button>
      {isPick && (
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            onEdit({ type: 'parts', edit: { type: 'new-part' } });
          }}
        >
          {t('parts.add')}
        </button>
      )}
      {isOpen && (
        <FilesSheet
          pages={pages}
          onEdit={onEdit}
          onClose={() => {
            setIsOpen(false);
            // WebKit gives a button no focus when it is pressed, so nothing would get it back.
            opener.current?.focus();
          }}
        />
      )}
    </div>
  );
}

function FilesSheet({ onClose, ...props }: Props & { readonly onClose: () => void }) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      class="files-sheet"
      aria-label={t('parts.label')}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'Tab') keepInside(dialog.current, event);
      }}
    >
      <header>
        <h2>{t('parts.label')}</h2>
        <button
          type="button"
          class="icon-button"
          data-close=""
          aria-label={t('viewer.close')}
          title={t('viewer.close')}
          onClick={() => {
            dialog.current?.close();
          }}
        >
          <Icon name="remove" />
        </button>
      </header>
      <SplitFiles {...props} />
    </dialog>
  );
}
