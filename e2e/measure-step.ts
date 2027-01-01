import type { Frame } from '@playwright/test';
import { readFileSync } from 'node:fs';

/** What one step of a tool measures, by "measure-step.js", which runs in its frame. */
export interface Measured {
  /** What is smaller than 44 pixels where it can be pressed, with its size. */
  readonly small: readonly string[];
  /** Words under 12 pixels. */
  readonly texts: readonly string[];
  /** What stands out over the side of the window, unless something cuts it off on purpose. */
  readonly beyond: readonly string[];
  /** Rows that have to be moved sideways to see the rest. */
  readonly sideways: readonly string[];
  /** By how many pixels the whole is wider than the window. */
  readonly widerBy: number;
}

export const MEASURE = readFileSync(new URL('measure-step.js', import.meta.url), 'utf8');

export const measured = (frame: Frame): Promise<Measured> => frame.evaluate<Measured>(MEASURE);
