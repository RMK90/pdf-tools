import { useEffect, useRef, useState } from 'preact/hooks';

interface Drag {
  readonly pointer: number;
  readonly from: number;
  readonly startY: number;
  readonly offset: number;
  readonly to: number;
}

/**
 * Lets people drag the rows of a list with a mouse, pen or finger. Nothing moves until they let
 * go: a line shows where the row will land. Keyboards have buttons instead.
 */
export function useReorder(onMove: (from: number, to: number) => void) {
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag>();

  const isDragging = drag !== undefined;
  useEffect(() => {
    if (!isDragging) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrag(undefined);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isDragging]);

  /** The place of the row is the number of other rows whose middle is above the pointer. */
  const placeAt = (y: number, from: number) =>
    [...(list.current?.children ?? [])].filter((row, index) => {
      const { top, height } = row.getBoundingClientRect();
      return index !== from && top + height / 2 < y;
    }).length;

  const dropAt = (index: number) => {
    if (drag === undefined || drag.to !== index || drag.to === drag.from) return undefined;
    return drag.to > drag.from ? 'after' : 'before';
  };

  const rowProps = (index: number) => ({
    'data-dragged': drag?.from === index,
    'data-drop': dropAt(index),
    style: drag?.from === index ? { transform: `translateY(${String(drag.offset)}px)` } : {},
    onPointerDown: (event: PointerEvent & { readonly currentTarget: HTMLElement }) => {
      const target = event.target as Element;
      const isHandle = target.closest('[data-handle]') !== null;
      // A finger on the rest of the row scrolls the page.
      const canDrag =
        isHandle || (event.pointerType === 'mouse' && target.closest('button, input') === null);
      if (!canDrag || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const { pointerId: pointer, clientY: startY } = event;
      setDrag({ pointer, from: index, startY, offset: 0, to: index });
    },
    onPointerMove: ({ pointerId, clientY }: PointerEvent) => {
      if (drag?.pointer !== pointerId) return;
      setDrag({ ...drag, offset: clientY - drag.startY, to: placeAt(clientY, drag.from) });
    },
    onPointerUp: ({ pointerId }: PointerEvent) => {
      if (drag?.pointer !== pointerId) return;
      setDrag(undefined);
      if (drag.to !== drag.from) onMove(drag.from, drag.to);
    },
    onPointerCancel: () => {
      setDrag(undefined);
    },
  });

  return { list, rowProps };
}
