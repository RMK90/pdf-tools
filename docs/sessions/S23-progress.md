# S23 progress

Read this first after a restart. One branch and one PR per batch. After CI is green: merge, staging, live checks, `pnpm check:zone`, production with ads off, live checks. `redact` stops at staging.

| Batch | Branch | State |
| --- | --- | --- |
| A layout | `s23a-layout` | merged (#67), public |
| B box | `s23b-box` | merged (#68), public |
| C `crop` | `s23c-crop` | merged (#70), public |
| D `crop-image` | `s23d-crop-image` | merged (#71), public |
| E `header-footer` | `s23e-header-footer` | merged (#72), public |
| F the other tools, and `compare` | `s23f-rest` | merged (#69), public |

## Notes for the report

- A: all tools with a single stage share one component, so they all got the new layout in A. F has `compare` left, and tidying.
- A: when a file is chosen, the page moves so that the tool begins at the top of the window. Without that, header and intro take 345 to 526 px, and page and button could not both be in view.
- The cause of finding 3: after the first drag, the browser starts its own dragging of the page's picture, and cancels the pointer (`dragstart`, then `pointercancel`).

## Decisions

- B: a mouse far out on a handle in `redact` means what lies there, or two lines close together could not both be covered.
- A: the frame says only that it wants to fill the window. The page around it takes the height from the window.
- C: the way to crop follows from what was used last: drawing a box, typing a margin, or the button for trimming. There is no choice to make first.
- C: `useOnAll` also takes away the boxes of single pages, since the box then counts for every page.
- D: in Arabic, the box of `crop-image` is called إطار everywhere, not only in the two places of the review, and the page for JFIF says امتداد everywhere.
- E: "Page X of Y" writes `Page {page} of {pages}`, or `صفحة {page} من {pages}` when the document runs from right to left. The direction begins with that of the page's language.
- E: the field shows the words in braces, since the owner wanted the same words written. Nobody has to type them.
- F: the owner said that a new box starts slowly. Besides finding 3, a new box waited until the pointer had gone far enough in both directions. It now comes after half the least size in either.
