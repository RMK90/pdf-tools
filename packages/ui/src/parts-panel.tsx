import { isolate } from '@pdf-tools/i18n';
import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { formatBytes } from './format.ts';
import { Icon } from './icon.tsx';
import { HistoryTools, PART_COLOURS } from './history-tools.tsx';
import type { ToolModel } from './model.ts';
import { NumberInput } from './number-input.tsx';
import type { PageEdit, PagesState } from './pages.ts';
import { formatRanges, pagesIn, parseRanges, type RangeError } from './ranges.ts';
import { seenOf, showIn, useIsBeside, useSeen } from './scroll-box.ts';
import { outputParts, unassigned, type PartEdit } from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';

interface PanelProps {
  readonly pages: PagesState;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Rows of the list of parts are this tall, so that only those in view are drawn. */
const ROW = { below: 120, beside: 74 };
/** Below the pages, rows in view at most; more scroll. Beside them, as many as there is room for. */
const ROWS_IN_VIEW = 3.5;
const SPARE_ROWS = 3;

/** In MB, as the interface counts them: a mail that takes 10 MB takes a file of this size. */
const FIRST_LIMIT = 10;
const MB = 1_000_000;
/** Runs of pages named at most, so that the note stays short. */
const NAMED_RUNS = 5;

/** What came of a quick start, besides the parts it made. */
type Note =
  | { readonly type: 'no-bookmarks' | 'failed' }
  | { readonly type: 'measuring'; readonly share: number }
  | { readonly type: 'too-large'; readonly pages: readonly number[]; readonly limit: number };

const WAYS = ['every', 'pages', 'bookmarks', 'size'] as const;
type Way = (typeof WAYS)[number];

/** Beside the pages of a split: the ways to make the files at once, and undo, redo and clearing. */
export function PartsTools({
  pages,
  onEdit,
  onPartsBySize,
}: PanelProps & { readonly onPartsBySize: ToolModel['partsBySize'] }) {
  const { t } = useLanguage();
  const waysId = useId();
  const [way, setWay] = useState<Way>('every');
  const [every, setEvery] = useState(2);
  const [limit, setLimit] = useState(FIRST_LIMIT);
  const [note, setNote] = useState<Note>();
  const isMeasuring = note?.type === 'measuring';
  const edit = (change: PartEdit) => {
    onEdit({ type: 'parts', edit: change });
  };
  const startBySize = async () => {
    const maxBytes = Math.round(limit * MB);
    setNote({ type: 'measuring', share: 0 });
    const found = await onPartsBySize(maxBytes, (share) => {
      setNote({ type: 'measuring', share });
    });
    if (found === undefined) {
      setNote({ type: 'failed' });
      return;
    }
    const { parts, tooLarge } = found;
    setNote(
      tooLarge.length === 0 ? undefined : { type: 'too-large', pages: tooLarge, limit: maxBytes },
    );
    edit({ type: 'preset', preset: 'size', parts });
  };
  const count = pages.items.length;
  /** Each way to make the files at once, with the field that belongs to it. */
  const ways: Record<Way, { label: string; field?: ComponentChildren; act: () => void }> = {
    every: {
      label: t('parts.every'),
      field: (
        <NumberInput
          label={t('parts.everyCount')}
          value={every}
          min={1}
          max={Math.max(count, 1)}
          isInteger
          whenEmpty={1}
          onChange={setEvery}
        />
      ),
      act: () => {
        setNote(undefined);
        edit({ type: 'preset', preset: 'every', every });
      },
    },
    pages: {
      label: t('parts.single'),
      act: () => {
        setNote(undefined);
        edit({ type: 'preset', preset: 'pages' });
      },
    },
    bookmarks: {
      label: t('parts.bookmarks'),
      act: () => {
        setNote(pages.chapters.length === 0 ? { type: 'no-bookmarks' } : undefined);
        edit({ type: 'preset', preset: 'bookmarks' });
      },
    },
    size: {
      label: t('parts.bySize'),
      field: (
        <NumberInput
          label={t('parts.sizeLimit')}
          value={limit}
          min={0.1}
          max={500}
          isInteger={false}
          whenEmpty={FIRST_LIMIT}
          onChange={setLimit}
        />
      ),
      act: () => void startBySize(),
    },
  };
  const button = (label: string, onClick: () => void) => (
    <button
      type="button"
      class="button"
      data-kind="plain"
      aria-disabled={isMeasuring}
      onClick={() => {
        // The parts being worked out would replace what is made now.
        if (!isMeasuring) onClick();
      }}
    >
      {label}
    </button>
  );
  return (
    <>
      <fieldset class="ways">
        <legend>{t('parts.quick')}</legend>
        {WAYS.map((name) => {
          const { label, field, act } = ways[name];
          return (
            <div key={name} class="way" data-way={name} data-chosen={name === way}>
              <label class="choice">
                <input
                  type="radio"
                  name={waysId}
                  checked={name === way}
                  onChange={() => {
                    setWay(name);
                  }}
                />
                {label}
              </label>
              {name === way && (
                <div class="way-content">
                  {field}
                  {button(t('parts.apply'), act)}
                </div>
              )}
            </div>
          );
        })}
      </fieldset>
      <NoteLine note={note} />
      <HistoryTools pages={pages} onEdit={onEdit}>
        {button(t('parts.clear'), () => {
          setNote(undefined);
          edit({ type: 'clear' });
        })}
      </HistoryTools>
    </>
  );
}

function NoteLine({ note }: { readonly note: Note | undefined }) {
  const { locale, t, parts } = useLanguage();
  const id = useId();
  // Always there, so that screen readers notice what appears in it.
  return (
    <div class="parts-note" aria-live="polite">
      {note?.type === 'measuring' && (
        <>
          <p id={id}>{t('parts.measuring')}</p>
          <progress class="progress" aria-labelledby={id} value={note.share} max={1} />
        </>
      )}
      {note?.type === 'no-bookmarks' && <p class="problem">{t('pages.noBookmarks')}</p>}
      {note?.type === 'failed' && <p class="problem">{t('error.engine-failure')}</p>}
      {note?.type === 'too-large' && (
        <p class="warning">
          <Parts
            of={parts('parts.tooLarge', {
              count: note.pages.length,
              pages: someRanges(note.pages),
              size: formatBytes(locale, note.limit),
            })}
          />
        </p>
      )}
    </div>
  );
}

/** The first of many runs of pages, such as "1-3, 8, 10…". */
function someRanges(pages: readonly number[]): string {
  const runs = formatRanges(pages).split(', ');
  return `${runs.slice(0, NAMED_RUNS).join(', ')}${runs.length > NAMED_RUNS ? '…' : ''}`;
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
  const isBeside = useIsBeside();
  const row = isBeside ? ROW.beside : ROW.below;
  const [{ top, height }, setSeen] = useState({ top: 0, height: row * ROWS_IN_VIEW });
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
      <div
        ref={scroller}
        class="part-scroller"
        style={isBeside ? {} : { blockSize: `${String(Math.min(total, ROWS_IN_VIEW) * row)}px` }}
      >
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
