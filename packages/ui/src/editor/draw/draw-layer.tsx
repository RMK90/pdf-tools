import type { Fill } from '@pdf-tools/pdf-core';
import { useRef, useState } from 'preact/hooks';
import type { PageShape } from '../../pages.ts';
import { shapeAt, shapeBetween, smoothWay, type LineStyle, type NewDrawing } from './drawn.ts';
import { Lines } from './lines.tsx';

type Spot = readonly [x: number, y: number];
export type Drawable = 'pen' | 'line' | 'arrow' | 'box' | 'oval' | 'note';

interface Props {
  readonly tool: Drawable;
  readonly style: LineStyle & { readonly fill?: Fill | undefined };
  readonly page: PageShape;
  /** Something is about to be drawn, so nothing is chosen any more. */
  readonly onBegin: () => void;
  /** With how many points of the page a pixel of the screen shows. */
  readonly onStroke: (points: readonly Spot[], pixel: number) => void;
  readonly onShape: (shape: NewDrawing) => void;
}

/** Lies over the page while something can be drawn, and shows it until the pointer is lifted. */
export function DrawLayer({ tool, style, page, onBegin, onStroke, onShape }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ readonly id: number; readonly type: string }>(undefined);
  /** Not in the state, which can be a movement behind when the pointer is lifted. */
  const points = useRef<Spot[]>([]);
  const [, setCount] = useState(0);
  const redraw = () => {
    setCount((count) => count + 1);
  };

  const spotsOf = (event: PointerEvent): Spot[] => {
    const box = layer.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return [];
    // The browser joins several movements into one event. All of them make a smoother line.
    const joined = event.getCoalescedEvents();
    const at = (from: number, start: number, length: number, whole: number) =>
      Math.max(0, Math.min(((from - start) / length) * whole, whole));
    return (joined.length > 0 ? joined : [event]).map(({ clientX, clientY }) => [
      at(clientX, box.left, box.width, page.width),
      at(clientY, box.top, box.height, page.height),
    ]);
  };
  const shapeNow = (): NewDrawing | undefined => {
    const [from, to] = [points.current[0], points.current.at(-1)];
    if (from === undefined || to === undefined) return undefined;
    if (tool === 'note') return shapeAt(tool, to, page, style);
    return tool === 'pen' ? undefined : shapeBetween(tool, from, to, page, style);
  };
  const stop = () => {
    pointer.current = undefined;
    points.current = [];
    redraw();
    // The page can be moved with keys again, and is no longer the thing that is worked on.
    layer.current?.closest<HTMLElement>('.stage-scroller')?.focus({ preventScroll: true });
  };
  const finish = () => {
    const [drawn, shape] = [points.current, shapeNow()];
    stop();
    if (tool === 'pen') {
      const width = layer.current?.getBoundingClientRect().width ?? 0;
      if (drawn.length > 0) onStroke(drawn, width === 0 ? 1 : page.width / width);
    } else if (shape !== undefined) onShape(shape);
  };

  const shape = shapeNow();
  const view = { x: 0, y: 0, ...page };
  const { colour, line } = style;
  return (
    <div
      ref={layer}
      class="draw-layer"
      data-tool={tool}
      tabIndex={-1}
      // Or Safari selects the drawing, drags it like a picture at the next stroke, and that stroke ends.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      // Or the browser adds the press of a mouse to a tap, at the same place, but after the buttons for a new note
      // have come up below the page. The press then meets what has moved there, and the note loses the keyboard.
      onTouchEnd={(event) => {
        if (event.cancelable) event.preventDefault();
      }}
      onPointerDown={(event) => {
        // A second finger makes the pages larger. The first was no stroke then, and neither is this one.
        if (event.pointerType === 'touch' && !event.isPrimary) {
          if (pointer.current?.type === 'touch') stop();
          return;
        }
        if (event.button !== 0) return;
        // The hand that holds a pen comes down first. What it has begun by then is no stroke.
        if (event.pointerType === 'pen' && pointer.current?.type === 'touch') stop();
        if (pointer.current !== undefined) return;
        pointer.current = { id: event.pointerId, type: event.pointerType };
        // Words that were selected before are no longer what somebody works on.
        getSelection()?.removeAllRanges();
        event.currentTarget.setPointerCapture(event.pointerId);
        // What was typed in is finished, and a phone puts the options away.
        event.currentTarget.focus({ preventScroll: true });
        onBegin();
        points.current = spotsOf(event).slice(-1);
        redraw();
      }}
      onPointerMove={(event) => {
        if (pointer.current?.id !== event.pointerId) return;
        points.current.push(...spotsOf(event));
        redraw();
      }}
      onPointerUp={(event) => {
        if (pointer.current?.id === event.pointerId) finish();
      }}
      onPointerCancel={(event) => {
        if (pointer.current?.id !== event.pointerId) return;
        // The device took the finger for something of its own. That was no stroke.
        if (event.pointerType === 'touch') stop();
        else finish();
      }}
    >
      {tool === 'pen' && points.current.length > 0 && (
        <Lines
          view={view}
          item={{
            ...{ kind: 'pen', colour, line },
            // Points of the page itself, so the box is one point wide.
            strokes: [smoothWay(points.current)],
            box: { x: 0, y: 0, width: 1, height: 1 },
          }}
        />
      )}
      {shape !== undefined && shape.kind !== 'note' && <Lines view={view} item={shape} />}
    </div>
  );
}
