import type { ComponentChildren, RefObject } from 'preact';
import type { FirstStepProps } from './first-step.tsx';
import type { ToolModel } from './model.ts';
import type { PagesState } from './pages.ts';
import type { PlacedProps } from './placed-items.tsx';
import type { Surroundings } from './placement.ts';
import type { EditorSetup, EditorSheet, ObjectBar } from './editor/contract.ts';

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
  /** What can be chosen has been, so the options no longer need to lie over the page of a phone. */
  readonly onChosen?: () => void;
  /** What other parts have put on the open page, which something new must not lie over. */
  readonly surroundings?: () => Surroundings;
  /** Tells people who cannot see it. */
  readonly say: (text: string) => void;
  /** In the editor alone: see `EditorSetup` in "editor/contract.ts". */
  readonly tool?: EditorSetup['tool'];
  readonly onTool?: EditorSetup['onTool'];
  readonly onPlaced?: EditorSetup['onPlaced'];
  readonly isWide?: boolean;
  readonly hint?: EditorSetup['hint'];
}

/**
 * What such a part shows. A hook makes it, so that the same code is a tool of its own and a tab of the
 * editor (docs/tools/edit-pdf.md, "A new tool").
 */
export interface StageView {
  readonly options: ComponentChildren;
  /**
   * What is chosen there, in a few words. With it, the options are one line on a phone as long as nobody asks for
   * them, and work begins on the page at once.
   */
  readonly chosen?: string;
  /** What lies on the open page and can be moved there. Keys come from `newKey`. */
  readonly things?: Pick<
    PlacedProps,
    'items' | 'onChange' | 'onRemove' | 'onDuplicate' | 'onOpen' | 'onSettle' | 'hint'
  >;
  /** Lies over all things, such as the box that is typed in, or fields. */
  readonly over?: ComponentChildren;
  /**
   * What it shows on a page that is not open, by the number of that page: the same picture, without
   * handles. Places are shares of the page as it is turned now, as on the open one. It is drawn inert, so
   * nothing in it can be pressed or focused, and it must not have the names that tell the parts of the open
   * page apart, such as "data-placed" (docs/tools/edit-pdf-reader.md).
   */
  readonly still?: (page: number) => ComponentChildren;
  /** Pulling over a page does something of its own now, such as drawing, and selects no words. */
  readonly pulls?: boolean;
  /** A click on the page beside all things. */
  readonly onBlank?: PlacedProps['onBlank'];
  /** Enter on the page: puts something where there is room in view. */
  readonly onPlace?: PlacedProps['onPlace'];
  /** Buttons for the chosen thing, if it is one of these. */
  readonly tools?: ComponentChildren;
  /** These four are described at `EditorStageView` in "editor/contract.ts". */
  readonly settings?: ComponentChildren;
  readonly bar?: ObjectBar | undefined;
  readonly sheet?: EditorSheet | undefined;
  readonly hint?: string;
  readonly problem?: string | undefined;
  readonly first?: FirstStepProps;
  readonly help?: string;
}
