import { locales } from '@pdf-tools/i18n/words';
import type { PageGridSetup } from '@pdf-tools/tools';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { FirstStep, type FirstStepKey } from './first-step.tsx';
import { Icon, type IconName } from './icon.tsx';
import { useIsBeside } from './media.ts';
import type { PageImages, ToolModel } from './model.ts';
import {
  editPages,
  type PageEdit,
  type PageItem,
  type PagesState,
  type PageShape,
} from './pages.ts';
import { HistoryIcons, HistoryTools, letterOf, PART_COLOURS, undoKeys } from './history-tools.tsx';
import { coveredIn, scrollerOf, seenOf, showIn, useSeen } from './scroll-box.ts';
import { SplitFiles } from './split-files.tsx';
import { drawnParts, type PartEdit } from './split-parts.ts';
import { SplitHistory, SplitWays } from './split-ways.tsx';
import { Parts, useLanguage } from './text.tsx';
import { turnShape } from './turned.ts';
import { useViewer } from './viewer.tsx';
import { Help } from './workspace.tsx';

interface Props {
  readonly pages: PagesState;
  readonly setup: PageGridSetup;
  readonly images: PageImages;
  /** Of the file, for the name of the grid. */
  readonly name: string;
  readonly onEdit: (edit: PageEdit) => void;
  readonly onPartsBySize: ToolModel['partsBySize'];
  /** Beside a page that is worked on, instead of being what people work on. */
  readonly isAside?: boolean;
  readonly strip?: PageStrip;
  /** Whatever else can be chosen. It stands beside the pages. */
  readonly children?: ComponentChildren;
}

/**
 * The pages beside one that is shown large. A click opens a page there. The tool around it has the undo
 * for both, and the buttons for the page that is open ("TileActions").
 */
export interface PageStrip {
  /** The one that is open, by its number in the document from 0. */
  readonly page: number;
  readonly onOpen: (page: number) => void;
  /** Another number whenever the open page was moved by a button, and is to come into view again. */
  readonly moves: number;
  /** What the keys do, for screen readers. */
  readonly keys: string;
  /** Of the page at a position from 0, if its number in the document would mean nothing to people. */
  readonly nameOf?: (position: number) => string | undefined;
  /** Lies over a small page, and turns with it. */
  readonly cover?: (page: number) => ComponentChildren;
  /** Small pages can be chosen too, each with a box of its own, so that a click on it still opens it. */
  readonly choice?: {
    readonly has: (page: number) => boolean;
    readonly toggle: (page: number) => void;
    readonly labelOf: (position: number) => string;
  };
}

export type PageSize = 'small' | 'medium' | 'large';
const PAGE_SIZES: readonly PageSize[] = ['small', 'medium', 'large'];
/** The narrowest a cell gets at each size: five in a row on a computer, and two on a phone. */
const MIN_CELLS: Record<PageSize, number> = { small: 104, medium: 156, large: 240 };
/** Three in a row on a phone, also where the pages are folded away. */
const PHONE_CELL = 96;
/** Chosen for as long as the frame is open, and never stored. */
let rememberedSize: PageSize | undefined;
/** Below the picture: the number of the page. */
const LABEL_BLOCK = 32;
/** Around the picture, on both sides together: twice the padding of .page-cell. */
const CELL_PADDING = 8;
/** At the end of each row while cuts are placed, so that the last cut is as easy to hit as others. */
const EDGE = { beside: 6, phone: 12 };
/** Times its width that a picture gets in height at most. Longer pages are drawn narrower. */
const MAX_RATIO = 1.45;
const NO_SHAPE: PageShape = { width: 1, height: 1 };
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
  /** The room for the picture of a page. */
  readonly box: PageShape;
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
 * The pages of the file, as many as there are. Only the rows in view are drawn. The box is as high
 * as its rows, up to the room there is. The frame has the height of the window all the while, so that
 * says nothing about the number of pages to the page around it.
 */
export function PageGrid({
  pages,
  setup,
  images,
  name,
  onEdit,
  onPartsBySize,
  isAside = false,
  strip,
  children,
}: Props) {
  const { locale, t, parts } = useLanguage();
  const { dir } = locales[locale];
  const isBeside = useIsBeside();
  const isParts = setup.choice === 'parts';
  /** Cuts are placed between the pages, and the pages themselves are not chosen. */
  const isCuts = isParts && pages.plan.way !== 'pick';
  const isPick = isParts && !isCuts;
  const keysId = useId();
  const look = useViewer();
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ width: 0, height: 0, top: 0 });
  // Three pages in a row on a phone, or two where the direction of a page has to be readable.
  const [size, setSize] = useState(() =>
    strip !== undefined
      ? 'small'
      : (rememberedSize ?? (isBeside || (setup.canRotate && !setup.canMove) ? 'medium' : 'small')),
  );
  const [focus, setFocus] = useState(0);
  const [drag, setDrag] = useState<Drag>();
  const [sweep, setSweep] = useState<Sweep>();
  const [said, setSaid] = useState('');
  const hold = useRef<Hold>(undefined);
  const wasDragged = useRef(false);
  const pointerType = useRef('mouse');
  /** The page that Shift extends a run of pages from, in a split. */
  const anchor = useRef<number>(undefined);
  const canChoose = !isParts && strip === undefined;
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

  const minCell = size === 'small' && !isBeside ? PHONE_CELL : MIN_CELLS[size];
  /** Draws again only when other rows come into view, not on every step of a scroll. */
  const follow = (element: HTMLElement) => {
    const next = viewOf(element);
    setView((current) =>
      current.width === next.width && current.height === next.height && current.top === next.top
        ? current
        : next,
    );
  };
  useSeen(() => scroller.current, follow);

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
  const edge = isCuts ? EDGE[isBeside ? 'beside' : 'phone'] : 0;
  const layout = layoutFor(
    Math.max(view.width - edge, 0),
    minCell,
    size === 'large' || strip !== undefined ? 1 : 2,
    strip === undefined
      ? ratioOf(pages.shapes, setup.canRotate)
      : // There is no room to spare beside a large page, so for the pages as they are turned.
        ratioOf(
          pages.items.map(({ page, rotation }) =>
            turnShape(pages.shapes[page] ?? NO_SHAPE, rotation),
          ),
          false,
        ),
  );
  const rowCount = Math.ceil(count / layout.columns);
  const topRow = Math.floor(view.top / layout.row);
  const bottomRow = Math.ceil((view.top + view.height) / layout.row);
  const firstRow = Math.max(0, topRow - SPARE_ROWS);
  const lastRow = Math.min(rowCount - 1, bottomRow + SPARE_ROWS);
  /** The last page that can have the focus. There is no cut after the last page of all. */
  const lastStop = Math.max(isCuts ? count - 2 : count - 1, 0);
  const focused = Math.min(focus, lastStop);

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
    const target = Math.min(Math.max(position, 0), lastStop);
    setFocus(target);
    if (takesFocus) pendingFocus.current = target;
    const element = scroller.current;
    if (element === null) return;
    const top = Math.floor(target / layout.columns) * layout.row;
    showIn(element, top, top + layout.row);
    // At once: WebKit may tell of the scrolling late, and until then the page is not there to focus.
    follow(element);
  };
  /** The page that had the focus last, by its number in the document. */
  const heldPage = useRef<number>(undefined);
  const isHeld = grid.current?.contains(document.activeElement) === true;
  // Undo can bring a page to another row, where it is another element, and the focus goes with it.
  // Before the effect below, which puts it there.
  useLayoutEffect(() => {
    const position = pages.items.findIndex(({ page }) => page === heldPage.current);
    if (isHeld && position >= 0) moveFocus(position);
  }, [pages.items]);
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (target === undefined) return;
    const name = isCuts ? 'gap' : 'position';
    const cell = grid.current?.querySelector<HTMLElement>(`[data-${name}="${String(target)}"]`);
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
  const sizeBefore = useRef(size);
  useLayoutEffect(() => {
    if (sizeBefore.current !== size) moveFocus(focused, false);
    sizeBefore.current = size;
  }, [size]);

  /** What the buttons of a tile are about: the open page of a strip, or the one with the focus. */
  const open = strip === undefined ? -1 : pages.items.findIndex(({ page }) => page === strip.page);
  const acting = open < 0 ? focused : open;
  useLayoutEffect(() => {
    const element = scroller.current;
    if (open < 0 || element === null) return;
    setFocus(open);
    // Where something around the pages scrolls, it stays where it is.
    if (scrollerOf(element) === element) moveFocus(open, false);
    // Only when another page was opened. A page that moves takes the focus with it, or leaves it alone.
  }, [strip?.page, strip?.moves]);

  /** Opens the closer look, and comes back to the page that was looked at last. */
  const enlarge = (position: number) => {
    setFocus(position);
    look({
      count,
      at: position,
      titleOf: (at) => t('pages.preview', { number: (items[at]?.page ?? 0) + 1, count }),
      draw: (at, fit) => images.large(items[at]?.page ?? 0, fit),
      turnOf: (at) => items[at]?.rotation ?? 0,
      onClose: (at) => {
        afterPreview.current = true;
        comeBack.current(at);
        // Also when it is the page that had the focus, which would not be drawn again.
        setVersion((version) => version + 1);
      },
    });
  };
  const comeBack = useRef(moveFocus);
  comeBack.current = moveFocus;

  const editParts = (edit: PartEdit) => {
    onEdit({ type: 'parts', edit });
  };
  /** The positions that the buttons of a tile act on: the chosen pages, or the focused one. */
  const targets = (position: number) => {
    const chosen = chosenPositions(pages);
    return chosen !== undefined && chosen.includes(position) ? chosen : [position];
  };
  /** Moves pages, and keeps the focused page in view where it went. */
  const moveBy = (positions: readonly number[], step: number) => {
    const edit = moveEdit(positions, step);
    const page = pages.items[acting]?.page;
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
    // The box in a small page knows what Space does.
    if (event.key === ' ' && isInBox(event)) return;
    if (event.key === 'Escape' && (drag !== undefined || sweep !== undefined)) return;
    // Of the page that the key was pressed on. Opening a page in a strip moves the other one, "focused".
    const at = Math.min(positionOf(event) ?? focused, lastStop);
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
    const rowStart = at - (at % layout.columns);
    const ends: Record<string, number | undefined> = {
      Home: event.ctrlKey ? 0 : rowStart,
      End: event.ctrlKey ? count - 1 : Math.min(rowStart + layout.columns - 1, count - 1),
    };
    const step = steps[event.key];
    const target = step === undefined ? ends[event.key] : at + step;
    const page = items[at]?.page ?? 0;
    if (target !== undefined) {
      event.preventDefault();
      const to = Math.min(Math.max(target, 0), lastStop);
      if (event.altKey && setup.canMove) {
        onEdit({ type: 'move', from: at, to });
      } else if (event.shiftKey && isPick) {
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
    if (isCuts) {
      // The place to cut is a button, which knows Space and Enter by itself.
      if (!isCommand && letter === 'p') {
        event.preventDefault();
        enlarge(at);
      }
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (strip !== undefined) strip.onOpen(page);
      else if (isParts) {
        anchor.current = page;
        editParts({ type: 'toggle', page });
      } else {
        onEdit({ type: 'toggle', position: at });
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
      onEdit({ type: 'rotate', pages: [at], turn: event.shiftKey ? -90 : 90 });
    } else if (strip === undefined && !isCommand && letter === 'p') {
      event.preventDefault();
      enlarge(at);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      if (setup.choice === 'remove') {
        event.preventDefault();
        onEdit({ type: 'toggle', position: at });
      } else if (canDelete) {
        event.preventDefault();
        // Beside a large page the keys are about the small one with the focus, as with R.
        onEdit({ type: 'remove', positions: strip === undefined ? targets(at) : [at] });
        if (strip !== undefined) moveFocus(Math.min(at, count - 2));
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

  /** However it came there. A screen reader puts the focus on a page without a click or an arrow key. */
  const onFocusIn = (event: FocusEvent) => {
    const position = positionOf(event);
    if (position === undefined) return;
    heldPage.current = items[position]?.page;
    setFocus(position);
  };

  const onPointerDown = (event: PointerEvent) => {
    pointerType.current = event.pointerType;
    wasDragged.current = false;
    if (event.button !== 0) return;
    const position = positionOf(event);
    if (position === undefined) return;
    const target = event.target as Element;
    const isHandle = target.closest('[data-handle]') !== null;
    if (!isHandle && (target.closest('button') !== null || isInBox(event))) return;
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
    if (isPick && event.pointerType === 'mouse') {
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
    if (isCuts || (event.target as Element).closest('button') !== null || isInBox(event)) return;
    const position = positionOf(event);
    const item = position === undefined ? undefined : items[position];
    if (position === undefined || item === undefined) return;
    setFocus(position);
    if (strip !== undefined) {
      strip.onOpen(item.page);
      return;
    }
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
  const owners = isParts ? drawnParts(pages.plan) : undefined;
  /** The pages that a file ends with, where the next one follows. */
  const cuts = new Set(isCuts ? pages.plan.parts.map((part) => part.at(-1)) : []);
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
      const drawn = owners?.get(item.page);
      const isOut = drawn === 'out';
      const owner = isOut ? undefined : drawn;
      const place = places.get(item.page);
      const isRemoved = item.removed === true;
      const isMarked = (setup.choice === 'remove' && pages.selected.has(item.page)) || isRemoved;
      const label =
        strip?.nameOf?.(position) ??
        (owner !== undefined
          ? t('parts.pageIn', { page: number, part: owner + 1 })
          : isOut
            ? t('parts.pageOut', { page: number })
            : place !== undefined
              ? t('pages.pageAt', { page: number, position: place })
              : t('pages.page', { number }));
      const isSwept = swept !== undefined && position >= swept[0] && position <= swept[1];
      cells.push(
        <div
          key={item.page}
          class="page-cell"
          data-position={position}
          {...(isCuts
            ? { role: 'listitem', 'aria-posinset': position + 1, 'aria-setsize': count }
            : {
                role: 'gridcell',
                'aria-colindex': column + 1,
                tabIndex: position === focused ? 0 : -1,
              })}
          aria-selected={
            isPick
              ? owner === pages.plan.active
              : canChoose
                ? pages.selected.has(item.page)
                : undefined
          }
          aria-current={item.page === strip?.page ? 'page' : undefined}
          aria-label={label}
          aria-describedby={isMarked ? `${keysId}-mark` : undefined}
          data-part={owner === undefined ? undefined : owner % PART_COLOURS}
          data-out={isOut || undefined}
          data-marked={isMarked}
          data-carried={carried.has(item.page)}
          data-swept={isSwept || undefined}
        >
          <Sheet
            item={item}
            shape={pages.shapes[item.page]}
            url={images.get(item.page)}
            box={layout.box}
            cover={strip?.cover?.(item.page)}
          />
          <span class="page-number" aria-hidden="true">
            {setup.canMove ? (
              <>
                {strip === undefined ? (
                  <span class="page-handle" data-handle>
                    <Icon name="handle" />
                  </span>
                ) : null}
                <strong data-handle={strip === undefined ? undefined : ''}>{place ?? '–'}</strong>
                {/* Beside a large page there is room for one number only. The old one is in its name. */}
                {place !== number &&
                  (strip === undefined ? (
                    <span class="page-was">{t('pages.was', { page: number })}</span>
                  ) : (
                    item.moved === true &&
                    item.page < pages.own && (
                      <span class="page-moved" title={t('pages.was', { page: number })} />
                    )
                  ))}
              </>
            ) : (
              number
            )}
          </span>
          {strip?.choice !== undefined && (
            <label class="page-pick">
              <input
                type="checkbox"
                tabIndex={position === focused ? 0 : -1}
                aria-label={strip.choice.labelOf(position)}
                checked={strip.choice.has(item.page)}
                onChange={() => {
                  strip.choice?.toggle(item.page);
                }}
              />
            </label>
          )}
          {/* Drawn by CSS, so that the name of the page is all that its text says. */}
          {owner !== undefined && <span class="file-badge" data-text={owner + 1} />}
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
          {strip === undefined && (
            <button
              type="button"
              class="icon-button page-enlarge"
              tabIndex={-1}
              aria-label={t('pages.enlarge', { number })}
              onClick={() => {
                enlarge(position);
              }}
            >
              <Icon name="enlarge" />
            </button>
          )}
          {isCuts && position < count - 1 && (
            <button
              type="button"
              class="page-gap"
              data-gap={position}
              data-at-end={column === layout.columns - 1 || undefined}
              tabIndex={position === focused ? 0 : -1}
              aria-label={t('parts.cut', { page: number })}
              aria-pressed={cuts.has(item.page)}
              title={t(cuts.has(item.page) ? 'parts.removeCut' : 'parts.cut', { page: number })}
              onClick={() => {
                editParts({ type: 'cut', after: item.page });
              }}
            >
              <span>
                <Icon name="scissors" />
              </span>
            </button>
          )}
        </div>,
      );
    }
    rows.push(
      <div
        key={row}
        {...(isCuts ? { role: 'none' } : { role: 'row', 'aria-rowindex': row + 1 })}
        class="page-row"
        style={{
          insetBlockStart: `${String(row * layout.row)}px`,
          insetInlineEnd: `${String(edge)}px`,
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
  const keys = [
    isCuts
      ? t('parts.cutKeys')
      : isPick
        ? t('parts.keys')
        : setup.canMove
          ? t('pages.keysReorder')
          : t('pages.keys'),
    ...(setup.canRotate && !setup.canMove ? [t('pages.keysRotate')] : []),
    t('pages.keysPreview'),
    ...(isParts || setup.canMove ? [t('pages.keysUndo')] : []),
    ...(isPick ? [t('parts.listKeys')] : []),
  ].join(' ');
  const resize = (by: -1 | 1, icon: IconName, label: string) => {
    const next = PAGE_SIZES[PAGE_SIZES.indexOf(size) + by];
    return (
      <button
        type="button"
        class="icon-button"
        data-page-size={icon}
        aria-label={label}
        title={label}
        aria-disabled={next === undefined}
        onClick={() => {
          if (next === undefined) return;
          rememberedSize = next;
          setSize(next);
        }}
      >
        <Icon name={icon} />
      </button>
    );
  };
  const choosing = canChoose && !setup.canMove;
  const allOrNone = (['all', 'none'] as const).map((which) => (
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
  ));
  const turning = setup.canRotate && !setup.canMove;
  const turns = ([-90, 90] as const).map((turn) => (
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
  ));
  const tileActions = (isInLine: boolean) => (
    <TileActions
      pages={pages}
      targets={targets(acting)}
      focused={acting}
      canRotate={setup.canRotate}
      canDelete={canDelete}
      isInLine={isInLine}
      onMove={moveBy}
      onEdit={onEdit}
    />
  );
  /** Named by the description of the pages that go. */
  const mark = (setup.choice === 'remove' || canDelete) && (
    <span id={`${keysId}-mark`} hidden>
      {t('pages.willGo')}
    </span>
  );
  const rangeField = (
    <RangeField
      range={pages}
      count={pages.items.length}
      onText={(text) => {
        onEdit({ type: 'ranges', text });
      }}
    />
  );
  const tools = (
    <>
      {choosing && rangeField}
      {choosing && (
        <div role="group" aria-label={t('pages.choose')} class="page-tools">
          {allOrNone}
          {setup.choice === 'some' && actsOn}
        </div>
      )}
      {turning && (
        <div class="page-tools">
          {turns}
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
          {tileActions(false)}
        </>
      )}
      {mark}
    </>
  );
  // On a phone the pages may go on for long, so whatever is done to them stands above them.
  const above = !isBeside && !isParts;
  const turnsInBar = above && turning;
  const step = firstStepOf(setup);
  /** What stands above the pages. */
  const head =
    strip !== undefined ? (
      <p id={keysId} hidden>
        {strip.keys}
      </p>
    ) : (
      <>
        {isParts && <SplitWays pages={pages} onEdit={onEdit} onPartsBySize={onPartsBySize} />}
        {above && choosing && (
          <div class="page-choose">
            {rangeField}
            <div role="group" aria-label={t('pages.choose')} class="page-tools">
              {allOrNone}
            </div>
          </div>
        )}
        {above && children}
        <div class={turnsInBar ? 'stage-pages page-tools page-sticky' : 'stage-pages'}>
          {turnsInBar ? (
            turns
          ) : (
            <span>
              <Parts of={parts('files.pages', { count })} />
            </span>
          )}
          <span class="stage-gap" />
          {above && setup.canMove && (
            <HistoryIcons
              pages={pages}
              onEdit={onEdit}
              reset={{
                icon: 'reset',
                label: t('pages.reset'),
                isPossible: true,
                act: () => {
                  onEdit({ type: 'reset' });
                },
              }}
            />
          )}
          {turnsInBar ? (
            // There is no room for the button, and the keys are for screen readers alone.
            <p id={keysId} hidden>
              {keys}
            </p>
          ) : (
            <Help>
              <p id={keysId}>{keys}</p>
            </Help>
          )}
          {isParts && <SplitHistory pages={pages} onEdit={onEdit} />}
          {resize(-1, 'minus', t('pages.smaller'))}
          {resize(1, 'plus', t('pages.larger'))}
        </div>
        {isParts && count > 1 && (
          <p class="split-hint" aria-live="polite">
            {isCuts ? t('parts.hint') : t('parts.pickHint', { number: pages.plan.active + 1 })}
          </p>
        )}
        {above && setup.canMove && tileActions(true)}
        {above && mark}
        {step !== undefined && <FirstStep step={step} isNeeded={isUntouched(pages, setup)} />}
      </>
    );
  const stage = (
    <>
      {head}
      <div
        class="page-scroller"
        // What people work on is the large page beside a strip.
        data-view={strip === undefined ? '' : undefined}
        ref={scroller}
      >
        <div
          ref={grid}
          {...(isCuts
            ? { role: 'list' }
            : { role: 'grid', 'aria-rowcount': rowCount, 'aria-colcount': layout.columns })}
          class="page-grid"
          aria-label={t('pages.label', { name })}
          aria-describedby={keysId}
          aria-multiselectable={canChoose ? true : undefined}
          data-columns={layout.columns}
          data-carrying={drag?.isMoving === true || undefined}
          style={{
            blockSize: `${String(rowCount * layout.row)}px`,
            '--beyond': `${String(edge)}px`,
          }}
          onKeyDown={onKeyDown}
          onFocusIn={onFocusIn}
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
      <p class="visually-hidden" aria-live="polite">
        {said}
      </p>
    </>
  );
  const rest =
    above || strip !== undefined ? null : (
      <>
        {tools}
        {isParts && <SplitFiles pages={pages} onEdit={onEdit} />}
        {children}
      </>
    );
  return (
    <section
      class={isAside ? 'pages' : 'pages workspace'}
      data-split={isParts ? '' : undefined}
      data-strip={strip === undefined ? undefined : ''}
      aria-label={t('pages.label', { name })}
      onKeyDown={(event) => {
        if (strip === undefined) undoKeys(event, onEdit);
      }}
    >
      {isAside ? (
        <>
          {rest}
          {stage}
        </>
      ) : (
        <>
          <div class="workspace-stage">{stage}</div>
          {/* On a phone the pages come last. The files of a split are with the main button (FilesLine). */}
          {isBeside && <div class="workspace-side">{rest}</div>}
        </>
      )}
    </section>
  );
}

/** What is done first, where that is not plain to see. A split says so itself. */
function firstStepOf({ choice, canMove, canRotate }: PageGridSetup): FirstStepKey | undefined {
  if (canMove) return 'first.reorder';
  if (canRotate) return 'first.rotate';
  if (choice === 'keep') return 'first.extract-pages';
  return choice === 'remove' ? 'first.delete-pages' : undefined;
}

/** Nothing has been done to the pages yet. */
function isUntouched(pages: PagesState, { canMove, canRotate }: PageGridSetup): boolean {
  if (canMove) return pages.past.length === 0;
  if (canRotate) return pages.items.every(({ rotation }) => rotation === 0);
  return pages.selected.size === 0;
}

/** The step that buttons move pages by, as an edit. */
export function moveEdit(positions: readonly number[], step: number): PageEdit {
  const [first = 0] = positions;
  return positions.length > 1
    ? { type: 'move-chosen', to: first + step }
    : { type: 'move', from: first, to: first + step };
}

interface TileActionsProps {
  readonly pages: PagesState;
  readonly targets: readonly number[];
  readonly focused: number;
  readonly canRotate: boolean;
  readonly canDelete: boolean;
  /** As icons in one line, which stays in view as the pages scroll. */
  readonly isInLine: boolean;
  /** Of the focused page, if its number would mean nothing to people. */
  readonly name?: string | undefined;
  readonly onMove: (positions: readonly number[], step: number) => void;
  readonly onEdit: (edit: PageEdit) => void;
}

/** What can be done to the focused page, or to the chosen ones, by pointer, finger or keyboard. */
export function TileActions({
  pages,
  targets,
  focused,
  canRotate,
  canDelete,
  isInLine,
  name,
  onMove,
  onEdit,
}: TileActionsProps) {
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
    ...(canRotate
      ? [
          {
            key: 'rotate',
            icon: 'rotate' as IconName,
            text: t('pages.rotateRight'),
            isPossible: true,
            act: () => {
              onEdit({ type: 'rotate', pages: targets, turn: 90 });
            },
          },
        ]
      : []),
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
  const about = name ?? t('pages.actionsFor', { page });
  return (
    <div
      role="group"
      class={isInLine ? 'page-tools tile-actions page-sticky' : 'page-tools tile-actions'}
      aria-label={targets.length > 1 ? t('pages.actionsForMany', { count: targets.length }) : about}
    >
      <p class="hint" aria-hidden="true">
        {targets.length > 1 ? (
          <Parts of={parts('pages.actionsForMany', { count: targets.length })} />
        ) : (
          about
        )}
      </p>
      {actions.map(({ key, icon, text, isPossible, act }) => (
        <button
          key={key}
          type="button"
          class={isInLine ? 'icon-button' : 'button'}
          data-kind={isInLine ? undefined : 'plain'}
          aria-label={isInLine ? text : undefined}
          title={isInLine ? text : undefined}
          aria-disabled={!isPossible}
          onClick={() => {
            if (isPossible) act();
          }}
        >
          <Icon name={icon} />
          {!isInLine && text}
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

interface SheetProps {
  readonly item: PageItem;
  readonly shape: PageShape | undefined;
  readonly url: string | undefined;
  /** The room for it, in pixels. */
  readonly box: PageShape;
  readonly cover?: ComponentChildren;
}

function Sheet({ item, shape, url, box, cover }: SheetProps) {
  const { width = 1, height = 1 } = shape ?? {};
  // As large as fits, the way it is turned. Sizes are exact, because percentages of a box sized by its
  // aspect ratio are read differently by each browser.
  const isTurned = item.rotation % 180 !== 0;
  const scale = isTurned
    ? Math.min(box.width / height, box.height / width)
    : Math.min(box.width / width, box.height / height);
  const style = {
    inlineSize: `${String(Math.round(width * scale))}px`,
    blockSize: `${String(Math.round(height * scale))}px`,
    rotate: `${String(item.rotation)}deg`,
  };
  return (
    <div class="page-frame" style={{ blockSize: `${String(box.height)}px` }}>
      <div class="page-sheet" style={style}>
        {url === undefined ? (
          <span class="page-placeholder" aria-hidden="true">
            {item.page + 1}
          </span>
        ) : (
          <img src={url} alt="" draggable={false} decoding="async" />
        )}
        {cover}
      </div>
    </div>
  );
}

const isInBox = ({ target }: Event) => (target as Element).closest('.page-pick') !== null;

interface RangeFieldProps {
  readonly range: Pick<PagesState, 'rangeText' | 'rangeError'>;
  /** How many pages there are. */
  readonly count: number;
  readonly onText: (text: string) => void;
}

export function RangeField({ range, count, onText }: RangeFieldProps) {
  const { t } = useLanguage();
  const id = useId();
  const isBeside = useIsBeside();
  const { rangeError: problem } = range;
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
        value={range.rangeText}
        placeholder={isBeside ? undefined : '1-3, 5, 8-'}
        aria-invalid={problem !== undefined}
        aria-describedby={`${id}-hint ${id}-problem`}
        onInput={({ currentTarget }) => {
          onText(currentTarget.value);
        }}
      />
      <p id={`${id}-hint`} class="hint">
        {t('pages.rangesHint')}
      </p>
      <p id={`${id}-problem`} class="problem" aria-live="polite">
        {problem !== undefined &&
          t(`pages.rangeError.${problem.error}`, { part: problem.part, count })}
      </p>
    </div>
  );
}

interface View {
  readonly width: number;
  readonly height: number;
  readonly top: number;
}

const viewOf = (box: HTMLElement): View => ({ width: box.clientWidth, ...seenOf(box) });

function layoutFor(width: number, minCell: number, minColumns: number, ratio: number): Layout {
  const columns = Math.max(minColumns, Math.floor(width / minCell));
  const cell = width > 0 ? width / columns : minCell;
  const across = Math.max(cell - CELL_PADDING, 0);
  const box = { width: across, height: Math.round(across * ratio) };
  return { columns, cell, box, row: box.height + CELL_PADDING + LABEL_BLOCK };
}

/** How much higher than wide the room for a page is, for all pages alike. */
function ratioOf(shapes: readonly PageShape[], canRotate: boolean): number {
  let most = 0;
  for (const { width, height } of shapes) {
    most = Math.max(most, height / width);
    // A page that lies on its side has to fit too.
    if (canRotate) most = Math.max(most, width / height);
  }
  return most === 0 ? MAX_RATIO : Math.min(most, MAX_RATIO);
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
function scrollNearEdge(box: HTMLElement | null, y: number): boolean {
  if (box === null) return false;
  const element = scrollerOf(box);
  const isPage = element === document.documentElement;
  // What sticks to the ends of the page covers the pages there.
  const covered = coveredIn(element);
  const { top, bottom } = isPage
    ? { top: covered.start, bottom: innerHeight - covered.end }
    : element.getBoundingClientRect();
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
