/** Left, top, right and bottom, in points from the top left corner of the page as it shows. */
export type Box = readonly [left: number, top: number, right: number, bottom: number];

/**
 * A letter as it stands on the page, in the order in which the file gives it. Places are measured on
 * the page turned back by "turn", so that every letter stands upright.
 */
export interface Letter {
  /** Usually one letter. Some fonts have one shape for several. */
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  /** Where the line it stands on is. */
  readonly baseline: number;
  readonly size: number;
  /** Clockwise, in degrees. 0 for nearly all text. */
  readonly turn: number;
  /** The first of a run of letters, so it has nothing to do with the one before. */
  readonly isFirst: boolean;
}
