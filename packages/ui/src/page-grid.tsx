import { locales } from '@pdf-tools/i18n';
import type { PageGridSetup } from '@pdf-tools/tools';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Picture } from './file-list.tsx';
import { Icon, type IconName } from './icon.tsx';
import type { PageImages, Thumbnail, ToolModel } from './model.ts';
import {
  editPages,
  type PageEdit,
  type PageItem,
  type PagesState,
  type PageShape,
} from './pages.ts';
import { HistoryTools, PART_COLOURS } from './history-tools.tsx';
import { PartsList, PartsTools } from './parts-panel.tsx';
import { partOfPages, type PartEdit } from './split-parts.ts';
import { Parts, useLanguage } from './text.tsx';

interface Props {
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  readonly images: PageImages;
  /** Of the file, for the name of the grid. */
  readonly name: string;
  readonly onEdit: (edit: PageEdit) => void;
  readonly onPartsBySize: ToolModel['partsBySize'];
}

export type PageSize = 'small' | 'medium' | 'large';
const PAGE_SIZES: readonly PageSize[] = ['small', 'medium', 'large'];
/**
 * The narrowest a cell gets at each size. Two cells fit side by side on the narrowest phone, and
 * a small one still holds two 44-pixel buttons.
 */
const MIN_CELLS: Record<PageSize, number> = { small: 104, medium: 128, large: 200 };
/** Chosen for as long as the frame is open, and never stored. */
let rememberedSize: PageSize = 'medium';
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
/** How long a finger rests on a page before it picks the page up, in milliseconds. */
const HOLD_TIME = 450;

interface Layout {
  readonly columns: number;
  readonly cell: number;
  readonly row: number;
}

/** Pages being carried to a new place. */
interface Drag {
  readonly pointer: number;
  readonly from: number;
  /** The chosen pages, when the page picked up is one of several chosen ones. */
  readonly isGroup: boolean;
  readonly x: number;
  readonly y: number;
  /** Where the pointer is now. */
  readonly atX: number;
  readonly atY: number;
  readonly isMoving: boolean;
  readonly to: number;
  /**
   * Picked up by a finger held on the page. It follows touch events: the browser may cancel the
   * pointer of a finger once it moves, even though the page does not scroll.
   */
  readonly byTouch?: boolean;
}

/** A mouse drawn across pages, to put them all in the active part. */
interface Sweep {
  readonly pointer: number;
  readonly from: number;
  readonly to: number;
  readonly isMoving: boolean;
}

interface Hold {
  readonly pointer: number;
  readonly position: number;
  readonly x: number;
  readonly y: number;
  readonly timer: ReturnType<typeof setTimeout>;
}

/**
 * The pages of the file, as many as there are. Only the rows in view are drawn, inside a box of
 * fixed height, so that the height of the frame says nothing about the number of pages.
 */
export function PageGrid({ pages, setup, images, name, onEdit, onPartsBySize }: Props) {
  const { locale, t, parts } = useLanguage();
  const { dir } = locales[locale];
  const keysId = useId();
  const sizeId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ width: 0, height: 0, top: 0 });
  const [size, setSize] = useState(rememberedSize);
  const [focus, setFocus] = useState(0);
  const [drag, setDrag] = useState<Drag>();
  const [sweep, setSweep] = useState<Sweep>();
  const [preview, setPreview] = useState<number>();
  const [said, setSaid] = useState('');
  const hold = useRef<Hold>(undefined);
  const wasDragged = useRef(false);
  const pointerType = useRef('mouse');
  /** The page that Shift extends a run of pages from, in a split. */
  const anchor = useRef<number>(undefined);
  const isParts = setup.choice === 'parts';
  const canChoose = !isParts;
  const canDelete = setup.canDelete === true;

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

  const minCell = MIN_CELLS[size];
  /** Draws again only when other rows come into view, not on every step of a scroll. */
  const follow = (element: HTMLElement) => {
    const next = viewOf(element);
    setView((current) =>
      current.width === next.width && current.height === next.height && current.top === next.top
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

  // While pages are carried, the grid shows where they would land, and the pages around move
  // aside to make room.
  const dragEdit = (current: Drag): PageEdit =>
    current.isGroup
      ? { type: 'move-chosen', to: current.to }
      : { type: 'move', from: current.from, to: current.to };
  const shown = drag?.isMoving === true ? editPages(pages, dragEdit(drag)).state : pages;
  const { items } = shown;
  const count = items.length;
  // Large pages may fill the width of a phone, one to a row.
  const layout = layoutFor(view.width, minCell, size === 'large' ? 1 : 2);
  const rowCount = Math.ceil(count / layout.columns);
  const topRow = Math.floor(view.top / layout.row);
  const bottomRow = Math.ceil((view.top + view.height) / layout.row);
  const firstRow = Math.max(0, topRow - SPARE_ROWS);
  const lastRow = Math.min(rowCount - 1, bottomRow + SPARE_ROWS);
  const focused = Math.min(focus, count - 1);

  // The pictures in view first, from the top, then those just below and above.
  const wanted = wantedPages(items, layout.columns, topRow, bottomRow, rowCount);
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

  /** Shows a page, scrolling it into view, and puts the focus on it if asked. */
  const pendingFocus = useRef<number | undefined>(undefined);
  /** The larger view has closed, and by the next drawing the person may be somewhere else. */
  const afterPreview = useRef(false);
  const moveFocus = (position: number, takesFocus = true) => {
    const target = Math.min(Math.max(position, 0), count - 1);
    setFocus(target);
    if (takesFocus) pendingFocus.current = target;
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
    const active = cell.ownerDocument.activeElement;
    const isElsewhere =
      active !== null && active !== cell.ownerDocument.body && !grid.current?.contains(active);
    const mayTake = !(afterPreview.current && isElsewhere);
    afterPreview.current = false;
    if (mayTake) cell.focus();
  });
  // A new size keeps the page with the focus in view.
  useLayoutEffect(() => {
    moveFocus(focused, false);
  }, [size]);

  const editParts = (edit: PartEdit) => {
    onEdit({ type: 'parts', edit });
  };
  /** The positions that the buttons of a tile act on: the chosen pages, or the focused one. */
  const targets = () => {
    const chosen = chosenPositions(pages);
    return chosen !== undefined && chosen.includes(focused) ? chosen : [focused];
  };
  /** Moves pages, and keeps the focused page in view where it went. */
  const moveBy = (positions: readonly number[], step: number) => {
    const [first = 0] = positions;
    const edit: PageEdit =
      positions.length > 1
        ? { type: 'move-chosen', to: first + step }
        : { type: 'move', from: first, to: first + step };
    const page = pages.items[focused]?.page;
    onEdit(edit);
    const after = editPages(pages, edit).state.items.findIndex((item) => item.page === page);
    if (after >= 0) moveFocus(after, false);
  };

  const cancelHold = () => {
    if (hold.current !== undefined) clearTimeout(hold.current.timer);
    hold.current = undefined;
  };
  const cancelCarrying = () => {
    cancelHold();
    if (drag?.isMoving === true || sweep?.isMoving === true) setSaid(t('pages.dropCancelled'));
    wasDragged.current = drag?.isMoving === true || sweep?.isMoving === true;
    setDrag(undefined);
    setSweep(undefined);
  };
  // Escape puts carried pages back, wherever the focus is.
  useEffect(() => {
    if (drag === undefined && sweep === undefined) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      cancelCarrying();
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
    };
  });
  // A finger that carries a page must not scroll the grid at the same time.
  useEffect(() => {
    const element = grid.current;
    if (element === null) return undefined;
    const onTouchMove = (event: TouchEvent) => {
      if (isCarrying.current) event.preventDefault();
    };
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      element.removeEventListener('touchmove', onTouchMove);
    };
  }, []);
  // The page a finger carries moves to another row, as another element. The finger's events
  // stay with the element it touched first, which no longer sits in the grid, so they are
  // followed there.
  const touched = useRef<HTMLElement>(undefined);
  useEffect(() => {
    const element = touched.current;
    if (drag?.byTouch !== true || element === undefined) return undefined;
    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      const [touch] = event.touches;
      if (touch !== undefined) byFinger.current.move(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const [touch] = event.changedTouches;
      if (touch !== undefined) byFinger.current.drop(touch.clientX, touch.clientY);
    };
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd);
    element.addEventListener('touchcancel', onTouchEnd);
    return () => {
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [drag?.byTouch]);
  const isCarrying = useRef(false);
  isCarrying.current = drag?.isMoving === true && drag.byTouch === true;
  // Near the top or bottom of the grid, it scrolls while pages are carried.
  useEffect(() => {
    if (drag?.isMoving !== true) return undefined;
    let frame = requestAnimationFrame(function step() {
      const element = scroller.current;
      if (element !== null && scrollNearEdge(element, drag.atY)) {
        const to = positionAt(drag.atX, drag.atY);
        if (to !== drag.to) setDrag({ ...drag, to });
      }
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [drag]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && (drag !== undefined || sweep !== undefined)) return;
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
    const ends: Record<string, number | undefined> = {
      Home: event.ctrlKey ? 0 : rowStart,
      End: event.ctrlKey ? count - 1 : Math.min(rowStart + layout.columns - 1, count - 1),
    };
    const step = steps[event.key];
    const target = step === undefined ? ends[event.key] : focused + step;
    const page = items[focused]?.page ?? 0;
    if (target !== undefined) {
      event.preventDefault();
      const to = Math.min(Math.max(target, 0), count - 1);
      if (event.altKey && setup.canMove) {
        onEdit({ type: 'move', from: focused, to });
      } else if (event.shiftKey && isParts) {
        const from = anchor.current ?? page;
        anchor.current = from;
        editParts({ type: 'add-run', from, to: items[to]?.page ?? to });
      } else if (event.shiftKey && canChoose) {
        onEdit({ type: 'extend', position: to });
      } else {
        anchor.current = undefined;
      }
      moveFocus(to);
      return;
    }
    const isCommand = event.ctrlKey || event.metaKey;
    const letter = letterOf(event);
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (isParts) {
        anchor.current = page;
        editParts({ type: 'toggle', page });
      } else {
        onEdit({ type: 'toggle', position: focused });
      }
    } else if (isParts && !isCommand && letter === 'n') {
      event.preventDefault();
      anchor.current = page;
      editParts({ type: 'new-part', page });
    } else if (canChoose && isCommand && letter === 'a') {
      event.preventDefault();
      onEdit({ type: 'select', which: 'all' });
    } else if (canChoose && event.key === 'Escape') {
      onEdit({ type: 'select', which: 'none' });
    } else if (setup.canRotate && !isCommand && letter === 'r') {
      event.preventDefault();
      onEdit({ type: 'rotate', pages: [focused], turn: event.shiftKey ? -90 : 90 });
    } else if (!isCommand && letter === 'p') {
      event.preventDefault();
      setPreview(focused);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      if (setup.choice === 'remove') {
        event.preventDefault();
        onEdit({ type: 'toggle', position: focused });
      } else if (canDelete) {
        event.preventDefault();
        onEdit({ type: 'remove', positions: targets() });
      }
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
  const capture = (pointer: number) => {
    try {
      grid.current?.setPointerCapture(pointer);
    } catch {
      // A pointer made up by a test cannot be captured, and needs no capture.
    }
  };
  const positionOf = (event: Event) => {
    const cell = (event.target as Element).closest<HTMLElement>('[data-position]');
    return cell === null ? undefined : Number(cell.dataset['position']);
  };

  const onPointerDown = (event: PointerEvent) => {
    pointerType.current = event.pointerType;
    wasDragged.current = false;
    if (event.button !== 0) return;
    const position = positionOf(event);
    if (position === undefined) return;
    const target = event.target as Element;
    const isHandle = target.closest('[data-handle]') !== null;
    if (!isHandle && target.closest('button') !== null) return;
    const { pointerId: pointer, clientX: x, clientY: y } = event;
    if (setup.canMove) {
      const item = pages.items[position];
      const isGroup =
        item !== undefined && pages.selected.has(item.page) && pages.selected.size > 1;
      const picked = { pointer, from: position, isGroup, x, y, atX: x, atY: y, to: position };
      if (event.pointerType === 'mouse' || isHandle) {
        setDrag({ ...picked, isMoving: false });
        return;
      }
      // A finger elsewhere on the page scrolls the grid, unless it rests on the page first.
      cancelHold();
      touched.current = target as HTMLElement;
      const timer = setTimeout(() => {
        hold.current = undefined;
        setDrag({ ...picked, isMoving: true, byTouch: true });
      }, HOLD_TIME);
      hold.current = { pointer, position, x, y, timer };
      return;
    }
    if (isParts && event.pointerType === 'mouse') {
      setSweep({ pointer, from: position, to: position, isMoving: false });
    }
  };
  const onPointerMove = (event: PointerEvent) => {
    const { pointerId, clientX: x, clientY: y } = event;
    const held = hold.current;
    if (held?.pointer === pointerId && Math.hypot(x - held.x, y - held.y) > DRAG_START) {
      cancelHold();
    }
    if (drag?.pointer === pointerId && drag.byTouch !== true) {
      // Only once it moves: a press that does not move stays a click on its page.
      if (!drag.isMoving && Math.hypot(x - drag.x, y - drag.y) <= DRAG_START) return;
      if (!drag.isMoving) capture(pointerId);
      carryTo(drag, x, y);
    } else if (sweep?.pointer === pointerId) {
      const to = positionAt(x, y);
      if (to === sweep.to) return;
      if (!sweep.isMoving) capture(pointerId);
      scrollNearEdge(scroller.current, y);
      setSweep({ ...sweep, to, isMoving: true });
    }
  };
  const onPointerUp = (event: PointerEvent) => {
    if (hold.current?.pointer === event.pointerId) cancelHold();
    if (drag?.pointer === event.pointerId && drag.byTouch !== true) {
      drop(drag, event.clientX, event.clientY);
    } else if (sweep?.pointer === event.pointerId) {
      setSweep(undefined);
      if (!sweep.isMoving) return;
      wasDragged.current = true;
      const from = items[sweep.from]?.page ?? sweep.from;
      const to = items[sweep.to]?.page ?? sweep.to;
      editParts({ type: 'add-run', from, to });
      anchor.current = to;
      moveFocus(sweep.to);
    }
  };
  const carryTo = (current: Drag, x: number, y: number) => {
    setDrag({ ...current, isMoving: true, atX: x, atY: y, to: positionAt(x, y) });
  };
  const drop = (current: Drag, x: number, y: number) => {
    setDrag(undefined);
    if (!current.isMoving) return;
    wasDragged.current = true;
    // Pages let go of outside the grid go back where they were.
    if (isOutside(scroller.current, x, y)) {
      setSaid(t('pages.dropCancelled'));
      return;
    }
    const moved = editPages(pages, dragEdit(current));
    onEdit(dragEdit(current));
    const page = pages.items[current.from]?.page;
    const landed = moved.state.items.findIndex((item) => item.page === page);
    moveFocus(landed < 0 ? current.to : landed);
  };
  /** What a finger carrying pages does, as of this drawing, for the listeners of touch events. */
  const byFinger = useRef<{
    move: (x: number, y: number) => void;
    drop: (x: number, y: number) => void;
  }>({ move: () => undefined, drop: () => undefined });
  byFinger.current = {
    move: (x, y) => {
      if (drag !== undefined) carryTo(drag, x, y);
    },
    drop: (x, y) => {
      if (drag !== undefined) drop(drag, x, y);
    },
  };

  const onClick = (event: MouseEvent) => {
    if (wasDragged.current) {
      wasDragged.current = false;
      return;
    }
    if ((event.target as Element).closest('button') !== null) return;
    const position = positionOf(event);
    const item = position === undefined ? undefined : items[position];
    if (position === undefined || item === undefined) return;
    setFocus(position);
    const isCommand = event.ctrlKey || event.metaKey;
    if (isParts) {
      const { page } = item;
      if (isCommand) editParts({ type: 'new-part', page });
      else if (event.shiftKey && anchor.current !== undefined) {
        editParts({ type: 'add-run', from: anchor.current, to: page });
      } else editParts({ type: 'toggle', page });
      anchor.current = page;
      return;
    }
    // In reorder, a click picks one page; Ctrl or Cmd adds to the choice, Shift adds a run, and
    // a finger adds or takes away one page at a time.
    const picksOne = setup.canMove && pointerType.current === 'mouse';
    if (picksOne && !isCommand && !event.shiftKey) {
      const isOnly = pages.selected.size === 1 && pages.selected.has(item.page);
      if (isOnly) return;
      if (pages.selected.size > 0) onEdit({ type: 'select', which: 'none' });
      onEdit({ type: 'toggle', position });
      return;
    }
    onEdit(event.shiftKey ? { type: 'extend', position } : { type: 'toggle', position });
  };

  // What the cells show.
  const owners = isParts ? partOfPages(pages.plan) : undefined;
  const carried = new Set<number>();
  if (drag?.isMoving === true) {
    const picked = drag.isGroup ? (chosenPositions(pages) ?? []) : [drag.from];
    for (const position of picked) {
      const page = pages.items[position]?.page;
      if (page !== undefined) carried.add(page);
    }
  }
  const swept =
    sweep?.isMoving === true
      ? ([Math.min(sweep.from, sweep.to), Math.max(sweep.from, sweep.to)] as const)
      : undefined;
  /** In reorder, the place of each page in the result, from 1. Deleted pages have none. */
  const places = new Map<number, number>();
  if (setup.canMove) {
    let place = 0;
    for (const item of items) if (item.removed !== true) places.set(item.page, ++place);
  }

  const rows = [];
  for (let row = firstRow; row <= lastRow; row++) {
    const cells = [];
    for (let column = 0; column < layout.columns; column++) {
      const position = row * layout.columns + column;
      const item = items[position];
      if (item === undefined) break;
      const number = item.page + 1;
      const owner = owners?.get(item.page);
      const place = places.get(item.page);
      const isRemoved = item.removed === true;
      const isMarked = (setup.choice === 'remove' && pages.selected.has(item.page)) || isRemoved;
      const label =
        owner !== undefined
          ? t('parts.pageIn', { page: number, part: owner + 1 })
          : place !== undefined
            ? t('pages.pageAt', { page: number, position: place })
            : t('pages.page', { number });
      const isSwept = swept !== undefined && position >= swept[0] && position <= swept[1];
      cells.push(
        <div
          key={item.page}
          role="gridcell"
          class="page-cell"
          data-position={position}
          aria-selected={
            isParts
              ? owner === plan(pages).active
              : canChoose
                ? pages.selected.has(item.page)
                : undefined
          }
          aria-label={label}
          aria-describedby={isMarked ? `${keysId}-mark` : undefined}
          aria-colindex={column + 1}
          tabIndex={position === focused ? 0 : -1}
          data-part={owner === undefined ? undefined : owner % PART_COLOURS}
          data-marked={isMarked}
          data-carried={carried.has(item.page)}
          data-swept={isSwept || undefined}
        >
          <Sheet
            item={item}
            shape={pages.shapes[item.page]}
            url={images.get(item.page)}
            box={layout.cell - CELL_PADDING}
          />
          <span class="page-number" aria-hidden="true">
            {setup.canMove ? (
              <>
                <strong>{place ?? '–'}</strong>
                {place !== number && (
                  <span class="page-was">{t('pages.was', { page: number })}</span>
                )}
              </>
            ) : (
              number
            )}
          </span>
          {/* Drawn by CSS, so that the name of the page is all that its text says. */}
          {owner !== undefined && <span class="part-badge" data-text={owner + 1} />}
          {/* A state, not a part of the name: drawn by CSS, read from the description. */}
          {isMarked && <span class="page-mark" data-text={t('pages.willGo')} />}
          {setup.canRotate && !setup.canMove && (
            <button
              type="button"
              class="icon-button page-action"
              tabIndex={-1}
              aria-label={t('pages.rotatePage', { number })}
              onClick={() => {
                setFocus(position);
                onEdit({ type: 'rotate', pages: [position], turn: 90 });
              }}
            >
              <Icon name="rotate" />
            </button>
          )}
          <button
            type="button"
            class="icon-button page-enlarge"
            tabIndex={-1}
            aria-label={t('pages.enlarge', { number })}
            onClick={() => {
              setFocus(position);
              setPreview(position);
            }}
          >
            <Icon name="enlarge" />
          </button>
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
  const actsOn = (
    <p class="hint">
      {chosen === 0 ? (
        t('pages.actsOnAll')
      ) : (
        <Parts of={parts('pages.actsOn', { count: chosen })} />
      )}
    </p>
  );
  const carriedCount = carried.size;
  const grabbed = drag?.isMoving === true ? pages.items[drag.from] : undefined;
  return (
    <section
      class="pages"
      aria-label={t('pages.label', { name })}
      onKeyDown={(event) => {
        undoKeys(event, onEdit);
      }}
    >
      {isParts && <PartsTools pages={pages} onEdit={onEdit} onPartsBySize={onPartsBySize} />}
      {canChoose && !setup.canMove && <RangeField pages={pages} onEdit={onEdit} />}
      {canChoose && !setup.canMove && (
        <div role="group" aria-label={t('pages.choose')} class="page-tools">
          {(['all', 'none'] as const).map((which) => (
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
          {setup.choice === 'some' && actsOn}
        </div>
      )}
      {setup.canRotate && !setup.canMove && (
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
          {actsOn}
        </div>
      )}
      {setup.canMove && (
        <>
          <HistoryTools pages={pages} onEdit={onEdit}>
            <button
              type="button"
              class="button"
              data-kind="plain"
              onClick={() => {
                onEdit({ type: 'reset' });
              }}
            >
              {t('pages.reset')}
            </button>
          </HistoryTools>
          <TileActions
            pages={pages}
            targets={targets()}
            focused={focused}
            canDelete={canDelete}
            onMove={moveBy}
            onEdit={onEdit}
          />
        </>
      )}
      {(setup.choice === 'remove' || canDelete) && (
        <span id={`${keysId}-mark`} hidden>
          {t('pages.willGo')}
        </span>
      )}
      <p id={keysId} class="hint">
        {isParts ? t('parts.keys') : setup.canMove ? t('pages.keysReorder') : t('pages.keys')}
        {setup.canRotate && !setup.canMove && ` ${t('pages.keysRotate')}`}
        {` ${t('pages.keysPreview')}`}
        {(isParts || setup.canMove) && ` ${t('pages.keysUndo')}`}
      </p>
      <fieldset class="page-size">
        <legend id={sizeId}>{t('pages.size')}</legend>
        {PAGE_SIZES.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={sizeId}
              checked={option === size}
              onChange={() => {
                rememberedSize = option;
                setSize(option);
              }}
            />
            {t(`pages.size.${option}`)}
          </label>
        ))}
      </fieldset>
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
          data-carrying={drag?.isMoving === true || undefined}
          style={{ blockSize: `${String(rowCount * layout.row)}px` }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            cancelHold();
            if (drag?.byTouch !== true) setDrag(undefined);
            setSweep(undefined);
          }}
          onClick={onClick}
          onContextMenu={(event) => {
            // A finger resting on a page picks it up, rather than opening a menu.
            if (setup.canMove && pointerType.current !== 'mouse') event.preventDefault();
          }}
        >
          {rows}
        </div>
      </div>
      {grabbed !== undefined && drag !== undefined && (
        <Carried
          item={grabbed}
          url={images.get(grabbed.page)}
          count={carriedCount}
          x={dir === 'rtl' ? drag.atX - innerWidth : drag.atX}
          y={drag.atY}
        />
      )}
      {isParts && <PartsList pages={pages} onEdit={onEdit} />}
      <p class="visually-hidden" aria-live="polite">
        {said}
      </p>
      {preview !== undefined && (
        <Preview
          pages={pages}
          position={Math.min(preview, count - 1)}
          images={images}
          onMove={setPreview}
          onClose={() => {
            const position = preview;
            setPreview(undefined);
            afterPreview.current = true;
            moveFocus(position);
          }}
        />
      )}
    </section>
  );
}

const plan = (pages: PagesState) => pages.plan;

/** Ctrl or Cmd with Z undoes, and with Shift, or Ctrl with Y, redoes. Text fields keep their own. */
function undoKeys(event: KeyboardEvent, onEdit: (edit: PageEdit) => void): void {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  if ((event.target as Element).closest('input, textarea') !== null) return;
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
function letterOf(event: KeyboardEvent): string | undefined {
  const key = event.key.toLowerCase();
  if (/^[a-z]$/.test(key)) return key;
  return /^Key[A-Z]$/.test(event.code) ? event.code.slice(3).toLowerCase() : undefined;
}

interface TileActionsProps {
  readonly pages: PagesState;
  readonly targets: readonly number[];
  readonly focused: number;
  readonly canDelete: boolean;
  readonly onMove: (positions: readonly number[], step: number) => void;
  readonly onEdit: (edit: PageEdit) => void;
}

/** What can be done to the focused page, or to the chosen ones, by pointer, finger or keyboard. */
function TileActions({ pages, targets, focused, canDelete, onMove, onEdit }: TileActionsProps) {
  const { t, parts } = useLanguage();
  const count = pages.items.length;
  const first = Math.min(...targets);
  const last = Math.max(...targets);
  const areRemoved = targets.every((position) => pages.items[position]?.removed === true);
  const actions = [
    {
      key: 'earlier',
      icon: 'earlier' as IconName,
      text: t('pages.earlier'),
      isPossible: first > 0,
      act: () => {
        onMove(targets, -1);
      },
    },
    {
      key: 'later',
      icon: 'later' as IconName,
      text: t('pages.later'),
      isPossible: last < count - 1,
      act: () => {
        onMove(targets, 1);
      },
    },
    {
      key: 'rotate',
      icon: 'rotate' as IconName,
      text: t('pages.rotateRight'),
      isPossible: true,
      act: () => {
        onEdit({ type: 'rotate', pages: targets, turn: 90 });
      },
    },
    ...(canDelete
      ? [
          {
            key: 'delete',
            icon: 'remove' as IconName,
            text: t(areRemoved ? 'pages.keep' : 'pages.delete'),
            isPossible: true,
            act: () => {
              onEdit({ type: 'remove', positions: targets });
            },
          },
        ]
      : []),
  ];
  const page = (pages.items[focused]?.page ?? 0) + 1;
  return (
    <div
      role="group"
      class="page-tools tile-actions"
      aria-label={
        targets.length > 1
          ? t('pages.actionsForMany', { count: targets.length })
          : t('pages.actionsFor', { page })
      }
    >
      <p class="hint" aria-hidden="true">
        {targets.length > 1 ? (
          <Parts of={parts('pages.actionsForMany', { count: targets.length })} />
        ) : (
          t('pages.actionsFor', { page })
        )}
      </p>
      {actions.map(({ key, icon, text, isPossible, act }) => (
        <button
          key={key}
          type="button"
          class="button"
          data-kind="plain"
          aria-disabled={!isPossible}
          onClick={() => {
            if (isPossible) act();
          }}
        >
          <Icon name={icon} />
          {text}
        </button>
      ))}
    </div>
  );
}

/** The pages being carried, under the pointer, with their number when there are several. */
function Carried({
  item,
  url,
  count,
  x,
  y,
}: {
  item: PageItem;
  url: string | undefined;
  count: number;
  x: number;
  y: number;
}) {
  return (
    <div
      class="page-carried"
      aria-hidden="true"
      style={{ translate: `${String(x)}px ${String(y)}px` }}
    >
      <div class="page-sheet" style={{ rotate: `${String(item.rotation)}deg` }}>
        {url === undefined ? (
          <span class="page-placeholder">{item.page + 1}</span>
        ) : (
          <img src={url} alt="" />
        )}
      </div>
      {count > 1 && <span class="page-count">{count}</span>}
    </div>
  );
}

interface PreviewProps {
  readonly pages: PagesState;
  readonly position: number;
  readonly images: PageImages;
  readonly onMove: (position: number) => void;
  readonly onClose: () => void;
}

/** A page drawn larger, in a dialog that goes from page to page. */
function Preview({ pages, position, images, onMove, onClose }: PreviewProps) {
  const { locale, t } = useLanguage();
  const { dir } = locales[locale];
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<Thumbnail>();
  const item = pages.items[position];
  const count = pages.items.length;
  // The frame is as tall as its content, and the screen shows only part of it: the dialog
  // opens by the page it shows, which is in view, rather than in the middle of the frame. It is
  // placed again once the picture has come, and has its full size.
  const place = () => {
    const element = dialog.current;
    if (element === null) return;
    const cell = element.ownerDocument.querySelector(`[data-position="${String(position)}"]`);
    const top = (cell?.getBoundingClientRect().top ?? 0) - 48;
    const room = innerHeight - element.offsetHeight - 8;
    element.style.insetBlockStart = `${String(Math.max(8, Math.min(top, room)))}px`;
  };
  useLayoutEffect(() => {
    dialog.current?.showModal();
    place();
  }, []);
  useLayoutEffect(place, [picture]);
  useEffect(() => {
    if (item === undefined) return undefined;
    let isCurrent = true;
    setPicture(undefined);
    const fit = Math.round(Math.min(Math.max(innerWidth, innerHeight) * devicePixelRatio, 2000));
    void images.large(item.page, fit).then((drawn) => {
      if (isCurrent) setPicture(drawn);
    });
    return () => {
      isCurrent = false;
    };
  }, [item?.page]);
  if (item === undefined) return null;
  const go = (step: number) => {
    const next = position + step;
    if (next >= 0 && next < count) onMove(next);
  };
  const isTurned = item.rotation % 180 !== 0;
  return (
    <dialog
      ref={dialog}
      class="page-preview"
      aria-labelledby={titleId}
      onClose={onClose}
      onKeyDown={(event) => {
        const forward = dir === 'rtl' ? -1 : 1;
        if (event.key === 'ArrowRight') go(forward);
        else if (event.key === 'ArrowLeft') go(-forward);
      }}
    >
      <h2 id={titleId} class="preview-title">
        {t('pages.preview', { number: item.page + 1, count })}
      </h2>
      <div class="preview-sheet" data-turned={isTurned || undefined}>
        {picture === undefined ? (
          <p class="hint">{t('pages.drawing')}</p>
        ) : (
          <div style={{ rotate: `${String(item.rotation)}deg` }}>
            <Picture of={picture} />
          </div>
        )}
      </div>
      <div class="page-tools">
        <button
          type="button"
          class="button"
          data-kind="plain"
          aria-disabled={position === 0}
          onClick={() => {
            go(-1);
          }}
        >
          <Icon name="earlier" />
          {t('pages.previous')}
        </button>
        <button
          type="button"
          class="button"
          data-kind="plain"
          aria-disabled={position === count - 1}
          onClick={() => {
            go(1);
          }}
        >
          {t('pages.next')}
          <Icon name="later" />
        </button>
        <button
          type="button"
          class="button"
          data-kind="main"
          autofocus
          onClick={() => dialog.current?.close()}
        >
          {t('pages.close')}
        </button>
      </div>
    </dialog>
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

interface View {
  readonly width: number;
  readonly height: number;
  readonly top: number;
}

const viewOf = ({
  scrollTop: top,
  clientWidth: width,
  clientHeight: height,
}: HTMLElement): View => ({
  width,
  height,
  top,
});

function layoutFor(width: number, minCell: number, minColumns: number): Layout {
  const columns = Math.max(minColumns, Math.floor(width / minCell));
  const cell = width > 0 ? width / columns : minCell;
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

/** Scrolls the grid while the pointer is near its top or bottom edge. Says whether it did. */
function scrollNearEdge(element: HTMLElement | null, y: number): boolean {
  if (element === null) return false;
  const { top, bottom } = element.getBoundingClientRect();
  const edge = 48;
  const before = element.scrollTop;
  if (y < top + edge) element.scrollTop -= edge / 4;
  else if (y > bottom - edge) element.scrollTop += edge / 4;
  return element.scrollTop !== before;
}

function isOutside(element: HTMLElement | null, x: number, y: number): boolean {
  if (element === null) return false;
  const { top, bottom, left, right } = element.getBoundingClientRect();
  return x < left || x > right || y < top || y > bottom;
}
