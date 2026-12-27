import { locales } from '@pdf-tools/i18n/words';
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Picture } from './picture.tsx';
import { Icon, type IconName } from './icon.tsx';
import type { Thumbnail } from './model.ts';
import { useLanguage } from './text.tsx';
import { clampZoom, scrollFor, stepZoom, type Spot } from './viewer-zoom.ts';

/** Pages or pictures to go through, one at a time. */
export interface Look {
  readonly count: number;
  /** Where it begins, counted from 0. */
  readonly at: number;
  readonly titleOf: (at: number) => string;
  /** Drawn with its longest side at most this long, or the address of a picture. */
  readonly draw: (at: number, fit: number) => Promise<Thumbnail | string | undefined>;
  /** By how much it is turned, in degrees. */
  readonly turnOf?: (at: number) => number;
  /** Told what was shown last. */
  readonly onClose?: (at: number) => void;
}

const ViewerContext = createContext<(look: Look) => void>(() => undefined);

/** Opens the closer look at a page or picture. The same one everywhere. */
export const useViewer = () => useContext(ViewerContext);

export function ViewerProvider({ children }: { readonly children: ComponentChildren }) {
  const [look, setLook] = useState<Look>();
  // Always the same function, so that nothing below is drawn again for it.
  const [open] = useState(() => (next: Look) => {
    setLook(next);
  });
  return (
    <ViewerContext.Provider value={open}>
      {children}
      {look !== undefined && (
        <Viewer
          look={look}
          onClose={(at) => {
            setLook(undefined);
            look.onClose?.(at);
          }}
        />
      )}
    </ViewerContext.Provider>
  );
}

/** The longest side of a picture. More would not be seen, and fills the memory of phones. */
const MAX_PIXELS = 2400;

interface Shown {
  readonly at: number;
  readonly image: Thumbnail | string;
  readonly width: number;
  readonly height: number;
}

function Viewer({
  look,
  onClose,
}: {
  readonly look: Look;
  readonly onClose: (at: number) => void;
}) {
  const { locale, t } = useLanguage();
  const { dir } = locales[locale];
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(look.at);
  const [fit, setFit] = useState<'page' | 'width'>('page');
  const [zoom, setZoom] = useState(1);
  const [shown, setShown] = useState<Shown>();
  const [isMissing, setIsMissing] = useState(false);
  /** The longest side that is worth drawing now, in pixels of the screen. */
  const [detail, setDetail] = useState(0);

  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);

  useLayoutEffect(() => {
    const element = sheet.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(() => {
      const longest = Math.max(element.clientWidth, element.clientHeight) * devicePixelRatio;
      // Small changes are not worth another picture.
      setDetail((now) => (longest <= now ? now : Math.min(Math.round(longest * 1.2), MAX_PIXELS)));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (detail === 0) return undefined;
    let isCurrent = true;
    const show = (image: Thumbnail | string, width: number, height: number) => {
      if (isCurrent) setShown({ at, image, width, height });
    };
    void look.draw(at, detail).then(async (image) => {
      if (image === undefined) {
        if (isCurrent) setIsMissing(true);
      } else if (typeof image === 'string') {
        const { width, height } = await sizeOfPicture(image);
        show(image, width, height);
      } else show(image, image.width, image.height);
    });
    return () => {
      isCurrent = false;
    };
  }, [look, at, detail]);

  const go = (to: number) => {
    if (to < 0 || to >= look.count) return;
    setIsMissing(false);
    setAt(to);
    if (scroller.current !== null) scroller.current.scrollTop = 0;
  };

  /** What lies under the fingers or the pointer stays there while the size changes. */
  const anchor = useRef<{ readonly share: Spot; readonly place: Spot }>(undefined);
  const zoomTo = (next: number, place?: Spot) => {
    const box = sheet.current?.getBoundingClientRect();
    const around = scroller.current?.getBoundingClientRect();
    if (box === undefined || around === undefined) return;
    const middle = { x: around.x + around.width / 2, y: around.y + around.height / 2 };
    const spot = place ?? middle;
    anchor.current = {
      share: { x: (spot.x - box.x) / box.width, y: (spot.y - box.y) / box.height },
      place: spot,
    };
    setZoom(clampZoom(next));
  };
  useLayoutEffect(() => {
    const held = anchor.current;
    anchor.current = undefined;
    const [outer, inner] = [scroller.current, sheet.current?.getBoundingClientRect()];
    if (held === undefined || outer === null || inner === undefined) return;
    const by = scrollFor(inner, held.share, held.place);
    outer.scrollLeft += by.x;
    outer.scrollTop += by.y;
  }, [zoom]);

  // Two fingers, or a wheel with Ctrl, which is also how a touchpad reports a pinch.
  const latest = useRef({ zoom, zoomTo });
  latest.current = { zoom, zoomTo };
  useEffect(() => {
    const element = scroller.current;
    if (element === null) return undefined;
    let pinch: { readonly apart: number; readonly zoom: number } | undefined;
    const fingers = ({ touches }: TouchEvent) => {
      const [first, second] = touches;
      if (first === undefined || second === undefined) return undefined;
      return {
        apart: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY),
        middle: {
          x: (first.clientX + second.clientX) / 2,
          y: (first.clientY + second.clientY) / 2,
        },
      };
    };
    const onStart = (event: TouchEvent) => {
      const two = fingers(event);
      pinch = two && { apart: Math.max(two.apart, 1), zoom: latest.current.zoom };
    };
    const onMove = (event: TouchEvent) => {
      const two = fingers(event);
      if (two === undefined || pinch === undefined) return;
      event.preventDefault();
      latest.current.zoomTo((pinch.zoom * two.apart) / pinch.apart, two.middle);
    };
    const onEnd = () => {
      pinch = undefined;
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const next = latest.current.zoom * Math.exp(-event.deltaY / 300);
      latest.current.zoomTo(next, { x: event.clientX, y: event.clientY });
    };
    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', onEnd);
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', onEnd);
      element.removeEventListener('wheel', onWheel);
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Tab') {
      keepInside(dialog.current, event);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const outer = scroller.current;
    const isWide = outer !== null && outer.scrollWidth > outer.clientWidth + 1;
    const forward = dir === 'rtl' ? -1 : 1;
    const act: Record<string, (() => void) | undefined> = {
      // A page that is wider than its box moves with the arrows, once it has the focus.
      ...(isWide && event.target === outer
        ? {}
        : {
            ArrowRight: () => {
              go(at + forward);
            },
            ArrowLeft: () => {
              go(at - forward);
            },
          }),
      '+': () => {
        zoomTo(stepZoom(zoom, 1));
      },
      '=': () => {
        zoomTo(stepZoom(zoom, 1));
      },
      '-': () => {
        zoomTo(stepZoom(zoom, -1));
      },
      '0': () => {
        fitTo('page');
      },
    };
    const found = act[event.key];
    if (found === undefined) return;
    event.preventDefault();
    found();
  };
  const fitTo = (how: 'page' | 'width') => {
    setFit(how);
    setZoom(1);
    scroller.current?.scrollTo(0, 0);
  };

  const isDrawn = shown?.at === at;
  const turn = look.turnOf?.(at) ?? 0;
  const isTurned = turn % 180 !== 0;
  // Until it is drawn, as high as most pages are.
  const { width, height } = isDrawn ? shown : { width: 1, height: 1.414 };
  const ratio = isTurned ? height / width : width / height;
  const press = (
    name: string,
    icon: IconName,
    label: string,
    onPress: () => void,
    { isOff = false, isOn }: { readonly isOff?: boolean; readonly isOn?: boolean } = {},
  ) => (
    <button
      type="button"
      class="icon-button"
      data-viewer={name}
      aria-label={label}
      title={label}
      aria-disabled={isOff}
      aria-pressed={isOn}
      onClick={() => {
        if (!isOff) onPress();
      }}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <dialog
      ref={dialog}
      class="viewer"
      aria-labelledby={titleId}
      onClose={() => {
        onClose(at);
      }}
      onKeyDown={onKeyDown}
    >
      <div class="viewer-bar">
        <div class="viewer-group">
          {look.count > 1 &&
            press(
              'previous',
              'earlier',
              t('viewer.previous'),
              () => {
                go(at - 1);
              },
              { isOff: at === 0 },
            )}
          <h2 id={titleId} class="viewer-title" aria-live="polite">
            {look.titleOf(at)}
          </h2>
          {look.count > 1 &&
            press(
              'next',
              'later',
              t('viewer.next'),
              () => {
                go(at + 1);
              },
              { isOff: at === look.count - 1 },
            )}
        </div>
        <div class="viewer-group">
          {press(
            'fit-page',
            'fitPage',
            t('viewer.fitPage'),
            () => {
              fitTo('page');
            },
            { isOn: fit === 'page' && zoom === 1 },
          )}
          {press(
            'fit-width',
            'fitWidth',
            t('viewer.fitWidth'),
            () => {
              fitTo('width');
            },
            { isOn: fit === 'width' && zoom === 1 },
          )}
          {press(
            'smaller',
            'minus',
            t('viewer.smaller'),
            () => {
              zoomTo(stepZoom(zoom, -1));
            },
            { isOff: stepZoom(zoom, -1) === zoom },
          )}
          {press(
            'larger',
            'plus',
            t('viewer.larger'),
            () => {
              zoomTo(stepZoom(zoom, 1));
            },
            { isOff: stepZoom(zoom, 1) === zoom },
          )}
        </div>
        <button
          type="button"
          class="icon-button viewer-close"
          data-viewer="close"
          aria-label={t('viewer.close')}
          title={t('viewer.close')}
          autofocus
          onClick={() => dialog.current?.close()}
        >
          <Icon name="remove" />
        </button>
      </div>
      <div
        ref={scroller}
        class="viewer-scroller"
        tabIndex={0}
        role="group"
        aria-labelledby={titleId}
      >
        {/* Places on a page are the same in every language, so this part does not mirror. */}
        <div
          ref={sheet}
          class="viewer-sheet"
          dir="ltr"
          data-drawn={isDrawn}
          data-fit={fit}
          data-turned={isTurned || undefined}
          style={{ '--zoom': zoom, '--ratio': ratio }}
        >
          {isDrawn ? (
            <div class="viewer-picture" style={{ rotate: `${String(turn)}deg` }}>
              {typeof shown.image === 'string' ? (
                <img src={shown.image} alt="" draggable={false} />
              ) : (
                <Picture of={shown.image} />
              )}
            </div>
          ) : (
            <p class="viewer-wait" dir={dir}>
              {t(isMissing ? 'size.noPicture' : 'pages.drawing')}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}

async function sizeOfPicture(url: string): Promise<{ width: number; height: number }> {
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => undefined);
  return { width: image.naturalWidth || 1, height: image.naturalHeight || 1 };
}

/** The dialog keeps the focus from the tool, and this keeps it from the page around the tool. */
export function keepInside(dialog: HTMLElement | null, event: KeyboardEvent): void {
  if (dialog === null) return;
  const all = [...dialog.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]')];
  const [first, last] = [all[0], all.at(-1)];
  const active = dialog.ownerDocument.activeElement;
  const target = event.shiftKey ? last : first;
  const isAtEnd = active === (event.shiftKey ? first : last);
  if (!isAtEnd && active !== null && dialog.contains(active)) return;
  event.preventDefault();
  target?.focus();
}
