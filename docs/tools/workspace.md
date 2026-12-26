# The workspace: one layout for every tool that shows a page

Code: `packages/ui/src/workspace.tsx`, `workspace.css` and `page-stage.tsx`; `apps/web/src/scripts/tool-frame.ts`
for the page around the tool. Proof: `e2e/workspace.spec.ts`, for every such tool, in both languages and at
1280x900 and 390x844.

## What it does

- Before a file is chosen, the tool looks like any other.
- Once a file is chosen, the tool fills the window, and the page moves so that the tool begins at its top. The
  drop zone becomes one line with the name of the file and "Change file".
- From 48 rem of width, the page to work on stands on one side and the options beside it. The options scroll, the
  page and the main button stay.
- On narrower screens the page comes first, then the options. The main button stays at the bottom of the window.
- The whole page fits at first. Minus and plus go from half to four times that size.
- How the keys work is behind the "?" button. The keys work whether it is open or not.
- The grid of pages is folded under "Pages: all", and says how many are chosen. Options named in `moreOptions` of
  the registry are folded under "More options". What is folded is made when it is opened the first time.

## Rules

- Whether the tool fills the window depends on the kind of tool and on a file being there, never on what is in the
  file. The frame sends `fill`, without a value; the page around it takes the height from the window.
- Every part of a tool stands in `Workspace`, as `stage` or as `side`. Both share one root, so that a tool finds
  its parts in either.
- Messages of the tool and problems stand in one place (`.says`), which does not move the page.
- A tool for several files (`bates`) shows their list beside the page.
- `compare` takes the same layout once it has an answer: the pages on one side, the differences beside them. It does
  so for files that are the same, too, so the page around the tool learns nothing.

## Boxes

Code: `box-drag.ts` (where a box goes when it is pulled) and `box-frame.tsx` (the pointer, the parts to pull, the
keys). Used by `crop`, `crop-image` and `redact`. Proof: `box-drag.test.ts` and `e2e/box.spec.ts`: every corner and
edge, and a move, three times in a row, each within 2 pixels of the pointer, by mouse in three engines and by
finger in Chromium, the only one that Playwright can tell to drag with a finger.

- The layer over the page holds the pointer from the press to the release. It is never replaced meanwhile, and what
  a drag needs is kept outside the state. The browser's own dragging of pictures and choosing of text is off there:
  it took the pointer away, so that only the first movements of a later drag counted.
- A drag on a corner or an edge moves that part, inside the box moves it, and outside draws a new one. A box over
  everything cannot move, so a drag in it draws.
- The parts to pull are 44 pixels to hit, and stand out over the edge of the page. Into a small box they reach by a
  quarter, so that it can still be moved.
- When a page is enlarged, one finger outside the box moves the page. `redact` has a button for that instead.
- In `redact`, the parts to pull of the chosen box lie over the lines next to it. A mouse more than 8 pixels away
  from the box means what lies there: another box, or a new one. A finger gets all 44 pixels.
