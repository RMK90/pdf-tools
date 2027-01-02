import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { Children, Place } from './common.ts';
import { pressOf } from './common.ts';
import { useFold } from './fold.ts';
import { PartIcon, type PartIconName } from './icon.tsx';
import { MenuButton, windowRoom } from './menu.tsx';
import { isInRoom, placeBeside, type Rect } from './place.ts';
import { isRtl, useArrowKeys } from './surface.ts';

export interface BarAction {
  readonly id: string;
  readonly label: string;
  readonly icon: PartIconName;
  /** The icon alone is seen. Its name is there for screen readers and under the pointer. */
  readonly isIconOnly?: boolean | undefined;
  readonly isOff?: boolean | undefined;
  /** For one that is on or off, such as bold. */
  readonly isPressed?: boolean | undefined;
  /** A line before it. */
  readonly startsGroup?: boolean | undefined;
  /** It never goes into "More": for "Delete". */
  readonly isKept?: boolean | undefined;
  /** It is always under "More": for what few people need, such as the alignment of a text. */
  readonly isUnderMore?: boolean | undefined;
  readonly onPress: () => void;
}

interface Props {
  /** What it acts on, for screen readers: "Signature". */
  readonly label: string;
  /**
   * Where the thing is in the window now, in pixels: `() => element.getBoundingClientRect()`. Undefined while it is not
   * to be seen. It is asked again whenever something scrolls, changes its size or is touched.
   */
  readonly at: () => Rect | undefined;
  /** What the bar stays in: the area of the pages. Without it, the window. */
  readonly within?: Place | undefined;
  /** Sideways it stays in the window alone, for an area of pages that leaves room beside it. */
  readonly isWide?: boolean | undefined;
  /** What stands first in it: `ColourDots`, a size. */
  readonly lead?: Children;
  readonly actions: readonly BarAction[];
  /** The name of the button that holds what has no room. */
  readonly moreLabel: string;
  /** "below" for words, whose own bar would hide the line above. */
  readonly side?: 'above' | 'below' | undefined;
  /** While the thing is moved. */
  readonly isHidden?: boolean | undefined;
  /** In pixels. */
  readonly gap?: number | undefined;
  /** Escape in the bar: the focus goes back to the thing. */
  readonly onLeave?: (() => void) | undefined;
  readonly place?: Place<HTMLDivElement> | undefined;
}

const EDGE = 8;
const MORE = 44;
/** Pictures in which nothing has moved, after which it no longer looks. */
const STILL = 8;
const SIGNS = ['scroll', 'wheel', 'pointermove', 'pointerup', 'keydown', 'transitionend'] as const;

/** Where nothing more can go behind "More", what stands first is pulled along under a finger. */
function fitLead(bar: HTMLElement, most: number): void {
  const lead = bar.querySelector<HTMLElement>(':scope > .part-lead');
  if (lead === null) return;
  const rest = bar.offsetWidth - lead.offsetWidth;
  const width = rest + lead.scrollWidth > most ? `${String(Math.floor(most - rest))}px` : '';
  if (lead.style.maxInlineSize !== width) lead.style.maxInlineSize = width;
}

/**
 * What can be done with one thing, beside that thing: 12 px above it, below it where there is no room, and never
 * outside of the window. It follows while the page scrolls or its size changes, and covers nothing else.
 *
 * Put it into what scrolls, beside the pages and not inside of one: then the browser moves it with them.
 */
export function FloatingBar({
  label,
  at,
  within,
  isWide = false,
  lead,
  actions,
  moreLabel,
  side = 'above',
  isHidden = false,
  gap = 12,
  onLeave,
  place,
}: Props) {
  const own = useRef<HTMLDivElement>(null);
  const bar = place ?? own;
  const latest = useRef({ at, side, gap });
  latest.current = { at, side, gap };
  const roomNow = (): Rect => {
    const [own, whole] = [within?.current?.getBoundingClientRect(), windowRoom()];
    if (own === undefined || !isWide) return own ?? whole;
    return { left: whole.left, right: whole.right, top: own.top, bottom: own.bottom };
  };
  const inView = actions.filter(({ isUnderMore }) => isUnderMore !== true);
  const shown = useFold({
    row: bar,
    keys: inView.map(({ id, label: text, isIconOnly }) => `${id} ${text} ${String(isIconOnly)}`),
    kept: inView.map(({ isKept }) => isKept === true),
    roomOf: () => {
      const { left, right } = roomNow();
      return right - left - 2 * EDGE;
    },
    more: MORE,
    hasMore: inView.length < actions.length,
  });
  const onKeyDown = useArrowKeys(bar);

  /** How far it has been moved from where it would stand by itself. */
  const moved = useRef({ x: 0, y: 0 });
  const put = (): boolean => {
    const element = bar.current;
    const box = latest.current.at();
    if (element === null) return false;
    const room = roomNow();
    const isSeen = box !== undefined && isInRoom(box, room);
    if (element.dataset.seen !== String(isSeen)) element.dataset.seen = String(isSeen);
    if (!isSeen) return false;
    fitLead(element, room.right - room.left - 2 * EDGE);
    const now = element.getBoundingClientRect();
    const { left, top } = placeBeside(box, now, room, {
      gap: latest.current.gap,
      edge: EDGE,
      side: latest.current.side,
      align: 'start',
      isRtl: isRtl(element),
    });
    const by = { x: Math.round(left - now.left), y: Math.round(top - now.top) };
    if (by.x === 0 && by.y === 0) return false;
    moved.current = { x: moved.current.x + by.x, y: moved.current.y + by.y };
    element.style.translate = `${String(moved.current.x)}px ${String(moved.current.y)}px`;
    return true;
  };
  useLayoutEffect(() => {
    put();
  });
  useEffect(() => {
    let [frame, still] = [0, 0];
    const step = () => {
      still = put() ? 0 : still + 1;
      frame = still < STILL ? requestAnimationFrame(step) : 0;
    };
    const look = () => {
      still = 0;
      if (frame === 0) frame = requestAnimationFrame(step);
    };
    const observer = new ResizeObserver(look);
    if (bar.current !== null) observer.observe(bar.current);
    if (within?.current) observer.observe(within.current);
    const options = { capture: true, passive: true };
    for (const sign of SIGNS) document.addEventListener(sign, look, options);
    window.addEventListener('resize', look);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const sign of SIGNS) document.removeEventListener(sign, look, options);
      window.removeEventListener('resize', look);
    };
  }, []);

  const seen = new Set(inView.filter((_, index) => shown[index] !== false));
  const rest = actions.filter((action) => !seen.has(action));
  return (
    <div
      ref={bar}
      class="part-floating-bar"
      role="toolbar"
      aria-label={label}
      data-ground="floating"
      data-hidden={isHidden || undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && onLeave !== undefined) {
          event.preventDefault();
          event.stopPropagation();
          onLeave();
        } else onKeyDown(event);
      }}
      onPointerDown={(event) => {
        // The page below neither loses what is chosen nor begins to draw.
        event.stopPropagation();
      }}
      onMouseDown={(event) => {
        // Words stay selected.
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
    >
      {lead !== undefined && <div class="part-lead">{lead}</div>}
      {actions.map((action, index) =>
        !seen.has(action) ? null : (
          <button
            key={action.id}
            type="button"
            class="part-action"
            data-fold=""
            data-action={action.id}
            data-starts={
              (action.startsGroup === true && (index > 0 || lead !== undefined)) || undefined
            }
            aria-label={action.isIconOnly === true ? action.label : undefined}
            title={action.isIconOnly === true ? action.label : undefined}
            aria-pressed={action.isPressed}
            aria-disabled={action.isOff === true || undefined}
            onClick={pressOf(action.onPress, action.isOff === true)}
          >
            <PartIcon name={action.icon} />
            {action.isIconOnly !== true && <span>{action.label}</span>}
          </button>
        ),
      )}
      {rest.length > 0 && (
        <span data-fold-more="">
          <MenuButton
            icon="more"
            label={moreLabel}
            align="end"
            items={rest.map(({ id, label: text, icon, isOff, isPressed, onPress }) => ({
              id,
              label: text,
              icon,
              isOff,
              isChecked: isPressed,
              onSelect: onPress,
            }))}
          />
        </span>
      )}
    </div>
  );
}
