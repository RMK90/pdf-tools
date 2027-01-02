/** What the editor needs of the page around the frame. That one learns nothing but these questions. */
export interface Outside {
  /** Leads to the home page of the site. */
  readonly goHome: () => void;
  /** The Back button of the browser was pressed. Returns a function that stops it. */
  readonly onBack: (listener: () => void) => () => void;
  /** The page was loaded again while a file was open, which is gone with it. */
  readonly isLost: boolean;
}
