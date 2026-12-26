/** How the closer look is made larger and smaller. Apart from it, so that it can be tested. */

export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Times the size at which the page fits. */
const STEPS = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6] as const;
const LEAST = STEPS[0];
const MOST = 6;

export const clampZoom = (zoom: number): number =>
  Number.isFinite(zoom) ? Math.min(Math.max(zoom, LEAST), MOST) : 1;

/** The next step up or down, also from a size in between, where two fingers have left it. */
export function stepZoom(zoom: number, by: 1 | -1): number {
  const found =
    by > 0
      ? STEPS.find((step) => step > zoom * 1.01)
      : [...STEPS].reverse().find((step) => step < zoom * 0.99);
  return found ?? zoom;
}

/** How far to scroll so that a part of the page, as shares of it, is at a place on the screen. */
export const scrollFor = (
  box: Spot & { readonly width: number; readonly height: number },
  share: Spot,
  place: Spot,
): Spot => ({
  x: box.x + share.x * box.width - place.x,
  y: box.y + share.y * box.height - place.y,
});
