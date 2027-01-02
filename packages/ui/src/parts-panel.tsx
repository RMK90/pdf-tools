import { isolate } from '@pdf-tools/i18n/words';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icon.tsx';
import { PART_COLOURS } from './history-tools.tsx';
import { useIsBeside } from './media.ts';
import type { PageEdit, PagesState } from './pages.ts';
import { formatRanges, pagesIn, parseRanges, type RangeError } from './ranges.ts';
import { seenOf, showIn, useSeen } from './scroll-box.ts';
import { outputParts, unassigned, type PartEdit } from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';

interface PanelProps {
  readonly pages: PagesState;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Rows of the list of parts are this tall, so that only those in view are drawn. */
const ROW = { below: 120, beside: 78 };
const SPARE_ROWS = 3;

/** The files that pages are picked for: what is left over, and the list to change them in. */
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
  const isBeside = useIsBeside();
  const row = isBeside ? ROW.beside : ROW.below;
  const [{ top, height }, setSeen] = useState({ top: 0, height: 0 });
  useSeen(
    () => scroller.current,
    (box) => {
      const next = seenOf(box);
      setSeen((seen) => (seen.top === next.top && seen.height === next.height ? seen : next));
    },
  );
  const [moving, setMoving] = useState<{ pointer: number; from: number; to: number }>();
  const total = plan.parts.length;
  const first = Math.max(0, Math.floor(top / row) - SPARE_ROWS);
  const last = Math.min(total - 1, Math.ceil((top + height) / row) + SPARE_ROWS);

  /** Puts the focus on a row, scrolling it into view first. */
  const pendingFocus = useRef<number | undefined>(undefined);
  const focusRow = (index: number) => {
    pendingFocus.current = index;
    if (scroller.current !== null) showIn(scroller.current, index * row, (index + 1) * row);
  };
  useLayoutEffect(() => {
    const index = pendingFocus.current;
    if (index === undefined) return;
    const item = list.current?.querySelector<HTMLElement>(`[data-part-row="${String(index)}"]`);
    if (item === null || item === undefined) return;
    pendingFocus.current = undefined;
    item.focus();
  });

  const rowAt = (y: number) => {
    const rect = list.current?.getBoundingClientRect();
    if (rect === undefined) return 0;
    return Math.min(Math.max(Math.floor((y - rect.top) / row), 0), total - 1);
  };

  const rows = [];
  for (let index = first; index <= last; index++) {
    const part = plan.parts[index];
    if (part === undefined) break;
    rows.push(
      <PartRow
        key={index}
        index={index}
        height={row}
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
          {!hasPages ? null : rest.length === 0 ? (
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
      <div ref={scroller} class="part-scroller">
        <ol
          ref={list}
          class="part-list"
          aria-label={t('parts.label')}
          style={{ blockSize: `${String(total * row)}px` }}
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
  /** In pixels. */
  readonly height: number;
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
  height,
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
      style={{ insetBlockStart: `${String(index * height)}px`, blockSize: `${String(height)}px` }}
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
            <span class="part-typed">
              {' · '}
              <bdi dir="ltr">{typed}</bdi>
            </span>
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
