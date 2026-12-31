# Text and page order in one tool

On staging (`stagingOnly`), step 1 of `docs/studies/editor.md`. Code: `packages/ui/src/editor/` and
`editor-mode.ts`, `apps/tool-frame/src/editor/`. Proof: `steps.test.ts` and `save.test.ts` beside the code,
`e2e/edit-pdf.spec.ts`, `e2e/edit-pdf-form.spec.ts`, and the tests for every page tool in `e2e/page-tools.spec.ts`.

## What it does

- One file. Text, a tick, a cross, a dot or a date on any page, as in `add-text.md`, and pages in a new order, as
  in `reorder` (`pages.md`). Fields of a form, as in `fill-form` (`signing.md`). Nothing else: no turning, no deleting,
  no signature.
- A text belongs to its page and goes with it when the page moves. "Page 2 of 8" above the page, and its two
  arrows, follow the new order. The order says "was 1", as in `reorder`.
- One undo for all of it, in the order in which things were done, with buttons and keys. One button saves everything.
- The main button waits until there is a text, an answer that differs from the file, or a moved page. A page that was moved back
  counts as not moved, and an answer typed as it was counts as no answer.

## What it is made of

A frame of its own (`packages/ui/src/editor/`), and in it what the single tools have:

- `index.tsx` holds the page, the bar, the strip and the small pages. `bar.tsx` is the bar with one tab open at a time.
- A tab is a hook that gives back a `StageView` (`stage-view.ts`). `useTexts` is the same code in `add-text` and here.
- `useFormFields` in `form-fill.tsx` is the fields, for `fill-form` and here. `form-tab.tsx` adds what is said, and `form-state.ts`
  the steps. Typing in one field is one step.
- `parts.ts` lists the parts that have a state, and `steps.ts` whose turn it was, such as "text" or "pages". Undo asks the last
  one to go back by one step in its own history. The list keeps 100 steps, and every part at least as many.
- `PageGrid` gets `strip`: a click, Enter or Space opens a page instead of choosing it. Without it, it is `reorder`.
- Its code and its styles are a chunk of their own, loaded for this tool alone, behind `__EDITOR__` in `vite.config.ts`.

## A new tab

What it adds, in this order. The types ask for most of it.

1. **Its state:** a record in `PartStates` and in `editorParts` (`parts.ts`), with `page`, `past`, `future` and `group`. Changes
   with the same `group` are one step, such as a drag. `undo` also goes to the page where something changes.
2. **What it shows:** a hook that takes `StageSetup` and returns a `StageView`. `things` are what can be moved on the page, with keys from
   `newKey()`, since all parts share one layer and one choice. `over` lies above them: a box that is typed in, or fields. `onBlank` is a
   click beside all things, and only the open tab gets it. `tools` are the buttons for the chosen thing.
3. **Its place in the bar:** its name in `TABS` and `LABELS`, its view in `views` (`index.tsx`), its words in `says`.
4. **Its part of the save:** `input` gives `stamps`, or `formValues` and `flattens`. The order is in `apps/tool-frame/src/editor/save.ts`.

Things of every tab are always on the page. Choosing one opens its tab.

## Fields and text on one page

- The fields can be filled in whatever tab is open. A click on one, or the Tab key, opens "Form".
- **A click beside all fields begins a text, also with "Form" open,** and opens "Text". It is always a text there, never the tick that was
  added last, since the options that say so are not in view. An empty box is gone with the next click, so a click that only missed
  a field costs nothing. With "Pages" open such a click does nothing, as before.
- When a click on the page opens a tab, the strip above stays at least as high as it was. So the page does not move under the pointer.
- The Tab key goes from field to field, then to the next page with fields in the present order, and Shift with Tab back. After the last field of
  the file it goes on out of the form. The button "More fields on page 4" does the same and puts the focus into the first field there.
- All fields of a page lie in one layer (`.form-layer`) with the size of the page, which also measures their letters. What turns
  that layer turns all of them. A page with a position below 0 has been taken out, and its fields are left out of the way.
- A thing that was dragged over a field lies above it here. In the saved file a field that is still one lies above the page, so it
  can cover that thing.
- The page says in one line when a file has no fields, or only those of an XFA form. The tab is always there.


## Where everything stands

- The options lie in a strip under the bar, in two lines at 1280 px, so that the page has the width: 832 px there, 415 before
  S44. It begins as wide as its room, up to 52 rem, and scrolls. Minus shows all of it.
- From 48 rem in the frame the small pages stand in a column before the page, which scrolls by itself. The main button is in the line of the file
  from 64 rem, and below the page under that.
- On a phone the bar and the main button stay in view. A tab opens its options from below, over the page and above
  the main button. They go when something on the page gets the focus, with the button to close them, and with Escape.
- Under a small page stands its present number. A page that somebody moved has a dot. Where it stood is in its name for screen
  readers, and under the mouse.

## Saving

`save.ts`, one copy after the other, each only if it is needed:

1. The answers in fields. With "Make answers permanent", every field becomes part of its page.
2. What lies on the pages, in the same copy. Every page still has its place.
3. If a page has moved, a new document is made of the pages of that copy, and the copy is closed.

- **Fields and answers go with their page** when it moves, and can still be filled in there. Those of a deleted page go with it, and a field that
  is on several pages stays on the others. Proof: `save-form.test.ts`.
- "Make answers permanent" stands beside the main button, only when the file has fields, and is off at first. It is no step for undo, and a new file
  begins without it. By itself it is enough to save: it makes the answers permanent that the file has already.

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

A form is measured with `pnpm bench:tools edit-pdf-form edit-pdf-form-permanent`: a field on every page, one answer, one mark and one moved page.
The engine takes 733 to 743 MB for 200 MB (S44), against 732 for the same file without an answer. It took 1,082 while the mark went
into a copy of its own.
