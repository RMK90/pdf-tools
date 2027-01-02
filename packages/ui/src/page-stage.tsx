import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { TurnedPicture } from './picture.tsx';
import { FirstStep, type FirstStepProps } from './first-step.tsx';
import { Icon } from './icon.tsx';
import type { PageImages, Thumbnail } from './model.ts';
import type { PageShape, Rotation } from './pages.ts';
import { usePinch } from './pinch.ts';
import { useLanguage } from './text.tsx';
import { turnShape } from './turned.ts';
import { scrollFor, type Spot } from './viewer-zoom.ts';
import { Help } from './workspace.tsx';

/** Times the size at which all of it is in view. */
const ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3, 4] as const;
const [LEAST, MOST] = [Math.min(...ZOOMS), Math.max(...ZOOMS)];

interface StageProps {
  /** Of what lies there. Only the proportions count. */
  readonly shape: PageShape;
  readonly name: string;
  readonly isDrawn: boolean;
  /** How it is used, behind a button. */
  readonly help?: ComponentChildren;
  /** What to do first, directly above the page. */
  readonly first?: FirstStepProps | undefined;
  /** Above everything else. */
  readonly above?: ComponentChildren;
  /** At the start of the line above it. */
  readonly bar?: ComponentChildren;
  /** Told how wide it is shown, in pixels, whenever that changes much. */
  readonly onWidth?: (width: number) => void;
  /** Opens the closer look. It has the larger and smaller sizes, so the stage has none then. */
  readonly onLook?: () => void;
  /** In what scrolls, beside the page: a bar that goes with it. */
  readonly beside?: ComponentChildren;
  /** Places in it are shares of its width and height. */
  readonly children: ComponentChildren;
}

/**
 * Something large to work on. All of it is in view at first, and it can be made larger and smaller
 * from there. The box around it has a height of its own, which says nothing about what it holds.
 */
export function Stage({
  shape,
  name,
  isDrawn,
  help,
  first,
  above,
  bar,
  onWidth,
  onLook,
  beside,
  children,
}: StageProps) {
  const { t } = useLanguage();
  const stage = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  /** What lies between two fingers stays there while the size changes. */
  const anchor = useRef<{ readonly share: Spot; readonly place: Spot }>(undefined);
  usePinch(scroller, {
    zoom: scale,
    zoomTo: (zoom, place) => {
      const box = stage.current?.getBoundingClientRect();
      // The closer look has sizes of its own.
      if (onLook !== undefined || box === undefined || box.width === 0) return;
      const wanted = Math.max(LEAST, Math.min(zoom, MOST));
      // Fingers that only carry the page change no size, and then no place waits for one.
      if (wanted === scale) return;
      anchor.current = {
        share: { x: (place.x - box.x) / box.width, y: (place.y - box.y) / box.height },
        place,
      };
      setScale(wanted);
    },
  });
  useLayoutEffect(() => {
    const held = anchor.current;
    anchor.current = undefined;
    const [outer, inner] = [scroller.current, stage.current?.getBoundingClientRect()];
    if (held === undefined || outer === null || inner === undefined) return;
    const by = scrollFor(inner, held.share, held.place);
    outer.scrollLeft += by.x;
    outer.scrollTop += by.y;
  }, [scale]);
  const tell = useRef(onWidth);
  tell.current = onWidth;
  useLayoutEffect(() => {
    const element = stage.current;
    if (element === null) return undefined;
    let told = 0;
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth;
      // Small changes are not worth another picture.
      if (width === 0 || (width <= told && width > told / 2)) return;
      told = width * 1.1;
      tell.current?.(told);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const enlarge = (to: number | undefined, icon: 'plus' | 'minus', label: string) => (
    <button
      type="button"
      class="icon-button"
      data-zoom={icon}
      aria-label={label}
      aria-disabled={to === undefined}
      onClick={() => {
        if (to !== undefined) setScale(to);
      }}
    >
      <Icon name={icon} />
    </button>
  );
  // Two fingers can leave a size between these.
  const smaller = ZOOMS.findLast((one) => one < scale * 0.99);
  const larger = ZOOMS.find((one) => one > scale * 1.01);
  return (
    <div class="stage-box">
      {above}
      <div class="stage-pages">
        {bar}
        <span class="stage-gap" />
        {help !== undefined && <Help>{help}</Help>}
        {onLook === undefined ? (
          <>
            {enlarge(smaller, 'minus', t('stage.smaller'))}
            {enlarge(larger, 'plus', t('stage.larger'))}
          </>
        ) : (
          <button
            type="button"
            class="icon-button"
            data-look=""
            aria-label={t('stage.larger')}
            onClick={onLook}
          >
            <Icon name="enlarge" />
          </button>
        )}
      </div>
      {first !== undefined && <FirstStep {...first} />}
      <div
        ref={scroller}
        class="stage-scroller"
        data-view=""
        tabIndex={0}
        role="group"
        aria-label={name}
      >
        {/* Places on a page are the same in every language, so this part does not mirror. */}
        <div
          ref={stage}
          class="stage"
          dir="ltr"
          data-drawn={isDrawn}
          data-enlarged={scale > 1}
          data-opens={onLook !== undefined || undefined}
          // The button above does the same for a keyboard.
          onClick={onLook}
          // The browser would drag the picture itself, and take the pointer away from what lies there.
          onDragStart={(event) => {
            event.preventDefault();
          }}
          style={{
            '--zoom': scale,
            '--ratio': shape.width / shape.height,
            aspectRatio: `${String(shape.width)} / ${String(shape.height)}`,
          }}
        >
          {children}
        </div>
        {beside}
      </div>
    </div>
  );
}

interface Props {
  readonly shapes: readonly PageShape[];
  readonly images: PageImages;
  /** Counted from 0. */
  readonly page: number;
  /** Clockwise, on top of the rotation it has in the file. */
  readonly turn?: Rotation;
  /** The pages as they follow each other now, by number. Left out where they are in the order of the file. */
  readonly order?: readonly number[] | undefined;
  readonly onPage: (page: number) => void;
  readonly help?: ComponentChildren;
  /** What to do first, directly above the page. */
  readonly first?: FirstStepProps | undefined;
  /** Above the line with the way to the other pages. */
  readonly above?: ComponentChildren;
  /** In the line above the page, before the help. */
  readonly tools?: ComponentChildren;
  /** In what scrolls, beside the page: a bar that goes with it. */
  readonly beside?: ComponentChildren;
  /** Lies on top of the page. Places in it are shares of its width and height. */
  readonly children: ComponentChildren;
}

/** The longest side of a page picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;

/** One page, large, with things to work on lying on top of it, and the way to the other pages. */
export function PageStage({
  shapes,
  images,
  page,
  turn = 0,
  order,
  onPage,
  help,
  first,
  above,
  tools,
  beside,
  children,
}: Props) {
  const { t } = useLanguage();
  const [width, setWidth] = useState(0);
  const [picture, setPicture] = useState<{ readonly page: number; readonly image: Thumbnail }>();
  const { width: across, height: down } = turnShape(shapes[page] ?? { width: 1, height: 1 }, turn);
  const shape = { width: across, height: down };

  useEffect(() => {
    if (width === 0) return undefined;
    let isCurrent = true;
    const longest = width * devicePixelRatio * Math.max(1, shape.height / shape.width);
    void images.large(page, Math.round(Math.min(longest, MAX_PIXELS))).then((image) => {
      if (isCurrent && image !== undefined) setPicture({ page, image });
    });
    return () => {
      isCurrent = false;
    };
  }, [images, page, width, shape.height, shape.width]);

  /** Where the page is, from 0. */
  const position = order === undefined ? page : order.indexOf(page);
  const pageAt = (at: number) => (order === undefined ? at : (order[at] ?? -1));
  const step = (name: 'earlier' | 'later', to: number, label: string) => (
    <button
      type="button"
      class="icon-button"
      data-page={name}
      aria-label={label}
      aria-disabled={shapes[to] === undefined}
      onClick={() => {
        if (shapes[to] !== undefined) onPage(to);
      }}
    >
      <Icon name={name} />
    </button>
  );
  return (
    <Stage
      shape={shape}
      name={t('stage.name')}
      isDrawn={picture?.page === page}
      help={help}
      first={first}
      above={above}
      onWidth={setWidth}
      beside={beside}
      bar={
        <>
          {step('earlier', pageAt(position - 1), t('stage.previous'))}
          <span aria-live="polite">
            {t('stage.page', { page: position + 1, total: order?.length ?? shapes.length })}
          </span>
          {step('later', pageAt(position + 1), t('stage.next'))}
          {tools !== undefined && (
            <>
              <span class="stage-gap" />
              {tools}
            </>
          )}
        </>
      }
    >
      {picture?.page === page && (
        <TurnedPicture isPage of={picture.image} turn={turn} box={shape} />
      )}
      {children}
    </Stage>
  );
}

/** Where something lies on the stage, for its style. */
export function placeStyle(
  { x, y, width, height }: Record<'x' | 'y' | 'width' | 'height', number>,
  page: PageShape,
) {
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  return {
    insetInlineStart: share(x, page.width),
    insetBlockStart: share(y, page.height),
    inlineSize: share(width, page.width),
    blockSize: share(height, page.height),
  };
}
