import { isolate } from '@pdf-tools/i18n';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icon.tsx';
import { HistoryTools, PART_COLOURS } from './history-tools.tsx';
import type { PageEdit, PagesState } from './pages.ts';
import { formatRanges, pagesIn, parseRanges, type RangeError } from './ranges.ts';
import { outputParts, unassigned, type PartEdit } from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';

interface PanelProps {
  readonly pages: PagesState;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Rows of the list of parts are this tall, so that only those in view are drawn. */
const ROW = 120;
/** Rows in view at most; more scroll. */
const ROWS_IN_VIEW = 3.5;
const SPARE_ROWS = 3;

/** Above the pages of a split: quick starts, and undo, redo and clearing. */
export function PartsTools({ pages, onEdit }: PanelProps) {
  const { t } = useLanguage();
  const everyId = useId();
  const [every, setEvery] = useState(2);
  const [hasNoBookmarks, setHasNoBookmarks] = useState(false);
  const edit = (change: PartEdit) => {
    onEdit({ type: 'parts', edit: change });
  };
  const count = pages.items.length;
  return (
    <>
      <div role="group" aria-label={t('parts.quick')} class="page-tools">
        <div class="number">
          <label for={everyId}>{t('parts.everyCount')}</label>
          <input
            id={everyId}
            class="text-input"
            type="number"
            min={1}
            max={Math.max(count, 1)}
            step={1}
            value={every}
            onChange={({ currentTarget }) => {
              const entered = Math.round(currentTarget.valueAsNumber);
              const inside = Number.isNaN(entered) ? 1 : Math.min(Math.max(entered, 1), count);
              currentTarget.value = String(inside);
              setEvery(inside);
            }}
          />
        </div>
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            setHasNoBookmarks(false);
            edit({ type: 'preset', preset: 'every', every });
          }}
        >
          {t('parts.every')}
        </button>
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            setHasNoBookmarks(pages.chapters.length === 0);
            edit({ type: 'preset', preset: 'bookmarks' });
          }}
        >
          {t('parts.bookmarks')}
        </button>
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            setHasNoBookmarks(false);
            edit({ type: 'preset', preset: 'pages' });
          }}
        >
          {t('parts.single')}
        </button>
      </div>
      {hasNoBookmarks && <p class="problem">{t('pages.noBookmarks')}</p>}
      <HistoryTools pages={pages} onEdit={onEdit}>
        <button
          type="button"
          class="button"
          data-kind="plain"
          onClick={() => {
            edit({ type: 'clear' });
          }}
        >
          {t('parts.clear')}
        </button>
      </HistoryTools>
    </>
  );
}

/** Below the pages of a split: what is left over, and the list of the files to make. */
export function PartsList({ pages, onEdit }: PanelProps) {
  const { t, parts: words } = useLanguage();
  const { plan } = pages;
  const count = pages.items.length;
  const rest = unassigned(plan, count);
  const hasPages = outputParts(plan).length > 0;
  const edit = (change: PartEdit) => {
    onEdit({ type: 'parts', edit: change });
  };
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [top, setTop] = useState(0);
  const [height, setHeight] = useState(ROW * ROWS_IN_VIEW);
  const [moving, setMoving] = useState<{ pointer: number; from: number; to: number }>();
  const total = plan.parts.length;
  const first = Math.max(0, Math.floor(top / ROW) - SPARE_ROWS);
  const last = Math.min(total - 1, Math.ceil((top + height) / ROW) + SPARE_ROWS);

  /** Puts the focus on a row, scrolling it into view first. */
  const pendingFocus = useRef<number | undefined>(undefined);
  const focusRow = (index: number) => {
    const element = scroller.current;
    pendingFocus.current = index;
    if (element === null) return;
    const rowTop = index * ROW;
    if (rowTop < element.scrollTop) element.scrollTop = rowTop;
    else if (rowTop + ROW > element.scrollTop + element.clientHeight) {
      element.scrollTop = rowTop + ROW - element.clientHeight;
    }
  };
  useLayoutEffect(() => {
    const index = pendingFocus.current;
    if (index === undefined) return;
    const row = list.current?.querySelector<HTMLElement>(`[data-part-row="${String(index)}"]`);
    if (row === null || row === undefined) return;
    pendingFocus.current = undefined;
    row.focus();
  });

  const rowAt = (y: number) => {
    const rect = list.current?.getBoundingClientRect();
    if (rect === undefined) return 0;
    return Math.min(Math.max(Math.floor((y - rect.top) / ROW), 0), total - 1);
  };

  const rows = [];
  for (let index = first; index <= last; index++) {
    const part = plan.parts[index];
    if (part === undefined) break;
    rows.push(
      <PartRow
        key={index}
        index={index}
        part={part}
        total={total}
        count={count}
        isActive={index === plan.active}
        drop={
          moving !== undefined && moving.to === index && moving.to !== moving.from
            ? moving.to > moving.from
              ? 'after'
              : 'before'
            : undefined
        }
        onEdit={edit}
        onFocusRow={focusRow}
        onGrab={(pointer) => {
          try {
            list.current?.setPointerCapture(pointer);
          } catch {
            // A pointer made up by a test cannot be captured, and needs no capture.
          }
          setMoving({ pointer, from: index, to: index });
        }}
      />,
    );
  }

  return (
    <div class="parts">
      <div class="parts-status">
        <p aria-live="polite">
          {!hasPages ? (
            t('parts.start')
          ) : rest.length === 0 ? (
            t('parts.allAssigned')
          ) : (
            <Parts
              of={words('parts.unassigned', {
                count: rest.length,
                pages: isolate(formatRanges(rest)),
              })}
            />
          )}
        </p>
        <div class="page-tools">
          <button
            type="button"
            class="button"
            data-kind="plain"
            onClick={() => {
              edit({ type: 'new-part' });
            }}
          >
            {t('parts.add')}
          </button>
          {hasPages && rest.length > 0 && (
            <button
              type="button"
              class="button"
              data-kind="plain"
              onClick={() => {
                edit({ type: 'rest' });
              }}
            >
              {t('parts.rest')}
            </button>
          )}
        </div>
      </div>
      <p class="parts-title">
        <strong>{t('parts.label')}</strong>
      </p>
      <p class="hint">{t('parts.listKeys')}</p>
      <div
        ref={scroller}
        class="part-scroller"
        style={{ blockSize: `${String(Math.min(total, ROWS_IN_VIEW) * ROW)}px` }}
        onScroll={({ currentTarget }) => {
          setTop(currentTarget.scrollTop);
          setHeight(currentTarget.clientHeight);
        }}
      >
        <ol
          ref={list}
          class="part-list"
          aria-label={t('parts.label')}
          style={{ blockSize: `${String(total * ROW)}px` }}
          onPointerMove={(event) => {
            if (moving?.pointer !== event.pointerId) return;
            const to = rowAt(event.clientY);
            if (to !== moving.to) setMoving({ ...moving, to });
          }}
          onPointerUp={(event) => {
            if (moving?.pointer !== event.pointerId) return;
            setMoving(undefined);
            if (moving.to !== moving.from) {
              edit({ type: 'move-part', from: moving.from, to: moving.to });
              focusRow(moving.to);
            }
          }}
          onPointerCancel={() => {
            setMoving(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && moving !== undefined) setMoving(undefined);
          }}
        >
          {rows}
        </ol>
      </div>
    </div>
  );
}

interface RowProps {
  readonly index: number;
  readonly part: readonly number[];
  readonly total: number;
  /** Pages in the file. */
  readonly count: number;
  readonly isActive: boolean;
  readonly drop: 'before' | 'after' | undefined;
  readonly onEdit: (edit: PartEdit) => void;
  readonly onFocusRow: (index: number) => void;
  readonly onGrab: (pointer: number) => void;
}

function PartRow({
  index,
  part,
  total,
  count,
  isActive,
  drop,
  onEdit,
  onFocusRow,
  onGrab,
}: RowProps) {
  const { t, parts } = useLanguage();
  const id = useId();
  const number = index + 1;
  const [draft, setDraft] = useState<string>();
  const [problem, setProblem] = useState<{ error: Exclude<RangeError, 'empty'>; part: string }>();
  const typed = formatRanges(part);
  const commit = (text: string) => {
    const result = parseRanges(text, count);
    setDraft(undefined);
    if (!result.ok && result.error !== 'empty') {
      setDraft(text);
      setProblem({ error: result.error, part: result.part });
      return;
    }
    setProblem(undefined);
    const pages = result.ok ? pagesIn(result.ranges) : [];
    if (formatRanges(pages) !== typed) onEdit({ type: 'set-pages', part: index, pages });
  };
  const move = (step: number) => {
    const to = index + step;
    if (to < 0 || to >= total) return;
    onEdit({ type: 'move-part', from: index, to });
    onFocusRow(to);
  };
  return (
    <li
      class="part-row"
      data-part-row={index}
      data-part={index % PART_COLOURS}
      data-active={isActive}
      data-drop={drop}
      aria-current={isActive ? 'true' : undefined}
      aria-labelledby={`${id}-title`}
      aria-posinset={number}
      aria-setsize={total}
      tabIndex={isActive ? 0 : -1}
      style={{ insetBlockStart: `${String(index * ROW)}px`, blockSize: `${String(ROW)}px` }}
      onFocusIn={() => {
        if (!isActive) onEdit({ type: 'activate', part: index });
      }}
      onKeyDown={(event) => {
        const isRow = event.target === event.currentTarget;
        const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (step !== 0 && event.altKey) {
          event.preventDefault();
          move(step);
        } else if (step !== 0 && isRow) {
          event.preventDefault();
          onFocusRow(Math.min(Math.max(index + step, 0), total - 1));
        } else if (isRow && (event.key === 'Delete' || event.key === 'Backspace')) {
          event.preventDefault();
          onEdit({ type: 'delete-part', part: index });
          onFocusRow(Math.min(index, total - 2));
        }
      }}
    >
      <span class="part-swatch" aria-hidden="true">
        {number}
      </span>
      <p id={`${id}-title`} class="part-title">
        <strong>{t('parts.file', { number })}</strong>
        {' · '}
        {part.length === 0 ? (
          t('parts.empty')
        ) : (
          <>
            <Parts of={parts('parts.pageCount', { count: part.length })} />
            {' · '}
            <bdi dir="ltr">{typed}</bdi>
          </>
        )}
        {isActive && <span class="part-active">{` · ${t('parts.active')}`}</span>}
      </p>
      <button
        type="button"
        class="icon-button part-remove"
        aria-label={t('parts.remove', { number })}
        onClick={() => {
          onEdit({ type: 'delete-part', part: index });
        }}
      >
        <Icon name="remove" />
      </button>
      <span
        class="handle part-handle"
        aria-hidden="true"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          onGrab(event.pointerId);
        }}
      >
        <Icon name="handle" />
      </span>
      <input
        class="text-input part-pages"
        type="text"
        dir="ltr"
        inputMode="text"
        autoComplete="off"
        spellcheck={false}
        aria-label={t('parts.pagesOf', { number })}
        aria-invalid={problem !== undefined}
        aria-describedby={`${id}-problem`}
        value={draft ?? typed}
        onInput={({ currentTarget }) => {
          setDraft(currentTarget.value);
        }}
        onChange={({ currentTarget }) => {
          commit(currentTarget.value);
        }}
      />
      <span class="part-moves">
        <button
          type="button"
          class="icon-button"
          aria-label={t('parts.earlier', { number })}
          aria-disabled={index === 0}
          onClick={() => {
            move(-1);
          }}
        >
          <Icon name="up" />
        </button>
        <button
          type="button"
          class="icon-button"
          aria-label={t('parts.later', { number })}
          aria-disabled={index === total - 1}
          onClick={() => {
            move(1);
          }}
        >
          <Icon name="down" />
        </button>
      </span>
      <p id={`${id}-problem`} class="problem part-problem" aria-live="polite">
        {problem !== undefined &&
          t(`pages.rangeError.${problem.error}`, { part: problem.part, count })}
      </p>
    </li>
  );
}
