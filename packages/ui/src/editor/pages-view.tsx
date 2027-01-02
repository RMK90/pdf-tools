import { locales } from '@pdf-tools/i18n/words';
import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { PageImages } from '../model.ts';
import type { PagesState, PageShape } from '../pages.ts';
import { turnedStyle } from '../picture.tsx';
import { useLanguage } from '../text.tsx';
import { seenPage, type TurnedPage } from '../turned.ts';
import { usePinch } from '../pinch.ts';
import { clampZoom, stepZoom } from '../viewer-zoom.ts';
import { isSecond, isTap } from './frame/tap.ts';
import {
  layPages,
  mostSeen,
  pictureSize,
  rangeIn,
  spotAt,
  topOf,
  type Fit,
  type PageSpot,
  type Sheet,
  type Size,
} from './sheet.ts';

/** What the editor can ask of the view. */
export interface PagesHandle {
  /** Opens a page and shows it from its top, or from a place in it, as a share of its height. */
  readonly show: (page: number, share?: number) => void;
  /** Opens a page, and moves the view only as far as it takes to see this place, in shares of it. */
  readonly reveal: (page: number, at: Spot) => void;
  /** A step larger or smaller. */
  readonly zoom: (by: 1 | -1) => void;
  readonly fit: (to: Fit) => void;
  /** To a size, in times of the one that fits. */
  readonly zoomTo: (zoom: number) => void;
  /** Whether there is a step in this direction. */
  readonly canZoom: (by: 1 | -1) => boolean;
  readonly move: (to: Move) => void;
}

/** By one view, or to the ends of the file. */
export type Move = 'up' | 'down' | 'first' | 'last';

/** What is in view, for the bars around the pages. */
export interface SeenNow {
  /** The page that fills most of the view, by its number. */
  readonly page: number;
  /** Of the open page, in pixels for each point. 0 until it is known. */
  readonly scale: number;
}

interface Props {
  readonly handle: RefObject<PagesHandle | null>;
  readonly pages: PagesState;
  readonly images: PageImages;
  /** Changes when a page needs another picture. The one before stays until that is there. */
  readonly edition?: (page: number) => string;
  /** The one that is open, by its number. */
  readonly page: number;
  /** Another one is to be open: it was asked for, pressed, or fills the view. */
  readonly onPage: (page: number) => void;
  readonly size: Size;
  readonly onSize: (size: Size) => void;
  /** Pages that stay there while they are out of view, because a selection begins or ends in them. */
  readonly kept: readonly number[];
  /** Before anything on the pages hears of a press or a click. */
  readonly onPress: ((event: PointerEvent) => void) | undefined;
  readonly onClickCapture: (event: MouseEvent) => void;
  readonly onSeen: (now: SeenNow) => void;
  /** The column of text at a place, in shares of a page. With it, two taps make that column as wide as the view. */
  readonly columnAt?:
    | ((page: number, at: Spot) => Promise<{ readonly from: number; readonly to: number }>)
    | undefined;
  /** Scrolls with the pages and lies over them, such as the bar of the chosen thing. */
  readonly floating?: ComponentChildren;
  /**
   * The layer with the things on a page. Every page has one, so that nothing below it is made anew. The scale is
   * that of the page on the screen, in pixels for each point.
   */
  readonly layer: (
    page: number,
    shape: TurnedPage,
    isOpen: boolean,
    scale: number,
  ) => ComponentChildren;
  /** Above it, on the open page alone. */
  readonly over: ComponentChildren;
  /** The same for each of the others. */
  readonly still: (page: number) => ComponentChildren;
}

/** Shares of the height of the view, above and below it, in which pages are drawn as well. */
const SPARE = 0.25;
/** In ms: how long a page stays in view before it is drawn, and before it is the open one. */
const [DRAW_AFTER, OPEN_AFTER] = [60, 100];
/** How much of a view Page Down moves on. */
const STRIDE = 0.9;
/** In pixels: what the search covers at the top, and how near an edge is out of view. */
const [UNDER_PANEL, EDGE] = [64, 24];

interface Seen {
  readonly from: number;
  readonly to: number;
  /** The page that fills most of the view. */
  readonly most: number;
}

/**
 * The pages one under the other. Only those in view are there. One of them is open: the one that is
 * worked on, or else fills most of the view (docs/tools/edit-pdf-reader.md).
 */
export function PagesView({
  handle,
  pages,
  images,
  edition,
  page,
  onPage,
  size,
  onSize,
  kept,
  onPress,
  onClickCapture,
  onSeen,
  columnAt,
  floating,
  layer,
  over,
  still,
}: Props) {
  const { locale, t } = useLanguage();
  const scroller = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<PageShape>({ width: 0, height: 0 });
  const { items, shapes } = pages;
  const seenPages = useMemo(
    () =>
      items.flatMap((item) => {
        const shape = seenPage({ items: [item], shapes }, item.page);
        return shape === undefined ? [] : [{ ...shape, page: item.page }];
      }),
    [items, shapes],
  );
  const sheet = useMemo(() => layPages(seenPages, room, size), [seenPages, room, size]);
  const [seen, setSeen] = useState<Seen>({ from: 0, to: 0, most: page });

  /** The page that this view has asked for itself, because it is in view already. */
  const followed = useRef<number | undefined>(undefined);
  /** Where in the next page to go. */
  const goal = useRef<(PageSpot & { readonly near?: Spot }) | undefined>(undefined);
  /** While the view stands as it was put, its page stays open, also when another fills more of it. */
  const held = useRef<number | undefined>(undefined);
  /** The last known height. After a change of sizes, the browser may have cut it. */
  const lastTop = useRef(0);
  const before = useRef<{ readonly sheet: Sheet; readonly page: number } | undefined>(undefined);
  /** What is to stay in its place while the size changes: a place in a page, and where it is seen. */
  const anchor = useRef<(PageSpot & { readonly across: number; readonly at: Spot }) | undefined>(
    undefined,
  );
  const press = useRef<Press | undefined>(undefined);

  const look = (top = scroller.current?.scrollTop ?? 0) => {
    lastTop.current = top;
    if (room.width === 0) return;
    const spare = room.height * SPARE;
    const [from, to] = rangeIn(sheet, top - spare, room.height + 2 * spare);
    // Whoever went to a page is there, also when the next one takes more of the view.
    const isHeld = held.current !== undefined;
    const most = isHeld ? page : (mostSeen(sheet, top, room.height, page) ?? page);
    setSeen((now) =>
      now.from === from && now.to === to && now.most === most ? now : { from, to, most },
    );
  };
  const scrollTo = (top: number) => {
    const element = scroller.current;
    if (element === null) return;
    if (Math.abs(element.scrollTop - top) > 0.5) element.scrollTop = top;
    held.current = element.scrollTop;
    look(element.scrollTop);
  };

  /** Moves the view if a place in a page is out of it, or below what lies over the pages. */
  const bring = (to: number, { x, y }: Spot) => {
    const element = scroller.current;
    const place = sheet.places.find((one) => one.page === to);
    if (element === null || place === undefined) return;
    const top = place.top + y * place.height;
    const { scrollTop, scrollLeft } = element;
    const isSeen = top > scrollTop + UNDER_PANEL && top < scrollTop + room.height - EDGE;
    scrollTo(isSeen ? scrollTop : top - room.height * 0.35);
    const start = (Math.max(room.width, sheet.width) - place.width) / 2;
    const left = start + x * place.width;
    if (left < scrollLeft + EDGE || left > scrollLeft + room.width - EDGE) {
      element.scrollLeft = left - room.width / 2;
    }
  };

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    const measure = () => {
      const { paddingInlineStart, paddingBlockStart, paddingBlockEnd } = getComputedStyle(element);
      // The room does not depend on a bar at the end, which comes and goes with the width of the pages.
      const width = element.clientWidth - 2 * parseFloat(paddingInlineStart);
      const height =
        element.offsetHeight -
        2 * element.clientTop -
        parseFloat(paddingBlockStart) -
        parseFloat(paddingBlockEnd);
      setRoom((now) => (now.width === width && now.height === height ? now : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  // After every change of the pages, their sizes or the open one, the view is put where it belongs.
  useLayoutEffect(() => {
    const element = scroller.current;
    if (element === null || room.width === 0) return;
    const was = before.current;
    before.current = { sheet, page };
    const isNew = was?.page !== page;
    const isFollowed = isNew && followed.current === page;
    const [to, zoomed] = [goal.current, anchor.current];
    anchor.current = undefined;
    if (isNew) [followed.current, goal.current] = [undefined, undefined];
    if (isNew && to?.page === page && to.near !== undefined) bring(page, to.near);
    else if (was === undefined || (isNew && !isFollowed)) {
      scrollTo(topOf(sheet, to?.page === page ? to : { page, share: 0 }) ?? 0);
    } else if (was.sheet !== sheet) {
      // Another page was about to open, because it is in view. It still is.
      const opensNext = held.current === undefined && seen.most !== page;
      const isCut = element.scrollTop >= element.scrollHeight - element.clientHeight - 1;
      const top = isCut ? Math.max(lastTop.current, element.scrollTop) : element.scrollTop;
      if (zoomed !== undefined) {
        const place = sheet.places.find((one) => one.page === zoomed.page);
        scrollTo((topOf(sheet, zoomed) ?? 0) - zoomed.at.y);
        if (place !== undefined) {
          const start = (Math.max(room.width, sheet.width) - place.width) / 2;
          element.scrollLeft = start + zoomed.across * place.width - zoomed.at.x;
        }
      } else scrollTo(topAfter(was.sheet, sheet, top, room.height, page) ?? 0);
      if (opensNext) {
        held.current = undefined;
        look(element.scrollTop);
      }
    } else if (isFollowed) look();
    const pressed = press.current;
    if (isFollowed && pressed?.waits === true) {
      pressed.waits = false;
      // Once all that belongs to this change is done, the tool around this view included.
      queueMicrotask(() => {
        hand(pressed);
        // Handing it on is a press as well, and this one is still waiting for its click.
        press.current = pressed;
      });
    }
  }, [sheet, page]);

  const show = (to: number, share = 0) => {
    if (to === page) scrollTo(topOf(sheet, { page, share }) ?? 0);
    else {
      goal.current = { page: to, share };
      onPage(to);
    }
  };
  const reveal = (to: number, near: Spot) => {
    if (to === page) bring(page, near);
    else {
      goal.current = { page: to, share: near.y, near };
      onPage(to);
    }
  };

  /** Opens a page that is in view, which stays where it is. */
  const follow = (to: number) => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest('.stage') !== null) {
      // What is typed in is finished there, as with a click elsewhere.
      active.blur();
      scroller.current?.focus({ preventScroll: true });
    }
    followed.current = to;
    held.current = scroller.current?.scrollTop;
    onPage(to);
  };
  /** Something on the open page is in use, and in view. */
  const isWorkedOn = () => {
    const element = scroller.current;
    const [worked] = element?.querySelectorAll('.stage :focus, .stage [data-selected=true]') ?? [];
    if (element === null || worked === undefined) return false;
    const [box, view] = [worked.getBoundingClientRect(), element.getBoundingClientRect()];
    return box.bottom > view.top && box.top < view.bottom;
  };
  const mostNow = () => mostSeen(sheet, scroller.current?.scrollTop ?? 0, room.height, page);
  const latest = useRef({ page, follow, isWorkedOn, mostNow });
  latest.current = { page, follow, isWorkedOn, mostNow };
  useEffect(() => {
    if (seen.most === page || held.current !== undefined) return undefined;
    const timer = setTimeout(() => {
      const now = latest.current;
      // As the view stands now. It may have moved since, which Safari tells later.
      const most = now.mostNow();
      if (most !== undefined && most !== now.page && !now.isWorkedOn()) now.follow(most);
    }, OPEN_AFTER);
    return () => {
      clearTimeout(timer);
    };
  });
  const onScroll = () => {
    const top = scroller.current?.scrollTop ?? 0;
    if (held.current !== undefined && Math.abs(top - held.current) > 2) held.current = undefined;
    // What was worked on may have left the view, while the same page still fills it.
    if (held.current === undefined && seen.most !== page) setTurns((count) => count + 1);
    look(top);
  };
  const [, setTurns] = useState(0);

  const numberAt = (target: EventTarget | null) => {
    const own = (target as Element | null)?.closest('.stage-page')?.getAttribute('data-number');
    return own == null ? undefined : Number(own);
  };
  /** Whoever presses the open page is there, also when another one fills more of the view and was about to open. */
  const stay = () => {
    held.current = scroller.current?.scrollTop;
    look();
  };
  const onPointerDown = (event: PointerEvent) => {
    press.current = undefined;
    const number = numberAt(event.target);
    // A finger that begins on another page may be about to scroll. Its click says that it was none.
    if (number === undefined || event.button !== 0) return;
    if (event.pointerType === 'touch') return;
    if (number === page) {
      stay();
      return;
    }
    press.current = { kind: 'down', event, waits: true };
    follow(number);
  };
  const onClick = (event: MouseEvent) => {
    const pressed = press.current;
    press.current = undefined;
    if (pressed?.gives !== undefined) {
      if (!pressed.gives.contains(event.target as Node)) giveClick(pressed.gives);
      return;
    }
    const number = numberAt(event.target);
    if (number === undefined) return;
    if (number === page) {
      stay();
      return;
    }
    press.current = { kind: 'click', event, waits: true };
    follow(number);
  };

  /** What is at this place on the screen, or else in the middle, stays there when the size changes. */
  const holdPlace = (place?: Spot) => {
    const element = scroller.current;
    if (element === null) return;
    const { left, top } = element.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(element).paddingBlockStart);
    const at =
      place === undefined
        ? { x: room.width / 2, y: room.height / 2 }
        : { x: place.x - left - pad, y: place.y - top - pad };
    const spot = spotAt(sheet, element.scrollTop + at.y);
    const held = sheet.places.find((one) => one.page === spot?.page);
    if (spot !== undefined && held !== undefined) {
      const start = (Math.max(room.width, sheet.width) - held.width) / 2;
      anchor.current = { ...spot, at, across: (element.scrollLeft + at.x - start) / held.width };
    }
  };
  const zoomTo = (wanted: number, place?: Spot) => {
    const zoom = clampZoom(wanted);
    if (zoom === size.zoom) return;
    holdPlace(place);
    onSize({ ...size, zoom });
  };
  usePinch(scroller, { zoom: size.zoom, zoomTo });
  const openPlace = sheet.places.find((place) => place.page === page);
  const openShape = seenPages.find((shape) => shape.page === page);
  const scale = (openPlace?.width ?? 0) / (openShape?.width ?? 1);
  useEffect(() => {
    onSeen({ page: seen.most, scale });
  }, [seen.most, scale]);
  /** Two taps: the column that was tapped gets the width of the view, and everything is as it was with two more. */
  const enlargeAt = async (number: number, at: Spot, place: Spot) => {
    if (columnAt === undefined) return;
    if (size.zoom > 1.05) {
      zoomTo(1, place);
      return;
    }
    const { from, to } = await columnAt(number, at);
    const tapped = sheet.places.find((one) => one.page === number);
    if (tapped === undefined) return;
    const zoom = clampZoom((size.zoom * room.width * 0.96) / ((to - from) * tapped.width));
    // Nearly as large already, so that two taps do something in any case.
    const wanted = zoom < 1.2 ? 2 : zoom;
    holdPlace(place);
    if (anchor.current !== undefined)
      anchor.current = {
        ...anchor.current,
        across: (from + to) / 2,
        at: { ...anchor.current.at, x: room.width / 2 },
      };
    onSize({ ...size, zoom: wanted });
  };
  const taps = useRef<{
    down?: { x: number; y: number; when: number } | undefined;
    first?: { x: number; y: number; when: number } | undefined;
  }>({});
  const onTouchDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return;
    const { clientX: x, clientY: y, timeStamp: when } = event;
    taps.current.down = event.isPrimary ? { x, y, when } : undefined;
    if (!event.isPrimary) taps.current.first = undefined;
  };
  const onTouchUp = (event: PointerEvent) => {
    const { down, first } = taps.current;
    if (event.pointerType !== 'touch' || down === undefined || columnAt === undefined) return;
    const up = { x: event.clientX, y: event.clientY, when: event.timeStamp };
    const target = event.target as Element;
    const page = target.closest('.stage-page');
    taps.current = { first: undefined };
    if (!isTap(down, up) || page === null || target.closest(NO_TAPS) !== null) return;
    if (!isSecond(first, up)) {
      taps.current.first = up;
      return;
    }
    const box = page.getBoundingClientRect();
    const at = { x: (up.x - box.x) / box.width, y: (up.y - box.y) / box.height };
    void enlargeAt(Number(page.getAttribute('data-number')), at, up);
  };
  handle.current = {
    show,
    reveal,
    zoomTo: (zoom) => {
      zoomTo(zoom);
    },
    canZoom: (by) => stepZoom(size.zoom, by) !== size.zoom,
    zoom: (by) => {
      zoomTo(stepZoom(size.zoom, by));
    },
    fit: (fit) => {
      if (fit === size.fit && size.zoom === 1) {
        show(page);
        return;
      }
      // All of the page that is open, and not the ends of two.
      if (fit === 'page') {
        anchor.current = { page, share: 0, across: 0.5, at: { x: room.width / 2, y: 0 } };
      } else holdPlace();
      onSize({ fit, zoom: 1 });
    },
    move: (to) => {
      const element = scroller.current;
      if (element === null) return;
      const by = to === 'up' ? -STRIDE : STRIDE;
      if (to === 'first') element.scrollTop = 0;
      else if (to === 'last') element.scrollTop = element.scrollHeight;
      else element.scrollTop += by * room.height;
    },
  };
  // The open page is always there, whatever else is in view, and so is what a selection needs.
  const shown = sheet.places.filter(
    (place, at) =>
      (at >= seen.from && at < seen.to) || place.page === page || kept.includes(place.page),
  );
  const longest = pictureSize(shown);
  return (
    <div class="stage-box">
      {/* Places on a page are the same in every language, so this part does not mirror. */}
      <div
        ref={scroller}
        class="stage-scroller"
        data-view=""
        dir="ltr"
        tabIndex={0}
        role="group"
        aria-label={t('stage.name')}
        onScroll={onScroll}
      >
        <div
          class="stage-sheet"
          // In the middle by CSS, so that a page goes straight to its new place when a panel opens at either side.
          style={{
            inlineSize: sheet.width > room.width ? `${String(sheet.width)}px` : '100%',
            blockSize: `${String(sheet.height)}px`,
          }}
          // The browser would drag a picture itself, and take the pointer away from what lies there.
          onDragStart={(event) => {
            event.preventDefault();
          }}
          onPointerDownCapture={(event) => {
            onTouchDown(event);
            onPress?.(event);
          }}
          onPointerUpCapture={onTouchUp}
          onPointerDown={onPointerDown}
          onClickCapture={onClickCapture}
          onClick={onClick}
        >
          {shown.map((place) => {
            const shape = seenPage(pages, place.page);
            if (shape === undefined) return null;
            const isOpen = place.page === page;
            return (
              <SheetPage
                key={place.page}
                {...{ images, shape, isOpen, longest }}
                number={place.page}
                edition={edition?.(place.page) ?? ''}
                size={place}
                style={{
                  insetBlockStart: `${String(place.top)}px`,
                  insetInlineStart: `calc(50% - ${String(place.width / 2)}px)`,
                  inlineSize: `${String(place.width)}px`,
                  blockSize: `${String(place.height)}px`,
                }}
              >
                {layer(place.page, shape, isOpen, place.width / shape.width)}
                {isOpen ? (
                  over
                ) : (
                  <div class="page-still" inert>
                    {still(place.page)}
                  </div>
                )}
              </SheetPage>
            );
          })}
          {/* The bars are read, so they do mirror. */}
          <div class="stage-floating" dir={locales[locale].dir}>
            {floating}
          </div>
        </div>
      </div>
    </div>
  );
}

/** What has a use for a tap of its own. */
const NO_TAPS = 'button, input, textarea, select, a, [data-placed], .part-floating-bar';

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** A press on a page that was not open yet, for what lies there once it is. */
interface Press {
  readonly kind: 'down' | 'click';
  readonly event: MouseEvent;
  /** Its page is about to open. */
  waits: boolean;
  /** What was under the pointer then, and gets the click. */
  gives?: HTMLElement;
}

/** Gives a press to what is there now that the page is open: a field, or a thing to be moved. */
function hand(press: Press): void {
  const { kind, event } = press;
  const { clientX, clientY, target } = event;
  const found = document.elementFromPoint(clientX, clientY);
  if (!(found instanceof HTMLElement)) return;
  const at = { bubbles: true, cancelable: true, clientX, clientY };
  if (kind === 'click') {
    const thing = found.closest<HTMLElement>('[data-placed]');
    if (thing !== null) thing.focus();
    // With its place, since a mark can lie over what it is for.
    else if (found.matches('.line')) {
      found.focus({ preventScroll: true });
      found.dispatchEvent(new MouseEvent('click', at));
    } else if (found.closest(CONTROLS) !== null) giveClick(found);
    else found.dispatchEvent(new MouseEvent('click', at));
    return;
  }
  // The layer below all things was there before, and has had this press.
  if (found === target) return;
  if (found.closest('[data-placed]') === null) press.gives = found;
  const { pointerId, pointerType } = event as PointerEvent;
  const more = { pointerId, pointerType, isPrimary: true, button: 0, buttons: 1 };
  found.dispatchEvent(new PointerEvent('pointerdown', { ...at, ...more }));
}

const CONTROLS = 'button, input, select, textarea';
function giveClick(found: HTMLElement): void {
  const control = found.closest<HTMLElement>(CONTROLS) ?? found;
  control.focus({ preventScroll: true });
  control.click();
}

/** Where the view belongs after the pages have changed: at the same place of the same page. */
function topAfter(
  was: Sheet,
  now: Sheet,
  top: number,
  height: number,
  page: number,
): number | undefined {
  const isSameOrder =
    was.places.length === now.places.length &&
    was.places.every((place, at) => place.page === now.places[at]?.page);
  const spot = spotAt(was, top);
  if (isSameOrder && spot !== undefined) return topOf(now, spot);
  // The open page goes where it went, and the view goes with it.
  const [before, after] = [was, now].map(({ places }) => places.find((one) => one.page === page));
  if (after === undefined) return spot && topOf(now, spot);
  if (before === undefined || before.top > top + height || before.top + before.height < top)
    return after.top;
  return after.top + ((top - before.top) * after.height) / before.height;
}

interface SheetPageProps {
  readonly number: number;
  readonly shape: TurnedPage;
  /** On the screen, in pixels. */
  readonly size: PageShape;
  readonly isOpen: boolean;
  readonly images: PageImages;
  readonly edition: string;
  /** The longest side of its picture at most. */
  readonly longest: number;
  readonly style: Readonly<Record<string, string>>;
  readonly children: ComponentChildren;
}

/** One page, and its picture for as long as it is there. */
function SheetPage({
  number,
  shape,
  size,
  isOpen,
  images,
  edition,
  longest,
  style,
  children,
}: SheetPageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(0);
  const [drawnEdition, setDrawnEdition] = useState(edition);
  const asked = useRef('');
  const side = Math.max(size.width, size.height) * devicePixelRatio;
  const wanted = Math.min(Math.round(side * 1.1), longest);
  // Small changes are not worth another picture. A much smaller one gives memory back.
  const isSharp = drawn > 0 && drawn >= Math.min(side, longest) * 0.98 && drawn <= wanted * 2;
  const isNew = drawnEdition !== edition;
  const isRight = isSharp && !isNew;
  const name = `${String(wanted)} ${edition}`;
  useEffect(() => {
    if (isRight || wanted <= 1 || asked.current === name) return undefined;
    let isCurrent = true;
    const timer = setTimeout(
      () => {
        asked.current = name;
        void images.large(number, wanted).then((image) => {
          const own = canvas.current;
          if (!isCurrent) return;
          asked.current = '';
          if (image === undefined || own === null) return;
          [own.width, own.height] = [image.width, image.height];
          // Drawn and let go: the canvas is the one copy that is kept.
          own
            .getContext('2d')
            ?.putImageData(new ImageData(image.pixels, image.width, image.height), 0, 0);
          setDrawn(wanted);
          setDrawnEdition(edition);
        });
      },
      // Two fingers change the size many times before they rest.
      isOpen && (drawn === 0 || (isSharp && isNew)) ? 0 : DRAW_AFTER,
    );
    return () => {
      isCurrent = false;
      asked.current = '';
      clearTimeout(timer);
    };
  }, [images, number, wanted, edition, isRight]);
  useEffect(() => {
    const own = canvas.current;
    return () => {
      // Safari keeps the memory of a canvas for a while after it is gone.
      if (own !== null) [own.width, own.height] = [0, 0];
    };
  }, []);
  const soon = drawn > 0 ? undefined : images.get(number);
  return (
    <div
      class={isOpen ? 'stage-page stage' : 'stage-page'}
      data-number={number}
      data-drawn={drawn > 0}
      style={style}
    >
      <div class="turned page-picture" style={turnedStyle(shape.by, shape)}>
        {soon !== undefined && <img src={soon} alt="" />}
        <canvas ref={canvas} />
      </div>
      {children}
    </div>
  );
}
