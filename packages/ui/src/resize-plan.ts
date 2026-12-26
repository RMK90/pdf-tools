/** Defined here, so that this file needs nothing of the interface and runs anywhere. */
interface PixelSize {
  readonly width: number;
  readonly height: number;
}

export type Resize =
  | { readonly type: 'keep' }
  /** The whole picture in exactly this size, with room around it where the shapes differ. */
  | ({ readonly type: 'fit' } & PixelSize)
  /** Exactly this size, filled. What is too much is cut off, on both sides alike. */
  | ({ readonly type: 'crop' } & PixelSize);

type Box = readonly [x: number, y: number, width: number, height: number];

export interface ResizePlan {
  readonly canvas: PixelSize;
  /** The part of the picture that is used, and where it goes. */
  readonly from: Box;
  readonly to: Box;
}

export function resizePlan({ width, height }: PixelSize, resize: Resize): ResizePlan {
  const all: Box = [0, 0, width, height];
  if (resize.type === 'keep') return { canvas: { width, height }, from: all, to: all };
  const canvas = { width: resize.width, height: resize.height };
  if (resize.type === 'fit') {
    const scale = Math.min(canvas.width / width, canvas.height / height);
    const [w, h] = [width * scale, height * scale];
    return { canvas, from: all, to: [(canvas.width - w) / 2, (canvas.height - h) / 2, w, h] };
  }
  const scale = Math.max(canvas.width / width, canvas.height / height);
  const [w, h] = [canvas.width / scale, canvas.height / scale];
  return {
    canvas,
    from: [(width - w) / 2, (height - h) / 2, w, h],
    to: [0, 0, canvas.width, canvas.height],
  };
}
