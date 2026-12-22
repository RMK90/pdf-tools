import { locales } from '@pdf-tools/i18n';
import type { PageGridSetup } from '@pdf-tools/tools';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icon } from './icon.tsx';
import type { PageImages } from './model.ts';
import type { PageEdit, PageItem, PagesState, PageShape } from './pages.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  readonly images: PageImages;
  /** Of the file, for the name of the grid. */
  readonly name: string;
  /** Whether choosing pages does anything now. Splitting every few pages, for example, does not. */
  readonly canChoose: boolean;
  /** Pages, from 0, at which the parts of a split begin, when the split decides them. */
  readonly partStarts?: readonly number[] | undefined;
  readonly onEdit: (edit: PageEdit) => void;
}

/** Cells are at least this wide, so that two fit side by side on the narrowest phone. */
const MIN_CELL = 128;
/** Below the picture: the number of the page. */
const LABEL_BLOCK = 32;
/** Around the picture, on both sides together: twice the padding of .page-cell. */
const CELL_PADDING = 16;
/** Rows drawn above and below the visible ones, so that scrolling shows no gaps. */
const SPARE_ROWS = 2;
/** Pictures asked for beyond the visible rows, so that they are ready when scrolled to. */
const AHEAD_ROWS = 4;
/** Movement of the pointer, in pixels, after which a press on a page becomes a drag. */
const DRAG_START = 6;

interface Layout {
  readonly columns: number;
  readonly cell: number;
  readonly row: number;
}

interface Drag {
  readonly pointer: number;
  readonly from: number;
  readonly x: number;
  readonly y: number;
  readonly isMoving: boolean;
  readonly to: number;
}

/**
 * The pages of the file, as many as there are. Only the rows in view are drawn, inside a box of
 * fixed height, so that the height of the frame says nothing about the number of pages.
 */
export function PageGrid({ pages, setup, images, name, canChoose, partStarts, onEdit }: Props) {
  const { locale, t, parts } = useLanguage();
  /** The number of the part that begins at a page. */
  const partAt = useMemo(
    () => new Map((partStarts ?? []).map((page, index) => [page, index + 1])),
    [partStarts],
  );
  const { dir } = locales[locale];
  const keysId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ width: 0, height: 0, topRow: 0, bottomRow: 0 });
  const [focus, setFocus] = useState(0);
  const [drag, setDrag] = useState<Drag>();
  const wasDragged = useRef(false);
  // Pictures that arrive together are shown together, once per frame.
  const [, setVersion] = useState(0);
  useEffect(() => {
    let frame = 0;
    const stop = images.subscribe(() => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setVersion((version) => version + 1);
      });
    });
    return () => {
      stop();
      cancelAnimationFrame(frame);
    };
  }, [images]);
  /** Draws again only when other rows come into view, not on every step of a scroll. */
  const follow = (element: HTMLElement) => {
    const next = viewOf(element);
    setView((current) =>
      Object.entries(next).every(([key, value]) => current[key as keyof View] === value)
        ? current
        : next,
    );
  };

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    const measure = () => {
      follow(element);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const { items } = pages;
  const count = items.length;
  const layout = layoutFor(view.width);
  const rowCount = Math.ceil(count / layout.columns);
  const firstRow = Math.max(0, view.topRow - SPARE_ROWS);
  const lastRow = Math.min(rowCount - 1, view.bottomRow + SPARE_ROWS);
  const focused = Math.min(focus, count - 1);

  // The pictures in view first, from the top, then those just below and above.
  const { topRow: visibleFirst, bottomRow: visibleLast } = view;
  const wanted = wantedPages(items, layout.columns, visibleFirst, visibleLast, rowCount);
  const wantedKey = wanted.join(',');
  useEffect(() => {
    if (view.width > 0) images.want(wanted);
    // The list itself is new on every drawing; what matters is what it holds.
  }, [images, wantedKey, view.width]);
  useEffect(
    () => () => {
      images.want([]);
    },
    [images],
  );

  /** Puts the focus on a page, scrolling it into view first if it is not drawn yet. */
  const pendingFocus = useRef<number | undefined>(undefined);
  const moveFocus = (position: number) => {
    const target = Math.min(Math.max(position, 0), count - 1);
    setFocus(target);
    pendingFocus.current = target;
    const element = scroller.current;
    if (element === null) return;
    const top = Math.floor(target / layout.columns) * layout.row;
    if (top < element.scrollTop) element.scrollTop = top;
    else if (top + layout.row > element.scrollTop + element.clientHeight) {
      element.scrollTop = top + layout.row - element.clientHeight;
    }
  };
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (target === undefined) return;
    const cell = grid.current?.querySelector<HTMLElement>(`[data-position="${String(target)}"]`);
    if (cell === null || cell === undefined) return;
    pendingFocus.current = undefined;
    // The grid has scrolled it into view; the page around may still have to.
    cell.focus();
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const forward = dir === 'rtl' ? -1 : 1;
    const perPage = Math.max(1, Math.floor(view.height / layout.row)) * layout.columns;
    const steps: Record<string, number | undefined> = {
      ArrowRight: forward,
      ArrowLeft: -forward,
      ArrowDown: layout.columns,
      ArrowUp: -layout.columns,
      PageDown: perPage,
      PageUp: -perPage,
    };
    const rowStart = focused - (focused % layout.columns);
    const targets: Record<string, number | undefined> = {
      Home: event.ctrlKey ? 0 : rowStart,
      End: event.ctrlKey ? count - 1 : Math.min(rowStart + layout.columns - 1, count - 1),
    };
    const step = steps[event.key];
    const target = step === undefined ? targets[event.key] : focused + step;
    if (target !== undefined) {
      event.preventDefault();
      const to = Math.min(Math.max(target, 0), count - 1);
      if (event.altKey && setup.canMove) {
        onEdit({ type: 'move', from: focused, to });
      } else if (event.shiftKey && canChoose) {
        moveFocus(to);
        onEdit({ type: 'extend', position: to });
        return;
      }
      moveFocus(to);
      return;
    }
    const isCommand = event.ctrlKey || event.metaKey;
    if (canChoose && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      onEdit({ type: 'toggle', position: focused });
    } else if (canChoose && isCommand && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      onEdit({ type: 'select', which: 'all' });
    } else if (canChoose && event.key === 'Escape') {
      onEdit({ type: 'select', which: 'none' });
    } else if (setup.canRotate && !isCommand && event.key.toLowerCase() === 'r') {
      event.preventDefault();
      onEdit({ type: 'rotate', pages: [focused], turn: event.shiftKey ? -90 : 90 });
    } else if (setup.choice === 'remove' && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault();
      onEdit({ type: 'toggle', position: focused });
    }
  };

  /** The position under the pointer, as the grid fills from inline-start. */
  const positionAt = (x: number, y: number) => {
    const rect = grid.current?.getBoundingClientRect();
    if (rect === undefined) return 0;
    const fromStart = dir === 'rtl' ? rect.right - x : x - rect.left;
    const column = Math.min(Math.max(Math.floor(fromStart / layout.cell), 0), layout.columns - 1);
    const row = Math.max(Math.floor((y - rect.top) / layout.row), 0);
    return Math.min(row * layout.columns + column, count - 1);
  };

  const cellEvents = (position: number) => ({
    onClick: (event: MouseEvent) => {
      if (wasDragged.current) {
        wasDragged.current = false;
        return;
      }
      if ((event.target as Element).closest('button') !== null) return;
      setFocus(position);
      if (!canChoose) return;
      onEdit(event.shiftKey ? { type: 'extend', position } : { type: 'toggle', position });
    },
    onPointerDown: (event: PointerEvent & { readonly currentTarget: HTMLElement }) => {
      if (!setup.canMove || event.button !== 0) return;
      const target = event.target as Element;
      // A finger elsewhere on the page scrolls the grid.
      const isHandle = target.closest('[data-handle]') !== null;
      if (!isHandle && event.pointerType !== 'mouse') return;
      if (!isHandle && target.closest('button') !== null) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const { pointerId: pointer, clientX: x, clientY: y } = event;
      setDrag({ pointer, from: position, x, y, isMoving: false, to: position });
    },
    onPointerMove: (event: PointerEvent) => {
      if (drag?.pointer !== event.pointerId) return;
      const { clientX: x, clientY: y } = event;
      const isMoving = drag.isMoving || Math.hypot(x - drag.x, y - drag.y) > DRAG_START;
      if (!isMoving) return;
      scrollNearEdge(scroller.current, y);
      setDrag({ ...drag, isMoving, to: positionAt(x, y) });
    },
    onPointerUp: (event: PointerEvent) => {
      if (drag?.pointer !== event.pointerId) return;
      setDrag(undefined);
      if (!drag.isMoving) return;
      wasDragged.current = true;
      if (drag.to !== drag.from) {
        onEdit({ type: 'move', from: drag.from, to: drag.to });
        setFocus(drag.to);
      }
    },
    onPointerCancel: () => {
      setDrag(undefined);
    },
  });

  const rows = [];
  for (let row = firstRow; row <= lastRow; row++) {
    const cells = [];
    for (let column = 0; column < layout.columns; column++) {
      const position = row * layout.columns + column;
      const item = items[position];
      if (item === undefined) break;
      const isMarked = setup.choice === 'remove' && pages.selected.has(item.page);
      const part = partAt.get(item.page);
      const partId = `${keysId}-part-${String(item.page)}`;
      const dropSide =
        drag?.isMoving === true && drag.to === position && drag.to !== drag.from
          ? drag.to > drag.from
            ? 'after'
            : 'before'
          : undefined;
      cells.push(
        <div
          key={item.page}
          role="gridcell"
          class="page-cell"
          data-position={position}
          aria-selected={canChoose ? pages.selected.has(item.page) : undefined}
          aria-label={t('pages.page', { number: item.page + 1 })}
          aria-describedby={isMarked ? `${keysId}-mark` : part === undefined ? undefined : partId}
          aria-colindex={column + 1}
          tabIndex={position === focused ? 0 : -1}
          data-marked={isMarked}
          data-dragged={drag?.isMoving === true && drag.from === position}
          data-drop={dropSide}
          {...cellEvents(position)}
        >
          <Sheet
            item={item}
            shape={pages.shapes[item.page]}
            url={images.get(item.page)}
            box={layout.cell - CELL_PADDING}
          />
          <span class="page-number" aria-hidden="true">
            {item.page + 1}
          </span>
          {/* A state, not a part of the name: drawn by CSS, read from the description. */}
          {isMarked && <span class="page-mark" data-text={t('pages.willGo')} />}
          {part !== undefined && (
            <>
              <span class="page-part" data-text={t('pages.part', { number: part })} />
              <span id={partId} hidden>
                {t('pages.partStart', { number: part })}
              </span>
            </>
          )}
          {setup.canRotate && (
            <button
              type="button"
              class="icon-button page-action"
              tabIndex={-1}
              aria-label={t('pages.rotatePage', { number: item.page + 1 })}
              onClick={() => {
                setFocus(position);
                onEdit({ type: 'rotate', pages: [position], turn: 90 });
              }}
            >
              <Icon name="rotate" />
            </button>
          )}
          {setup.canMove && (
            <span class="handle page-handle" data-handle aria-hidden="true">
              <Icon name="handle" />
            </span>
          )}
        </div>,
      );
    }
    rows.push(
      <div
        key={row}
        role="row"
        class="page-row"
        aria-rowindex={row + 1}
        style={{
          insetBlockStart: `${String(row * layout.row)}px`,
          gridTemplateColumns: `repeat(${String(layout.columns)}, 1fr)`,
          blockSize: `${String(layout.row)}px`,
        }}
      >
        {cells}
      </div>,
    );
  }

  const chosen = pages.selected.size;
  return (
    <section class="pages" aria-label={t('pages.label', { name })}>
      {canChoose && <RangeField pages={pages} onEdit={onEdit} />}
      {canChoose && (
        <div role="group" aria-label={t('pages.choose')} class="page-tools">
          {(['all', 'none', 'odd', 'even', 'invert'] as const).map((which) => (
            <button
              key={which}
              type="button"
              class="button"
              data-kind="plain"
              onClick={() => {
                onEdit({ type: 'select', which });
              }}
            >
              {t(`pages.${which}`)}
            </button>
          ))}
        </div>
      )}
      {setup.canRotate && (
        <div class="page-tools">
          {([-90, 90] as const).map((turn) => (
            <button
              key={turn}
              type="button"
              class="button"
              data-kind="plain"
              onClick={() => {
                onEdit({ type: 'rotate', pages: chosenPositions(pages) ?? 'all', turn });
              }}
            >
              {t(turn < 0 ? 'pages.rotateLeft' : 'pages.rotateRight')}
            </button>
          ))}
          <p class="hint">
            {chosen === 0 ? (
              t('pages.actsOnAll')
            ) : (
              <Parts of={parts('pages.actsOn', { count: chosen })} />
            )}
          </p>
        </div>
      )}
      {setup.canMove && <MoveTo count={count} canMove={chosen > 0} onEdit={onEdit} />}
      {setup.choice === 'remove' && (
        <span id={`${keysId}-mark`} hidden>
          {t('pages.willGo')}
        </span>
      )}
      {partStarts !== undefined && (
        <p class="page-parts" aria-live="polite">
          <Parts of={parts('pages.parts', { count: partStarts.length })} />
        </p>
      )}
      <p id={keysId} class="hint">
        {t('pages.keys')}
        {setup.canRotate && ` ${t('pages.keysRotate')}`}
        {setup.canMove && ` ${t('pages.keysMove')}`}
      </p>
      <div
        class="page-scroller"
        ref={scroller}
        onScroll={({ currentTarget }) => {
          follow(currentTarget);
        }}
      >
        <div
          ref={grid}
          role="grid"
          class="page-grid"
          aria-label={t('pages.label', { name })}
          aria-describedby={keysId}
          aria-multiselectable={canChoose ? true : undefined}
          aria-rowcount={rowCount}
          aria-colcount={layout.columns}
          style={{ blockSize: `${String(rowCount * layout.row)}px` }}
          onKeyDown={onKeyDown}
        >
          {rows}
        </div>
      </div>
    </section>
  );
}

interface SheetProps {
  readonly item: PageItem;
  readonly shape: PageShape | undefined;
  readonly url: string | undefined;
  /** The side of the square that holds the sheet, in pixels. */
  readonly box: number;
}

function Sheet({ item, shape, url, box }: SheetProps) {
  const { width = 1, height = 1 } = shape ?? {};
  // The sheet fills the square, whichever way it is turned. Sizes are exact, because percentages
  // of a box sized by its aspect ratio are read differently by each browser.
  const side = Math.max(box, 0);
  const scale = side / Math.max(width, height);
  const style = {
    inlineSize: `${String(Math.round(width * scale))}px`,
    blockSize: `${String(Math.round(height * scale))}px`,
    rotate: `${String(item.rotation)}deg`,
  };
  return (
    <div class="page-frame" style={{ blockSize: `${String(side)}px` }}>
      <div class="page-sheet" style={style}>
        {url === undefined ? (
          <span class="page-placeholder" aria-hidden="true">
            {item.page + 1}
          </span>
        ) : (
          <img src={url} alt="" draggable={false} decoding="async" />
        )}
      </div>
    </div>
  );
}

function RangeField({ pages, onEdit }: { pages: PagesState; onEdit: (edit: PageEdit) => void }) {
  const { t } = useLanguage();
  const id = useId();
  const { rangeError: problem } = pages;
  return (
    <div class="number page-ranges">
      <label for={id}>{t('pages.ranges')}</label>
      <input
        id={id}
        class="text-input"
        type="text"
        dir="ltr"
        inputMode="text"
        autoComplete="off"
        spellcheck={false}
        value={pages.rangeText}
        aria-invalid={problem !== undefined}
        aria-describedby={`${id}-hint ${id}-problem`}
        onInput={({ currentTarget }) => {
          onEdit({ type: 'ranges', text: currentTarget.value });
        }}
      />
      <p id={`${id}-hint`} class="hint">
        {t('pages.rangesHint')}
      </p>
      <p id={`${id}-problem`} class="problem" aria-live="polite">
        {problem !== undefined &&
          t(`pages.rangeError.${problem.error}`, { part: problem.part, count: pages.items.length })}
      </p>
    </div>
  );
}

function MoveTo({
  count,
  canMove,
  onEdit,
}: {
  count: number;
  canMove: boolean;
  onEdit: (edit: PageEdit) => void;
}) {
  const { t } = useLanguage();
  const id = useId();
  const [position, setPosition] = useState(1);
  return (
    <div class="page-tools">
      <div class="number">
        <label for={id}>{t('pages.moveTo')}</label>
        <input
          id={id}
          class="text-input"
          type="number"
          min={1}
          max={count}
          step={1}
          value={position}
          onChange={({ currentTarget }) => {
            const entered = Math.round(currentTarget.valueAsNumber);
            const inside = Number.isNaN(entered) ? 1 : Math.min(Math.max(entered, 1), count);
            currentTarget.value = String(inside);
            setPosition(inside);
          }}
        />
      </div>
      <button
        type="button"
        class="button"
        data-kind="plain"
        disabled={!canMove}
        onClick={() => {
          onEdit({ type: 'move-chosen', to: position - 1 });
        }}
      >
        {t('pages.move')}
      </button>
    </div>
  );
}

interface View {
  readonly width: number;
  readonly height: number;
  /** The first and last rows in view. */
  readonly topRow: number;
  readonly bottomRow: number;
}

function viewOf(element: HTMLElement): View {
  const { scrollTop, clientWidth: width, clientHeight: height } = element;
  const { row } = layoutFor(width);
  return {
    width,
    height,
    topRow: Math.floor(scrollTop / row),
    bottomRow: Math.ceil((scrollTop + height) / row),
  };
}

function layoutFor(width: number): Layout {
  const columns = Math.max(2, Math.floor(width / MIN_CELL));
  const cell = width > 0 ? width / columns : MIN_CELL;
  return { columns, cell, row: Math.round(cell + LABEL_BLOCK) };
}

/** The pages in view, from the top, then those below and above them. */
function wantedPages(
  items: readonly PageItem[],
  columns: number,
  first: number,
  last: number,
  rowCount: number,
): number[] {
  const rows = [];
  for (let row = Math.max(first, 0); row <= Math.min(last, rowCount - 1); row++) rows.push(row);
  for (let ahead = 1; ahead <= AHEAD_ROWS; ahead++) {
    if (last + ahead < rowCount) rows.push(last + ahead);
    if (first - ahead >= 0) rows.push(first - ahead);
  }
  return rows.flatMap((row) =>
    items.slice(row * columns, (row + 1) * columns).map(({ page }) => page),
  );
}

/** The positions of the chosen pages, or undefined when none is chosen. */
function chosenPositions({ items, selected }: PagesState): number[] | undefined {
  const positions = items.flatMap(({ page }, position) => (selected.has(page) ? [position] : []));
  return positions.length === 0 ? undefined : positions;
}

/** Scrolls the grid while a page is dragged near its top or bottom edge. */
function scrollNearEdge(element: HTMLElement | null, y: number): void {
  if (element === null) return;
  const { top, bottom } = element.getBoundingClientRect();
  const edge = 48;
  if (y < top + edge) element.scrollTop -= edge / 2;
  else if (y > bottom - edge) element.scrollTop += edge / 2;
}
