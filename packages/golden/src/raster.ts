import { bytesSource, createMupdfEngine } from '@pdf-tools/pdf-core/node';
import pixelmatch from 'pixelmatch';

/** A picture in RGBA. */
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array | Uint8ClampedArray;
}

export interface RenderOptions {
  /** Counted from 0. */
  readonly page: number;
  readonly dpi: number;
  readonly password?: string | undefined;
}

/** Uses the engine's own rendering, so pictures from Node and from a browser can be compared. */
export function renderPdf(
  bytes: Uint8Array<ArrayBuffer>,
  { page, dpi, password }: RenderOptions,
): Raster {
  const engine = createMupdfEngine();
  try {
    return engine.renderPage(engine.open(bytesSource(bytes), password), page, dpi / 72);
  } finally {
    engine.closeAll();
  }
}

/**
 * Share of pixels that a person would see as different, from 0 to 1. Slight differences in shade
 * and in the smoothing of edges do not count.
 */
export function differingShare(a: Raster, b: Raster): number {
  if (a.width !== b.width || a.height !== b.height) return 1;
  const count = pixelmatch(a.pixels, b.pixels, null, a.width, a.height, { threshold: 0.1 });
  return count / (a.width * a.height);
}
