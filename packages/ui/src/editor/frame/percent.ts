import { clampZoom } from '../../viewer-zoom.ts';

/** Pixels for each point where a page has the size of its paper, as browsers count it. */
const FULL = 96 / 72;

/** How large a page is seen, in percent of its paper. "scale" is pixels for each point. */
export const percentOf = (scale: number): number => Math.round((scale / FULL) * 100);

/** The zoom at which a page has this size. "scale" is that of now, with "zoom". */
export const zoomFor = (percent: number, scale: number, zoom: number): number =>
  scale > 0 ? clampZoom((zoom * percent * FULL) / (scale * 100)) : zoom;

export const PERCENTS = [50, 75, 100, 150, 200, 400] as const;
