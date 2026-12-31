import type { ComponentChildren, RefObject } from 'preact';
import type { FirstStepProps } from './first-step.tsx';
import type { ToolModel } from './model.ts';
import type { PagesState } from './pages.ts';
import type { PlacedProps } from './placed-items.tsx';

/** What a part of a tool needs to work on the page that is open, in its own tool or in the editor. */
export interface StageSetup {
  readonly model: ToolModel;
  readonly pages: PagesState;
  /** Holds the stage and the options. */
  readonly root: RefObject<HTMLDivElement | null>;
  /** Whether its tab is open. A tool of its own always is. */
  readonly isOpen?: boolean;
  /** The key of the chosen thing. One at a time, whichever part it belongs to. */
  readonly selected: number | undefined;
  readonly onSelect: (key: number | undefined) => void;
  /** Where a page stands now, from 0. */
  readonly positionOf: (page: number) => number;
  /** Tells people who cannot see it. */
  readonly say: (text: string) => void;
}

/**
 * What such a part shows. A hook makes it, so that the same code is a tool of its own and a tab of the
 * editor (docs/tools/edit-pdf.md, "A new tab").
 */
export interface StageView {
  readonly options: ComponentChildren;
  /** What lies on the open page and can be moved there. Keys come from `newKey`. */
  readonly things?: Pick<
    PlacedProps,
    'items' | 'onChange' | 'onRemove' | 'onOpen' | 'onSettle' | 'hint'
  >;
  /** Lies over all things, such as the box that is typed in, or fields. */
  readonly over?: ComponentChildren;
  /**
   * What it shows on a page that is not open: a picture without handles, which takes no focus and no press, in
   * shares of the width and height of the page, and turned with it.
   */
  readonly still?: (page: number) => ComponentChildren;
  /** A click on the page beside all things. */
  readonly onBlank?: PlacedProps['onBlank'];
  /** Buttons for the chosen thing, if it is one of these. */
  readonly tools?: ComponentChildren;
  readonly problem?: string | undefined;
  readonly first?: FirstStepProps;
  readonly help?: string;
}
