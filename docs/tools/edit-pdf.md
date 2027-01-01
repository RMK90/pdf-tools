# Text, a signature and pages in one tool

On staging (`stagingOnly`), steps 1 to 3 of `docs/studies/editor.md`. Code: `packages/ui/src/editor/` and
`editor-mode.ts`, `apps/tool-frame/src/editor/`. Proof: `steps.test.ts`, `sign-part.test.ts`, `save.test.ts`, `save-form.test.ts`
and `turned-pages.test.ts` beside the code, `e2e/edit-pdf.spec.ts`, `e2e/edit-pdf-sign-pages.spec.ts`, `e2e/edit-pdf-form.spec.ts`,
`e2e/edit-pdf-line.spec.ts`, and the tests for every page tool in `e2e/page-tools.spec.ts`.

## What it does

- One file. Lines that are in the file already get other words (`edit-pdf-line.md`). Text, a tick, a cross, a dot or a date on any page, as in `add-text.md`. A signature that is drawn, typed or an
  image, as in `sign` (`signing.md`). Drawings, notes, images, stamps and QR codes (`edit-pdf-draw.md`). Marks along words, and the marks that a file has (`edit-pdf-marks.md`). Pages moved, turned and deleted (`pages.md`). Fields of a form, as in `fill-form` (`signing.md`).
- Pages of other files, images and empty pages can be added, and some pages saved as a file: `edit-pdf-add-pages.md`.
- Pages can be cropped, and the finished file can get a password, be made smaller, or lose its hidden data: `edit-pdf-finish.md`.
- The signature lives in the state of the open tool alone, as in `sign`. It is gone with the file.
- What was added belongs to its page and goes with it when the page moves. "Page 2 of 8" above the page, and its two
  arrows, follow the new order.
- A deleted page leaves the small pages, unlike in `reorder`, where it stays with a mark until the save. What lies on it goes with it, and
  undo brings both back. The next page is open then. One page always stays, and the tab says so.
- One undo for all, in the order in which things were done, with buttons and keys. One button saves everything.
- The pages stand one under the other, and can be read, searched and copied from in every tab: `edit-pdf-reader.md`.
- The main button waits until something would change. A page that was moved back, or turned all the way round, counts as unchanged, and
  so does an answer typed as it was.

## What it is made of

A frame of its own (`packages/ui/src/editor/`), and in it what the single tools have:

- `index.tsx` holds the pages (`pages-view.tsx`), the bar, the strip and the small pages. `bar.tsx` is the bar with one tab open at a time.
- A tab is a hook that gives back a `StageView` (`stage-view.ts`). `useTexts` is the same code in `add-text` and here,
  and `useSigning` in `sign` and here.
- `useFormFields` in `form-fill.tsx` is the fields, for `fill-form` and here. `form-tab.tsx` adds what is said, and `form-state.ts`
  the steps. Typing in one field is one step. All fields lie in one layer, which is turned as a whole with its page.
- `draw/` is the tab "Draw", which no single tool has (`edit-pdf-draw.md`).
- `marks/` belongs to no tab: words can be marked, and marks of the file chosen, in all of them (`edit-pdf-marks.md`).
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
   click beside all things, and only the open tab gets it. `pulls` says that pulling over a page is its own, so that no words are selected. `tools` are the buttons for the chosen thing. `still` shows what it has on a page
   that is not the open one, as a picture that nobody can press (`edit-pdf-reader.md`, "The pages").
3. **Its place in the bar:** its name in `TABS` and `LABELS`, its view in `views` (`index.tsx`), its words in `says`.
4. **Its part of the save:** `input` gives `lines`, `stamps`, `drawn`, `crops`, or `formValues` and `flattens`. The order is in `apps/tool-frame/src/editor/save.ts`.

Things of every tab are always on the page. Choosing one opens its tab.

## Fields and text on one page

- The fields can be filled in whatever tab is open. A click on one, or the Tab key, opens "Form".
- **A click beside all fields begins a text, also with "Form" open,** and opens "Text". It is always a text there, never the tick that was
  added last, since the options that say so are not in view. An empty box is gone with the next click, so a click that only missed
  a field costs nothing. With "Pages" open such a click does nothing, as before.
- When a press on the page opens a tab, the strip above stays at least as high as it was, and where it gets higher the page scrolls by as much. So nothing moves under the pointer.
- The Tab key goes from field to field, then to the next page with fields in the present order, and Shift with Tab back. After the last field of
  the file it goes on out of the form. The button "More fields on page 4" does the same and puts the focus into the first field there.
- All fields of a page lie in one layer (`.form-layer`) with the size of the page, which also measures their letters. What turns
  that layer turns all of them. A page with a position below 0 has been taken out, and its fields are left out of the way.
- A thing that was dragged over a field lies above it here. In the saved file a field that is still one lies above the page, so it
  can cover that thing.
- The page says in one line when a file has no fields, or only those of an XFA form. The tab is always there.


## Where everything stands

- The options lie in a strip under the bar, in two lines at 1280 px, so that the page has the width: 832 px there, 415 before
  S44. It begins as wide as its room, up to 52 rem, and scrolls on to the next one. "Fit page" under "View" shows all of it.
- From 48 rem in the frame the small pages stand in a column before the page, which scrolls by itself. The main button is in the line of the file
  from 64 rem, and below the page under that.
- The pad for a signature stands in the strip, with its buttons beside it. On a phone it has the whole width of the options.
- **What is put there without a place of its own** (a stamp, a code, an image, a signature, and all that a button adds, for the keyboard too) goes to the free place
  nearest to the middle of what is in view, and never over anything that a tab has put there (`freePlace` in `placement.ts`). Frames and lines are left alone
  as long as there is other room. On a full page it goes beside what was put there last, never exactly over it. Words of the page do not count: a page of text has no free
  place. A part of its own learns from `surroundings` in `stage-view.ts` what the others have put there, and `sign`, `add-text` and `redact` use the same code.
- The line under the two arrows says what a click does: with "Text" open, to click a line, and in every other tab, where lines are changed. It keeps
  the height of the longer sentence, or the page would move under a press that opens another tab.
- The line of the file says how many pages there are now, also after some were added or deleted.
- On a phone the page is counted as "3/12" between the two arrows. Screen readers hear "Page 3 of 12" everywhere.
- On a phone the bar and the main button stay in view. A tab opens its options from below, over the page and above
  the main button. They go when something on the page gets the focus, with the button to close them, and with Escape.
  A tab that says what is `chosen` in it, as "Draw" does, opens with one line under the bar instead. A tap on that line opens the options.
- Under a small page stands its present number. A page that somebody moved has a dot. Where it stood is in its name for screen
  readers, and under the mouse.

## Saving

`save.ts`, one copy after the other, each only if it is needed:

1. Changed lines, which are found by their place in the file as it was opened (`edit-pdf-line.md`).
2. The answers in fields. With "Make answers permanent", every field becomes part of its page.
3. What lies on the pages. Every page still has its place.
4. Marks that the file has: changed or removed, before new ones change their places in the list of a page (`edit-pdf-marks.md`).
5. What is drawn over the pages, and marks along words, as annotations.
6. What stays of cropped pages. After all that is put on them, whose places count from the corner as it was, and before they are turned (`edit-pdf-finish.md`).
7. If pages were turned and none has moved or gone, `turn` of the engine sets that.
8. If a page has moved, was added or deleted, or only some are saved, a new document is made of the pages of that copy, turned as they are.
9. What was chosen under "More options": `edit-pdf-finish.md`, "The order".
10. If lines or marks of the file were changed, the finished file is opened again and looked at, after the ninth step. If they are not as they should be, there is no file, only the reason.

The first of them that is needed makes a copy of the file, and the others up to the seventh go on in that copy.
What lies on a deleted page is not written into any copy, and a test looks for it, and for the page, in the saved bytes.

- **Fields and answers go with their page** when it moves, and can still be filled in there. Those of a deleted page go with it, and a field that
  is on several pages stays on the others. Proof: `save-form.test.ts`.
- "Make answers permanent" stands beside the main button, only when the file has fields, and is off at first. It is no step for undo, and a new file
  begins without it. By itself it is enough to save: it makes the answers permanent that the file has already.

So a file whose pages were only written on, signed or turned keeps everything. With a page that moved, came or went, attachments,
the title and author, and the tags for screen readers go, as in `reorder`. The page says so under "Good to know". The password
rule (D-043) follows the file that was opened. In memory there are up to three documents for a moment, and two more for each added file
that is written on.

## In another viewer

What each part saves was opened in Acrobat Pro 26.3 on 2027-01-01 (S46, the owner's leave goes beyond D-205, which is about Word). To repeat it, on a computer that has Acrobat and while it is closed:

```
pnpm build
node scripts/viewer/files.ts --out=<folder>
powershell -File scripts/viewer/open-in-viewer.ps1 -Folder <folder>
```

The first script works in the editor itself, as a visitor does, and saves one file for each part. The second opens copies with the read-only mark, writes `seen/said.json` and takes
a picture of each page. It saves nothing, changes no setting, and closes what Acrobat puts up unread, as with "Cancel". It asks Acrobat whether the file counts as changed once it is open, which
would mean that it was mended. It clicks on each mark, then gives it another colour and another place in memory alone. It never clicks on a page with a link, which would ask for the network.

| Saved with | What Acrobat shows | Marks there |
| --- | --- | --- |
| Text, with an Arabic word in it | As here | It is part of the page |
| A signature | As here | Part of the page |
| Pen, arrow, rectangle, circle, note, stamp, picture | As here, and each in its list of comments | Each is chosen with a click, and can be moved and given another colour. Stamps and pictures keep their own |
| A QR code | As here, a stamp in the list | Can be moved. Not clicked, since it has an address below it |
| Highlight, line under, line through, a highlight with a note | As here, in the list | Each is chosen with a click and can have another colour |
| Marks of other people, one changed and one removed | The changed one is changed, the removed one is gone, the other 14 are there, with their writers | All can be changed. Only the one on page 3 was clicked: page 1 has links, page 2 is turned |
| A changed line | Not to be told from its neighbours | |
| A changed line in a font of ours ("27 Żółw Road") | Close to its neighbours, all letters there | |
| A PDF, a photo and an empty page added | 5 pages, the note and the fields of the added file work | The note can be changed |
| A form | The answers are in the fields, also the Arabic one | |
| A form, made permanent | No field is left, the answers are on the page | |
| Cropped pages | Only what was kept | |
| Saved for passing on, without hidden data | As here | |
| Saved with a password | It asks for the password. None was typed, so its pages were not seen | |
| A changed line, a text, an arrow and a deleted page in one file | As here | The arrow is chosen with a click, and can be moved and given another colour |

- No file was mended, and none brought up a message but the one with a password.
- Acrobat shows a note with its own sign and lets go of ours. It draws ticks and points in fields in its own way. Once they are permanent they look as the file has them.
- It cannot move a highlight, a line under or a line through words, whoever made it: they belong to the words.

## Not on the public site

`check-build.ts` refuses a public build with the page, the icon or a sentence of a tool that waits on staging. That goes for
every such tool.

To make it public, once the owner says so (P-006): take `stagingOnly` out of `packages/tools/src/edit.ts`, and change what
`published.test.ts` and `scripts/deploy/check-build.test.ts` say of `edit-pdf`, the comment in `plain-texts.test.ts`, and this page.

## Speed

`pnpm bench:tools edit-pdf edit-pdf-line edit-pdf-signed edit-pdf-form edit-pdf-form-permanent`. Work in ms, alone on the computer (S44):

| Case | File | Chromium | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| `edit-pdf`: a mark and a moved page | 10 MB | 84 | 62 | 141 |
| | 100 MB | 499 | 419 | 636 |
| | 2,000 pages | 460 | 737 | 475 |
| `edit-pdf-signed`: a signature and a turned page | 10 MB | 75 | 73 | 135 |
| | 100 MB | 678 | 591 | 759 |
| | 2,000 pages | 77 | 122 | 119 |
| `edit-pdf-form`: a field on every page, one answer, one mark and one moved page | 10 MB | 95 | 86 | 198 |
| | 100 MB | 536 | 697 | 704 |
| | 2,000 pages | 1,230 | 1,491 | 1,155 |
| `edit-pdf-form-permanent`: the same, and the answers made permanent | 10 MB | 110 | 110 | 184 |
| | 100 MB | 772 | 932 | 898 |
| | 2,000 pages | 1,533 | 1,525 | 1,413 |

The longest stall was 51 ms. A form took 1,082 MB while the mark went into a copy of its own.

Memory of the engine for 200 MB, `node scripts/bench/tool-memory.ts <case> <empty folder>`, up to three documents are open at once (S44):

| Case | MB |
| --- | --- |
| `edit-pdf`: a mark and a moved page | 729 |
| `edit-pdf-line`: a changed line and a moved page (S45) | 738 |
| `edit-pdf-signed`: a signature and a turned page | 526 |
| `edit-pdf-form` | 735 |
| `edit-pdf-form-permanent` | 745 |
| `edit-pdf-add`: 40 pages of another file with 20 MB, and a mark in each file (S45) | 754 |

All of the peak comes at the end, when the new document is written: 23 MB with the answers and the mark, 248 with the new document, then
the peak. The engine writes into a buffer that it makes larger and copies again and again, and has no other way to write. Closing the copy before that changes nothing.
