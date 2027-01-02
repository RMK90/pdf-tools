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

/** From here on the browser leaves pixels out when it makes a picture smaller, and letters get jagged. */
const MOST_PIXELS = 1.5;

/**
 * The same, as large as the screen shows it. What lies on a page is drawn once, large enough for the largest zoom,
 * and is mostly seen much smaller. Its size comes from the styles and not from its pixels.
 */
export function FinePicture({ of: { width, height, pixels } }: { of: Thumbnail }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const element = canvas.current;
    if (element === null) return undefined;
    let now = 0;
    const draw = () => {
      const seen = Math.round(element.clientWidth * devicePixelRatio);
      const wide = seen === 0 || seen * MOST_PIXELS >= width ? width : seen;
      if (wide === now) return;
      now = wide;
      element.width = wide;
      element.height = Math.max(1, Math.round((height * wide) / width));
      const image = new ImageData(pixels, width, height);
      if (wide === width) element.getContext('2d')?.putImageData(image, 0, 0);
      else reduce(image, element);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [pixels, width, height]);
  const ratio = width / height;
  return <canvas ref={canvas} style={{ aspectRatio: String(ratio), '--ratio': ratio }} />;
}

/** By halves, so that each pixel counts. Browsers look at four of them at most. */
function reduce(image: ImageData, into: HTMLCanvasElement): void {
  let from = canvasOf(image.width, image.height);
  from.getContext('2d')?.putImageData(image, 0, 0);
  const draw = (to: HTMLCanvasElement) => {
    const context = to.getContext('2d');
    if (context !== null) context.imageSmoothingQuality = 'high';
    context?.drawImage(from, 0, 0, to.width, to.height);
    // Safari keeps the memory of a canvas until it is asked for it.
    from.width = 0;
  };
  while (from.width >= into.width * 2) {
    const half = canvasOf(Math.ceil(from.width / 2), Math.ceil(from.height / 2));
    draw(half);
    from = half;
  }
  draw(into);
}

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [width, height];
  return canvas;
}

interface TurnedProps {
  readonly of: Thumbnail;
  readonly turn: Rotation;
  /** What it fills once it is turned. Only the proportions count. */
  readonly box: PageShape;
  /** The picture of a page has the pixels of the screen already. */
  readonly isPage?: boolean;
}

/** The same on a page that was turned. The box around it has a place of its own. */
export function TurnedPicture({ of, turn, box, isPage = false }: TurnedProps) {
  const picture = isPage ? <Picture of={of} /> : <FinePicture of={of} />;
  if (turn === 0) return picture;
  return (
    <div class="turned" style={turnedStyle(turn, box)}>
      {picture}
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
