# Text, a signature and pages in one tool

On staging (`stagingOnly`), steps 1 and 2 of `docs/studies/editor.md`. Code: `packages/ui/src/editor/` and
`editor-mode.ts`, `apps/tool-frame/src/editor/`. Proof: `steps.test.ts`, `sign-part.test.ts`, `save.test.ts`
and `turned-pages.test.ts` beside the code, `e2e/edit-pdf.spec.ts`, `e2e/edit-pdf-sign-pages.spec.ts`,
and the tests for every page tool in `e2e/page-tools.spec.ts`.

## What it does

- One file. Text, a tick, a cross, a dot or a date on any page, as in `add-text.md`. A signature that is drawn, typed or an
  image, as in `sign` (`signing.md`). Pages moved, turned and deleted (`pages.md`). No fields.
- The signature lives in the state of the open tool alone, as in `sign`. It is gone with the file.
- A text belongs to its page and goes with it when the page moves. "Page 2 of 8" above the page, and its two
  arrows, follow the new order. The order says "was 1", as in `reorder`.
- A deleted page leaves the small pages, unlike in `reorder`, where it stays with a mark until the save. What lies on it goes with it, and
  undo brings both back. The next page is open then. One page always stays, and the tab says so.
- One undo for all, in the order in which things were done, with buttons and keys. One button saves everything.
- The main button waits until something would change. A page that was moved back, or turned all the way round, counts as unchanged.

## What it is made of

A frame of its own (`packages/ui/src/editor/`), and in it what the single tools have:

- `index.tsx` holds the page, the bar, the strip and the small pages. `bar.tsx` is the bar with one tab open at a time.
- A tab is a hook that gives back a `StageView` (`stage-view.ts`). `useTexts` is the same code in `add-text` and here,
  and `useSigning` in `sign` and here.
- `parts.ts` lists the parts that have a state, and `steps.ts` whose turn it was, such as "text" or "pages". Undo asks the last
  one to go back by one step in its own history. The list keeps 100 steps, and every part at least as many.
- `PageGrid` gets `strip`: a click, Enter or Space opens a page instead of choosing it. Without it, it is `reorder`.
- Its code and its styles are a chunk of their own, loaded for this tool alone, behind `__EDITOR__` in `vite.config.ts`.

## Turned pages

`packages/ui/src/turned.ts`. A thing keeps its place in the page **as the page was turned when it was put there** (`on`). So the rest of the
code of texts and signatures knows nothing of turns:

- **Shown:** `seenBox` gives its box on the page as it is turned now, and by how much its picture is turned (`TurnedPicture`).
- **Changed:** what the mouse or a key does to the seen box goes back through `ownBox`. The box to type in is turned with its text.
- **Saved:** `placeInFile` gives the place in the file as it was opened, with the turn that makes it upright where it was upright.

What was there before a turn goes round with the page. What is put there afterwards stands upright, and is saved so.
`turned-pages.test.ts` draws the saved page and holds it against what the screen showed: every turn before and after, on
pages that are turned in the file, are cropped, or do not begin at 0,0.

## A new tab

What it adds, in this order. The types ask for most of it.

1. **Its state:** a record in `PartStates` and in `editorParts` (`parts.ts`), with `page`, `past`, `future` and `group`. Changes
   with the same `group` are one step, such as a drag. `undo` also goes to the page where something changes.
2. **What it shows:** a hook that takes `StageSetup` and returns a `StageView`. `things` are what can be moved on the page, with keys from
   `newKey()`, since all parts share one layer and one choice. `over` lies above them: a box that is typed in, or fields. `onBlank` is a
   click beside all things, and only the open tab gets it. `tools` are the buttons for the chosen thing.
3. **Its place in the bar:** its name in `TABS` and `LABELS`, its view in `views` (`index.tsx`), its words in `says`.
4. **Its part of the save:** `input` gives `stamps` or `formValues`. The order is in `apps/tool-frame/src/editor/save.ts`.

Things of every tab are always on the page. Choosing one opens its tab.

## Where everything stands

- The options lie in a strip under the bar, in two lines at 1280 px, so that the page has the width: 832 px there, 415 before
  S44. It begins as wide as its room, up to 52 rem, and scrolls. Minus shows all of it.
- From 48 rem in the frame the small pages stand in a column before the page, which scrolls by itself. The main button is in the line of the file
  from 64 rem, and below the page under that.
- The pad for a signature stands in the strip, with its buttons beside it. On a phone it has the whole width of the options.
- On a phone the bar and the main button stay in view. A tab opens its options from below, over the page and above
  the main button. They go when something on the page gets the focus, with the button to close them, and with Escape.
- Under a small page stands its present number. A page that somebody moved has a dot. Where it stood is in its name for screen
  readers, and under the mouse.

## Saving

`save.ts`, one copy after the other, each only if it is needed:

1. The answers in fields.
2. What lies on the pages. Every page still has its place.
3. If pages were turned and none has moved or gone, `turn` of the engine sets that in the copy itself, or in a copy of the file.
4. If a page has moved or was deleted, a new document is made of the pages of that copy, turned as they are.

A copy is closed as soon as the next one is made. A turn makes no further copy, so no more documents are open than before.
What lies on a deleted page is not written into any copy, and a test looks for it, and for the page, in the saved bytes.

So a file whose pages were only written on, signed or turned keeps everything. With a page that moved or went, attachments,
the title and author, and the tags for screen readers go, as in `reorder`. The page says so under "Good to know". The password
rule (D-043) follows the file that was opened. In memory there are up to three documents for a moment.

## Not on the public site

`check-build.ts` refuses a public build with the page, the icon or a sentence of a tool that waits on staging. That goes for
every such tool.

## Speed

`pnpm bench:tools edit-pdf-signed` measures a signature and a turned page. It has not been run yet (S44).

`pnpm bench:tools edit-pdf`, with one mark and one moved page. Work in ms, alone on the computer (S43):

| File | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| 10 MB | 75 | 72 | 147 |
| 100 MB | 567 | 494 | 714 |
| 2,000 pages | 463 | 745 | 497 |

The longest stall was 53 ms. **The engine takes 729 MB for a file of 200 MB**, since up to three documents are open at once.
