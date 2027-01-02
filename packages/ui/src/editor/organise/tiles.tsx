import { locales } from '@pdf-tools/i18n/words';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PageImages } from '../../model.ts';
import type { PageItem, PagesState } from '../../pages.ts';
import { PartIcon } from '../../parts/icon.tsx';
import { useLanguage } from '../../text.tsx';
import {
  gapAt,
  heightOf,
  layoutOf,
  placeOf,
  ratioOf,
  rowsIn,
  tilesIn,
  type Gap,
  type TilesKind,
} from './tile-layout.ts';
import { useTileDrag } from './use-tile-drag.ts';

/** How a page was pressed. */
export interface Press {
  readonly isShift: boolean;
  /** Ctrl, or Cmd. */
  readonly isMore: boolean;
  readonly isTouch: boolean;
}

interface Props {
  readonly kind: TilesKind;
  readonly pages: PagesState;
  readonly images: PageImages;
  /** What they are, and the id of the sentence about the keys, for screen readers. */
  readonly label: string;
  readonly describedBy: string;
  /** Several can be chosen, or else one is open. */
  readonly chosen?: ReadonlySet<number> | undefined;
  readonly open?: number | undefined;
  /** The page that is to be in view and has the focus, whenever "turn" is another number. */
  readonly goal: {
    readonly page: number;
    readonly turn: number;
    readonly takesFocus: boolean;
  };
  readonly cover?: ((page: number) => ComponentChildren) | undefined;
  readonly onPress: (page: number, press: Press) => void;
  /** Twice with a mouse, or Enter. */
  readonly onOpen?: ((page: number) => void) | undefined;
  /** Keys other than those that go from page to page. Says whether it was one. */
  readonly onKey: (
    event: KeyboardEvent,
    page: number,
    grid: { readonly columns: number; readonly isRtl: boolean },
  ) => boolean;
  /** With Shift and a key that goes to another page. */
  readonly onExtend?: ((from: number, to: number) => void) | undefined;
  readonly withPage: (page: number) => readonly number[];
  readonly onPlace: (pages: readonly number[], gap: number) => void;
  readonly onCancel: () => void;
  /** After the last page, as large as one. */
  readonly tail?: ComponentChildren;
  readonly onFiles?: ((files: readonly File[], gap: number) => void) | undefined;
  /** The right mouse button on a page, or the key for menus, at a place in the window. */
  readonly onMenu?:
    ((page: number, at: { readonly x: number; readonly y: number }) => void) | undefined;
}

/** Pictures asked for beyond the visible rows, so that they are ready when scrolled to. */
const AHEAD_ROWS = 2;
/** By how much the pages on both sides of a gap part, in pixels. */
const PARTED = 10;

/**
 * The pages of the file, as many as there are. Only those in view are drawn (docs/tools/edit-pdf-pages.md, "The
 * grid"). The box scrolls, so nothing around it learns how many there are.
 */
export function Tiles({
  kind,
  pages,
  images,
  label,
  describedBy,
  chosen,
  open,
  goal,
  cover,
  onPress,
  onOpen,
  onKey,
  onExtend,
  withPage,
  onPlace,
  onCancel,
  tail,
  onFiles,
  onMenu,
}: Props) {
  const { locale, t } = useLanguage();
  const isRtl = locales[locale].dir === 'rtl';
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ width: 0, height: 0, top: 0 });
  const { items, shapes } = pages;
  const count = items.length;
  const ratio = useMemo(() => ratioOf(items, shapes), [items, shapes]);
  const layout = layoutOf(kind, view.width, ratio);
  const shown = count + (tail === undefined ? 0 : 1);
  const rows = rowsIn(layout, shown, view);

  const look = () => {
    const element = box.current;
    if (element === null) return;
    const { clientWidth: width, clientHeight: height, scrollTop: top } = element;
    setView((before) =>
      before.width === width && before.height === height && before.top === top
        ? before
        : { width, height, top },
    );
  };
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null) return undefined;
    look();
    const observer = new ResizeObserver(look);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  // Pictures that arrive together are shown together.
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
      images.want([]);
    };
  }, [images]);
  const wanted = wantedOf(
    items,
    tilesIn(layout, count, rowsIn(layout, shown, view, 0)),
    AHEAD_ROWS * layout.columns,
  );
  const wantedKey = wanted.join(',');
  useEffect(() => {
    if (view.width > 0) images.want(wanted);
    // The list itself is new on every drawing; what matters is what it holds.
  }, [images, wantedKey, view.width > 0]);

  const [focus, setFocus] = useState(goal.page);
  const focusedAt = Math.max(
    items.findIndex(({ page }) => page === focus),
    0,
  );
  const wantsFocus = useRef<number | undefined>(undefined);
  /** Scrolls as little as it takes to show a page. */
  const reveal = (position: number) => {
    const element = box.current;
    if (element === null || view.width === 0) return;
    const { down } = placeOf(layout, position);
    const [start, end] = [down - layout.edge.down, down + layout.row];
    if (start < element.scrollTop) element.scrollTop = start;
    else if (end > element.scrollTop + element.clientHeight)
      element.scrollTop = end - element.clientHeight;
    // At once: WebKit may tell of the scrolling late, and until then the page is not there to focus.
    look();
  };
  const goTo = (position: number) => {
    const page = items[Math.min(Math.max(position, 0), count - 1)]?.page;
    if (page === undefined) return undefined;
    setFocus(page);
    wantsFocus.current = page;
    reveal(Math.min(Math.max(position, 0), count - 1));
    return page;
  };
  useLayoutEffect(() => {
    const at = items.findIndex(({ page }) => page === goal.page);
    if (at < 0 || view.width === 0) return;
    setFocus(goal.page);
    if (goal.takesFocus) wantsFocus.current = goal.page;
    reveal(at);
    // Only when it is asked for, and once the grid knows its size.
  }, [goal.turn, view.width > 0]);
  // A page that goes to another place is put there as an element too, and loses the focus by that.
  const hadFocus = document.activeElement?.closest<HTMLElement>('[data-page]');
  const before =
    hadFocus !== null && hadFocus !== undefined && box.current?.contains(hadFocus) === true
      ? { page: Number(hadFocus.dataset['page']), at: Number(hadFocus.dataset['position']) }
      : undefined;
  useLayoutEffect(() => {
    if (before === undefined || box.current?.contains(document.activeElement) === true) return;
    const stays = items.some(({ page }) => page === before.page);
    wantsFocus.current ??= stays ? before.page : items[Math.min(before.at, items.length - 1)]?.page;
  }, [items]);
  useLayoutEffect(() => {
    const { current: page } = wantsFocus;
    if (page === undefined) return;
    const tile = box.current?.querySelector<HTMLElement>(`[data-page="${String(page)}"]`);
    if (tile === null || tile === undefined) return;
    wantsFocus.current = undefined;
    tile.focus({ preventScroll: true });
  });

  /** The gap under a place in the window. Undefined outside of the grid. */
  const gapUnder = (x: number, y: number): Gap | undefined => {
    const element = box.current;
    if (element === null) return undefined;
    const { left, right, top, bottom } = element.getBoundingClientRect();
    // A little beside it still counts, as the hand does not look at edges.
    const slack = 24;
    if (x < left - slack || x > right + slack || y < top - slack || y > bottom + slack)
      return undefined;
    const across = isRtl ? right - element.clientLeft - x : x - left - element.clientLeft;
    return gapAt(layout, count, { across, down: y - top + element.scrollTop });
  };
  const drag = useTileDrag({
    ...{ box, withPage, gapAt: gapUnder, onCancel },
    onDrop: (moved, { gap }) => {
      onPlace(moved, gap);
    },
  });
  const fileGap = useFileGap(onFiles, gapUnder, count);
  const gap = drag.carried === undefined ? fileGap : drag.carried.gap;
  const carried = new Set(drag.carried?.pages);

  const onKeyDown = (event: KeyboardEvent) => {
    // The page that the key was pressed on, however it got the focus.
    const { page: number, position } = (event.target as HTMLElement).dataset;
    if (number === undefined || position === undefined) return;
    const [page, from] = [Number(number), Number(position)];
    const { columns } = layout;
    if (onKey(event, page, { columns, isRtl })) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.altKey) return;
    const step = stepOf(event, {
      ...{ columns, isRtl, at: from, count },
      perView: Math.max(Math.floor(view.height / layout.row), 1) * columns,
    });
    if (step !== undefined) {
      event.preventDefault();
      const to = goTo(from + step);
      if (to !== undefined && event.shiftKey) onExtend?.(page, to);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onOpen?.(page);
    } else if (event.key === ' ') {
      event.preventDefault();
      onPress(page, { isShift: event.shiftKey, isMore: true, isTouch: false });
    }
  };
  const positions = tilesIn(layout, count, rows);
  // The one with the focus stays, or the keyboard would lose its place when people scroll.
  if (focusedAt < count && !positions.includes(focusedAt)) positions.push(focusedAt);
  const at = (position: number) => {
    const { across, down } = placeOf(layout, position);
    return {
      insetInlineStart: `${String(across)}px`,
      insetBlockStart: `${String(down)}px`,
      inlineSize: `${String(layout.box.width)}px`,
    };
  };
  const { carried: held } = drag;
  const first = held && items.find(({ page }) => page === held.pages[0]);
  return (
    <div
      class="tiles"
      data-kind={kind}
      data-carrying={held === undefined ? undefined : ''}
      ref={box}
      onScroll={look}
    >
      <div
        class="tiles-room"
        role="listbox"
        aria-label={label}
        aria-describedby={describedBy}
        aria-multiselectable={chosen !== undefined}
        style={{ blockSize: `${String(heightOf(layout, shown))}px` }}
        onKeyDown={onKeyDown}
      >
        {view.width > 0 &&
          positions.map((position) => {
            const item = items[position];
            if (item === undefined) return null;
            const { page } = item;
            const isMarked = chosen === undefined ? page === open : chosen.has(page);
            return (
              <div
                key={page}
                class="tile"
                role="option"
                data-page={page}
                data-position={position}
                data-carried={carried.has(page) || undefined}
                aria-label={t('pages.page', { number: position + 1 })}
                aria-posinset={position + 1}
                aria-setsize={count}
                aria-selected={isMarked}
                aria-current={chosen === undefined && isMarked ? 'page' : undefined}
                tabIndex={position === focusedAt ? 0 : -1}
                style={{ ...at(position), ...partedAt(position, gap, layout.columns, isRtl) }}
                onFocus={() => {
                  setFocus(page);
                }}
                onPointerDown={(event) => {
                  drag.onPointerDown(event, page);
                }}
                onContextMenu={(event) => {
                  // A phone's own menu would come while a finger picks the page up.
                  event.preventDefault();
                  event.stopPropagation();
                  if (drag.isHeld() || onMenu === undefined) return;
                  setFocus(page);
                  const { left, bottom } = event.currentTarget.getBoundingClientRect();
                  // The key for menus has no place of its own.
                  const isKey = event.button !== 2;
                  onMenu(
                    page,
                    isKey
                      ? { x: left + 8, y: bottom - 32 }
                      : { x: event.clientX, y: event.clientY },
                  );
                }}
                onClick={(event) => {
                  if (drag.endedDrag()) return;
                  setFocus(page);
                  const { pointerType } = event as unknown as PointerEvent;
                  onPress(page, {
                    isShift: event.shiftKey,
                    isMore: event.ctrlKey || event.metaKey,
                    isTouch: pointerType === 'touch',
                  });
                }}
                onDblClick={() => {
                  onOpen?.(page);
                }}
              >
                <Picture
                  {...{ item, pages, room: layout.box, url: images.get(page) }}
                  cover={cover?.(page)}
                  isChosen={chosen !== undefined && isMarked}
                />
                <span class="tile-number" aria-hidden="true">
                  {position + 1}
                </span>
              </div>
            );
          })}
        {gap !== undefined && <GapMark {...{ gap, layout }} isColumn={layout.columns === 1} />}
      </div>
      {tail !== undefined && view.width > 0 && (
        <div
          class="tile-tail"
          style={{ ...at(count), blockSize: `${String(layout.box.height)}px` }}
        >
          {tail}
        </div>
      )}
      {held !== undefined && first !== undefined && (
        <div
          class="tile-carried"
          aria-hidden="true"
          style={{ translate: `${String(held.x)}px ${String(held.y)}px` }}
        >
          <Picture
            {...{ item: first, pages, url: images.get(first.page) }}
            room={{ width: 84, height: 112 }}
          />
          {held.pages.length > 1 && <span class="tile-count">{held.pages.length}</span>}
        </div>
      )}
    </div>
  );
}

export interface PictureProps {
  readonly item: PageItem;
  readonly pages: PagesState;
  readonly room: { readonly width: number; readonly height: number };
  readonly url: string | undefined;
  readonly cover?: ComponentChildren;
  readonly isChosen?: boolean;
  /** Lies over the page and does not turn with it. */
  readonly children?: ComponentChildren;
}

/** A page as large as fits into its room, the way it is turned. */
export function Picture({
  item,
  pages,
  room,
  url,
  cover,
  isChosen = false,
  children,
}: PictureProps) {
  const { width, height } = pages.shapes[item.page] ?? { width: 1, height: Math.SQRT2 };
  const isOnSide = item.rotation % 180 !== 0;
  const scale = isOnSide
    ? Math.min(room.width / height, room.height / width)
    : Math.min(room.width / width, room.height / height);
  const [across, down] = [Math.round(width * scale), Math.round(height * scale)];
  const px = (size: number) => `${String(size)}px`;
  return (
    <div class="tile-room" style={{ blockSize: px(room.height) }}>
      <div
        class="tile-sheet"
        style={{
          inlineSize: px(isOnSide ? down : across),
          blockSize: px(isOnSide ? across : down),
        }}
      >
        <div
          class="tile-paper"
          style={{
            inlineSize: px(across),
            blockSize: px(down),
            rotate: `${String(item.rotation)}deg`,
          }}
        >
          {url !== undefined && <img src={url} alt="" draggable={false} decoding="async" />}
          {cover}
        </div>
        {isChosen && (
          <span class="tile-check">
            <PartIcon name="check" />
          </span>
        )}
        {children}
      </div>
    </div>
  );
}

/** Where the pages would land. */
function GapMark({
  gap: { row, column },
  layout,
  isColumn,
}: {
  readonly gap: Gap;
  readonly layout: ReturnType<typeof layoutOf>;
  readonly isColumn: boolean;
}) {
  const { box, edge, gap } = layout;
  const across = isColumn ? edge.across : edge.across + column * (box.width + gap.across);
  const down = edge.down + row * layout.row;
  const style = isColumn
    ? {
        insetInlineStart: `${String(across)}px`,
        insetBlockStart: `${String(down - gap.down / 2)}px`,
        inlineSize: `${String(box.width)}px`,
      }
    : {
        insetInlineStart: `${String(across - gap.across / 2)}px`,
        insetBlockStart: `${String(down)}px`,
        blockSize: `${String(box.height)}px`,
      };
  return (
    <div
      class="tile-gap"
      data-gap={row * layout.columns + column}
      data-way={isColumn ? 'across' : 'down'}
      style={style}
    />
  );
}

/** The two pages beside the gap make room for it. */
function partedAt(position: number, gap: Gap | undefined, columns: number, isRtl: boolean) {
  if (gap === undefined) return {};
  const by = position === gap.gap - 1 ? -PARTED : position === gap.gap ? PARTED : 0;
  const isInRow = Math.floor(position / columns) === gap.row;
  if (by === 0 || (columns > 1 && !isInRow)) return {};
  return {
    translate: columns > 1 ? `${String(isRtl ? -by : by)}px 0` : `0 ${String(by / 2)}px`,
  };
}

interface Around {
  readonly columns: number;
  readonly isRtl: boolean;
  readonly at: number;
  readonly count: number;
  readonly perView: number;
}

/** How many pages further a key goes. */
export function stepOf(
  { key, ctrlKey, metaKey }: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey'>,
  { columns, isRtl, at, count, perView }: Around,
): number | undefined {
  const onwards = isRtl ? -1 : 1;
  const rowStart = at - (at % columns);
  const isFar = ctrlKey || metaKey;
  switch (key) {
    case 'ArrowRight':
      return onwards;
    case 'ArrowLeft':
      return -onwards;
    case 'ArrowDown':
      return columns;
    case 'ArrowUp':
      return -columns;
    case 'PageDown':
      return perView;
    case 'PageUp':
      return -perView;
    case 'Home':
      return (isFar || columns === 1 ? 0 : rowStart) - at;
    case 'End':
      return (isFar || columns === 1 ? count - 1 : Math.min(rowStart + columns, count) - 1) - at;
    default:
      return undefined;
  }
}

/** Those in view first, then those just below and above them. */
function wantedOf(items: readonly PageItem[], inView: readonly number[], ahead: number): number[] {
  const [first = 0, last = -1] = [inView[0], inView.at(-1)];
  const numbers = (from: number, to: number) =>
    items.slice(Math.max(from, 0), Math.max(to, 0)).map(({ page }) => page);
  return [
    ...numbers(first, last + 1),
    ...numbers(last + 1, last + 1 + ahead),
    ...numbers(first - ahead, first),
  ];
}

/** Files that are dragged over the pages land in a gap as well, and anywhere else at the end. */
function useFileGap(
  onFiles: Props['onFiles'],
  gapUnder: (x: number, y: number) => Gap | undefined,
  count: number,
): Gap | undefined {
  const [gap, setGap] = useState<Gap>();
  const latest = useRef({ onFiles, gapUnder, count });
  latest.current = { onFiles, gapUnder, count };
  const isOn = onFiles !== undefined;
  useEffect(() => {
    if (!isOn) return undefined;
    const { signal, abort } = withAbort();
    // First, and alone: anywhere else in the tool a dropped file takes the place of the open one.
    const first = { signal, capture: true };
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true;
    document.addEventListener(
      'dragover',
      (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.stopPropagation();
        const under = latest.current.gapUnder(event.clientX, event.clientY);
        setGap((before) =>
          before?.gap === under?.gap && before?.row === under?.row ? before : under,
        );
      },
      first,
    );
    document.addEventListener(
      'dragleave',
      ({ relatedTarget }) => {
        if (relatedTarget === null) setGap(undefined);
      },
      { signal },
    );
    document.addEventListener(
      'drop',
      (event) => {
        setGap(undefined);
        if (!hasFiles(event)) return;
        // Or the browser would open the file in place of the tool.
        event.preventDefault();
        event.stopPropagation();
        const files = [...(event.dataTransfer?.files ?? [])];
        const { gapUnder: find, onFiles: take, count: end } = latest.current;
        if (files.length > 0) take?.(files, find(event.clientX, event.clientY)?.gap ?? end);
      },
      first,
    );
    return abort;
  }, [isOn]);
  return gap;
}

function withAbort() {
  const listening = new AbortController();
  return {
    signal: listening.signal,
    abort: () => {
      listening.abort();
    },
  };
}
