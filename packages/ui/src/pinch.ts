import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Spot } from './viewer-zoom.ts';

/** Two fingers change the size, or a wheel with Ctrl, which is also how a touchpad reports a pinch. */
export function usePinch(
  scroller: RefObject<HTMLElement | null>,
  size: { readonly zoom: number; readonly zoomTo: (zoom: number, place: Spot) => void },
): void {
  const latest = useRef(size);
  latest.current = size;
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
}
