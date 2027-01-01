import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { useMedia } from '../media.ts';
import { IconButton } from './button.tsx';
import type { Children, Place } from './common.ts';
import { windowRoom } from './menu.tsx';
import { placeBeside } from './place.ts';
import { Sheet } from './sheet.tsx';
import { focusablesIn, isRtl, useSurface, useTopLayer } from './surface.ts';

export interface DropProps {
  readonly title: string;
  /** The title is for screen readers alone. */
  readonly isTitleHidden?: boolean | undefined;
  /** The button it belongs to. */
  readonly by: Place;
  readonly align?: 'start' | 'end' | undefined;
  readonly closeLabel: string;
  readonly onClose: () => void;
  /** Stays below the rest while that scrolls: the main button. */
  readonly foot?: Children;
  readonly children: Children;
}

/**
 * A small panel at a button, on a wide window: the choices of "Save", a signature to draw. The page beside it stays
 * in reach; a press there closes it.
 */
export function Drop({
  title,
  isTitleHidden = false,
  by,
  align = 'start',
  closeLabel,
  onClose,
  foot,
  children,
}: DropProps) {
  const id = useId();
  const own = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useTopLayer(own);
  useLayoutEffect(() => {
    const [element, button] = [own.current, by.current];
    if (element === null || button === null) return undefined;
    const put = () => {
      const { left, top } = placeBeside(
        button.getBoundingClientRect(),
        { width: element.offsetWidth, height: element.offsetHeight },
        windowRoom(),
        { gap: 6, edge: 8, side: 'below', align, isRtl: isRtl(element) },
      );
      element.style.translate = `${String(Math.round(left))}px ${String(Math.round(top))}px`;
    };
    put();
    // What is in it can grow, as with a field for a password.
    const observer = new ResizeObserver(put);
    observer.observe(element);
    window.addEventListener('resize', put);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', put);
    };
  }, []);
  useSurface({
    surface: own,
    by,
    onClose,
    keepsFocus: true,
    first: () => (body.current === null ? undefined : focusablesIn(body.current)[0]),
  });
  return (
    <div
      ref={own}
      class="part-drop"
      role="dialog"
      aria-labelledby={id}
      tabIndex={-1}
      data-ground="light"
    >
      <div class="part-head" data-hidden={isTitleHidden || undefined}>
        <h2 id={id}>{title}</h2>
        <IconButton icon="close" label={closeLabel} data-close="" onPress={onClose} />
      </div>
      <div ref={body} class="part-body">
        {children}
      </div>
      {foot !== undefined && <div class="part-foot">{foot}</div>}
    </div>
  );
}

/** Whether the window is that of a phone: less than 768 px wide. */
export const useIsPhone = (): boolean => useMedia('(width < 48rem)');

/** The same content as a sheet on a phone and as a small panel at its button elsewhere. */
export function DropOrSheet(props: DropProps) {
  const { title, closeLabel, onClose, foot, children } = props;
  return useIsPhone() ? (
    <Sheet title={title} closeLabel={closeLabel} onClose={onClose} foot={foot}>
      {children}
    </Sheet>
  ) : (
    <Drop {...props} />
  );
}
