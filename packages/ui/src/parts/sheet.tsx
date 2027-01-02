import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { IconButton } from './button.tsx';
import type { Children, Place } from './common.ts';
import { keyboardHeight } from './place.ts';
import { focusablesIn, useSurface } from './surface.ts';

interface Props {
  readonly title: string;
  /** The button that opens it. Safari gives a button no focus when it is pressed, so nobody else knows where it goes back to. */
  readonly by?: Place | undefined;
  readonly closeLabel: string;
  readonly onClose: () => void;
  /** Stays at its lower edge while the rest scrolls: the one main button. */
  readonly foot?: Children;
  readonly children: Children;
}

/** Of its own height: pulled down further than this, it closes. */
const FAR = 0.25;
/** In pixels per ms: thrown down faster than this, it closes as well. */
const FAST = 0.5;

/**
 * From the lower edge, to make something on a phone. Never for what has to be placed on the page, which it covers.
 * It closes by pulling its head down, by a press beside it, by its button and by Escape. It is never higher than
 * 70% of the window. Where the keyboard of a phone comes up, it stands on that.
 *
 * `--sheet-floor` on an element around it is the height of a bar that stays in view below it. The page around the
 * tool can say how high the keyboard is with `--keyboard`, as a frame does not learn it from every browser.
 */
export function Sheet({ title, by: opener, closeLabel, onClose, foot, children }: Props) {
  const id = useId();
  const room = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pull = useRef<{ pointer: number; from: number; last: number; when: number; speed: number }>(
    undefined,
  );
  useSurface({
    surface: sheet,
    by: opener,
    onClose,
    keepsFocus: true,
    // A field would bring up the keyboard, over what one has come to see.
    first: () => {
      const all = body.current === null ? [] : focusablesIn(body.current);
      return all.find((one) => !one.matches('input:not([type=radio], [type=checkbox]), textarea'));
    },
  });
  useLayoutEffect(() => {
    const seen = window.visualViewport;
    const put = () => {
      const height = keyboardHeight(window.innerHeight, seen ?? undefined);
      room.current?.style.setProperty('--keyboard-here', `${String(height)}px`);
    };
    const show = () => {
      put();
      const { activeElement: now } = document;
      if (now !== null && body.current?.contains(now) === true)
        now.scrollIntoView({ block: 'nearest' });
    };
    put();
    seen?.addEventListener('resize', show);
    seen?.addEventListener('scroll', put);
    window.addEventListener('resize', show);
    return () => {
      seen?.removeEventListener('resize', show);
      seen?.removeEventListener('scroll', put);
      window.removeEventListener('resize', show);
    };
  }, []);
  const moveTo = (by: number | undefined) => {
    const own = sheet.current;
    if (own === null) return;
    own.toggleAttribute('data-pulled', by !== undefined);
    own.style.translate = by === undefined ? '' : `0 ${String(Math.max(0, by))}px`;
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || pull.current !== undefined) return;
    if (event.target instanceof Element && event.target.closest('button') !== null) return;
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    pull.current = {
      pointer: event.pointerId,
      from: event.clientY,
      last: event.clientY,
      when: event.timeStamp,
      speed: 0,
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    const now = pull.current;
    if (now?.pointer !== event.pointerId) return;
    const time = event.timeStamp - now.when;
    if (time > 0) now.speed = (event.clientY - now.last) / time;
    now.last = event.clientY;
    now.when = event.timeStamp;
    moveTo(event.clientY - now.from);
  };
  const onEnd = (event: PointerEvent) => {
    const now = pull.current;
    if (now?.pointer !== event.pointerId) return;
    pull.current = undefined;
    const by = now.last - now.from;
    const isAway =
      event.type === 'pointerup' &&
      (by > (sheet.current?.offsetHeight ?? 0) * FAR || (by > 24 && now.speed > FAST));
    if (isAway) onClose();
    else moveTo(undefined);
  };
  return (
    <div ref={room} class="part-sheet-room">
      <div class="part-backdrop" />
      <div
        ref={sheet}
        class="part-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        data-ground="light"
      >
        <div
          class="part-sheet-head"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onEnd}
          onPointerCancel={onEnd}
        >
          <span class="part-grip" aria-hidden="true" />
          <div class="part-head">
            <h2 id={id}>{title}</h2>
            <IconButton icon="close" label={closeLabel} data-close="" onPress={onClose} />
          </div>
        </div>
        <div ref={body} class="part-body">
          {children}
        </div>
        {foot !== undefined && <div class="part-foot">{foot}</div>}
      </div>
    </div>
  );
}
