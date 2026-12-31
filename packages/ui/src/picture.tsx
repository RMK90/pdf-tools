import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Thumbnail } from './model.ts';
import type { PageShape, Rotation } from './pages.ts';
import { turnShape } from './turned.ts';

/** Pixels as the engine drew them. */
export function Picture({ of: { width, height, pixels } }: { of: Thumbnail }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    canvas.current?.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);
  }, [pixels, width, height]);
  return <canvas ref={canvas} width={width} height={height} />;
}

interface TurnedProps {
  readonly of: Thumbnail;
  readonly turn: Rotation;
  /** What it fills once it is turned. Only the proportions count. */
  readonly box: PageShape;
}

/** The same on a page that was turned. The box around it has a place of its own. */
export function TurnedPicture({ of, turn, box }: TurnedProps) {
  if (turn === 0) return <Picture of={of} />;
  return (
    <div class="turned" style={turnedStyle(turn, box)}>
      <Picture of={of} />
    </div>
  );
}

/** Lies over the middle of its box, as large as the box was before it was turned. */
export function turnedStyle(turn: Rotation, box: PageShape) {
  const before = turnShape(box, turn);
  const share = (part: number, whole: number) => `${String((part / whole) * 100)}%`;
  return {
    inlineSize: share(before.width, box.width),
    blockSize: share(before.height, box.height),
    rotate: `${String(turn)}deg`,
  };
}
