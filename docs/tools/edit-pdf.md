# Text and page order in one tool

On staging (`stagingOnly`), step 1 of `docs/studies/editor.md`. Code: `packages/ui/src/editor/` and
`editor-mode.ts`, `apps/tool-frame/src/editor/`. Proof: `steps.test.ts` and `save.test.ts` beside the code,
`e2e/edit-pdf.spec.ts`, and the tests for every page tool in `e2e/page-tools.spec.ts`.

## What it does

- One file. Text, a tick, a cross, a dot or a date on any page, as in `add-text.md`, and pages in a new order, as
  in `reorder` (`pages.md`). Nothing else: no turning, no deleting, no signature, no fields.
- A text belongs to its page and goes with it when the page moves. "Page 2 of 8" above the page, and its two
  arrows, follow the new order. The order says "was 1", as in `reorder`.
- One undo for both, in the order in which things were done, with buttons and keys. One button saves everything.
- The main button waits until there is a text or a page has moved. A page that was moved back counts as not moved.

## What it is made of

It has no stage and no grid of its own. It puts the two that exist beside each other:

- `TextTool` gets `together`: the order of the pages, the history, and where the pages stand. Without it, it is `add-text`.
- `PageGrid` gets `strip`: a click, Enter or Space opens a page instead of choosing it. Without it, it is `reorder`.
- `steps.ts` holds no edits. It is a list of whose turn it was, "text" or "pages". Undo asks the last one to go back by one step
  in its own history. It keeps 100 steps, as they do.
- Its code is a chunk of its own, loaded for this tool alone, behind `__EDITOR__` in `vite.config.ts`.

## Where the pages stand

- From 64 rem of width in the frame (a window of 1280): a column before the page. It scrolls by itself, which
  `workspace.md` allows here alone. Undo and redo then stand above the page, since they are for both.
- Below that: folded under "Pages", at the top of the options, below the page on a phone. Undo and redo stand under it.

## Saving

`save.ts`, in two steps:

1. The texts are written into a copy, where every page still has its place.
2. If a page has moved, a new document is made of the pages of that copy, and the copy is closed.

So a file without a moved page keeps everything, as in `add-text`. With one, attachments, the title and author, and the tags for
screen readers go, as in `reorder`. The page says so under "Good to know". The password rule (D-043) follows the file that
was opened. In memory there are up to three documents for a moment.

## Not on the public site

`check-build.ts` refuses a public build with the page, the icon or a sentence of a tool that waits on staging. That goes for
every such tool.

## Speed

`pnpm bench:tools edit-pdf`, with one mark and one moved page. Work in ms, alone on the computer (S43):

| File | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| 10 MB | 75 | 72 | 147 |
| 100 MB | 567 | 494 | 714 |
| 2,000 pages | 463 | 745 | 497 |

The longest stall was 53 ms. **The engine takes 729 MB for a file of 200 MB**, since up to three documents are open at once.
