import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Thumbnail } from './model.ts';

/** Pixels as the engine drew them. */
export function Picture({ of: { width, height, pixels } }: { of: Thumbnail }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    canvas.current?.getContext('2d')?.putImageData(new ImageData(pixels, width, height), 0, 0);
  }, [pixels, width, height]);
  return <canvas ref={canvas} width={width} height={height} />;
}
