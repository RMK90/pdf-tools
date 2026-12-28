import { EngineError } from '@pdf-tools/pdf-core';
import type { Rows } from './jpeg/write.ts';

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** The colours that a canvas has. Nothing in a browser without a choice, and types leave it out in workers. */
export const colourSpaceOf = (context: Context): PredefinedColorSpace | undefined =>
  (
    context as { getContextAttributes?: () => { colorSpace?: PredefinedColorSpace } }
  ).getContextAttributes?.().colorSpace;

/** The rows of a canvas for the encoder, in the colours of the canvas, so that none is converted. */
export function rowsOf(context: Context): Rows {
  const colorSpace = colourSpaceOf(context);
  const settings = colorSpace === undefined ? undefined : { colorSpace };
  return (from, count) => {
    try {
      return context.getImageData(0, from, context.canvas.width, count, settings).data;
    } catch {
      throw new EngineError('too-large');
    }
  };
}
