# Text, a signature and pages in one tool

On staging (`stagingOnly`), steps 1 to 3 of `docs/studies/editor.md`. Code: `packages/ui/src/editor/` and
`editor-mode.ts`, `apps/tool-frame/src/editor/`. Proof: `steps.test.ts`, `sign-part.test.ts`, `save.test.ts`, `save-form.test.ts`
and `turned-pages.test.ts` beside the code, `e2e/edit-pdf.spec.ts`, `e2e/edit-pdf-sign-pages.spec.ts`, `e2e/edit-pdf-form.spec.ts`,
`e2e/edit-pdf-line.spec.ts`, `e2e/edit-pdf-window.spec.ts` (the window, its bars, the save and the keys), `e2e/edit-pdf-reachable.spec.ts` (the way to everything), and the tests for every page tool in `e2e/page-tools.spec.ts`.

## What it does

- One file. Lines that are in the file already get other words (`edit-pdf-line.md`). Text, a tick, a cross, a dot or a date on any page, as in `add-text.md`. A signature that is drawn, typed or an
  image, as in `sign` (`signing.md`). Drawings, notes, images, stamps and QR codes (`edit-pdf-draw.md`). Marks along words, and the marks that a file has (`edit-pdf-marks.md`). Pages moved, turned and deleted (`pages.md`). Fields of a form, as in `fill-form` (`signing.md`).
- Pages of other files, images and empty pages can be added, and some pages saved as a file: `edit-pdf-add-pages.md`.
- Pages can be cropped, and the finished file can get a password, be made smaller, or lose its hidden data: `edit-pdf-finish.md`.
- The signature lives in the state of the open tool alone, as in `sign`. It is gone with the file.
- What was added belongs to its page and goes with it when the page moves. "Page 2 of 8" above the page, and its two
  arrows, follow the new order.
- A deleted page leaves the small pages, unlike in `reorder`, where it stays with a mark until the save. What lies on it goes with it, and
  undo brings both back. The next page is open then. One page always stays (`edit-pdf-pages.md`).
- One undo for all, in the order in which things were done, with buttons and keys. One button saves everything.
- The pages stand one under the other, and can be read, searched and copied from with every tool: `edit-pdf-reader.md`.
- "Save" can always be pressed. If nothing would change it says so, and makes no file. A page that was moved back, or turned all the way round, counts as unchanged, and
  so does an answer typed as it was.

## The whole window

Once a file is chosen, the editor has all of the window (S47). Without a file it is a tool in its page, as every other.

- **The frame is never moved in the page,** or it would load again and lose the file. The tool sends `window`, and the page lays the frame over everything
  (`apps/web/src/scripts/tool-window.ts`). The rest of the page is `inert` and unseen until a `height` or `fill` comes. Places, scrolling and room for ads stay as they were.
- **Back** closes what lies over the pages, or else the file, with a question if something is not saved. The page keeps one entry in its history for
  that while a file is open, and puts it back at once. So two quick presses leave the page, as everywhere.
- The mark of the site leads home (`home`), with the same question. It is a dialog of ours: the sandbox allows none of the browser's.
- A page that was loaded again while a file was open says that the file is gone (`lost`). A phone that is short of memory does that.
- Edges of a phone and its keyboard are the page's matter, since a frame does not hear of them in every browser. It makes the frame smaller by both.
- **Ads:** none is in view and none is asked for while a file is open. The places are those of the page, before a file is chosen and once it is closed.

## The frame and its parts

`packages/ui/src/editor/frame/` has the window, the bars, the tool that is on, undo and the save. A part has what lies on the pages and what can be done with it.
What both agree on is in `contract.ts`.

- `index.tsx` begins it, `frame/window.tsx` has the states (opening, a password, a file that cannot be opened, work, leaving), and `frame/work.tsx` what is there while a file is open.
- `frame/tools.ts` lists the tools, with their letters, and what a phone has in its lower bar and behind "More".
- A part is a hook that gives back a `StageView` (`stage-view.ts`). `useTexts` is the same code in `add-text` and here,
  and `useSigning` in `sign` and here.
- `useFormFields` in `form-fill.tsx` is the fields, for `fill-form` and here. `form-tab.tsx` adds what is said, and `form-state.ts`
  the steps. Typing in one field is one step. All fields lie in one layer, which is turned as a whole with its page.
- `draw/` has the pen, shapes, notes, stamps, images and codes (`edit-pdf-draw.md`), `marks/` the marks along words and those of the file (`edit-pdf-marks.md`),
  `organise/` and `panels/` all pages at once and what stands beside the page (`edit-pdf-pages.md`).
- `parts.ts` lists the parts that have a state, and `steps.ts` whose turn it was, such as "text" or "pages". Undo asks the last
  one to go back by one step in its own history. The list keeps 100 steps, and every part at least as many.
- Bars, menus, sheets and the rest are `packages/ui/src/parts/`.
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

## A new tool

What it adds, in this order. The types ask for most of it.

1. **Its state:** a record in `PartStates` and in `editorParts` (`parts.ts`), with `page`, `past`, `future` and `group`. Changes
   with the same `group` are one step, such as a drag. `undo` also goes to the page where something changes.
2. **What it shows:** a hook that takes `EditorSetup` and returns a `StageView`. `things` are what can be moved on the page, with keys from
   `newKey()`, since all parts share one layer and one choice. `over` lies above them: a box that is typed in, or fields. `onBlank` is a
   click beside all things. `pulls` says that pulling over a page is its own, so that no words are selected. `still` shows what it has on a page
   that is not the open one, as a picture that nobody can press (`edit-pdf-reader.md`, "The pages").
3. **What can be done:** `settings` is one line of controls while the tool is on. `bar` is a list of actions for the chosen thing: the frame draws the floating bar and the menu of
   the right mouse button from it, and Delete and Ctrl+D call the actions with these ids. `sheet` is something to make before it is placed. `hint` is said once.
4. **Its place:** its name in `editorTools` (`contract.ts`), a line in `TOOLS` (`frame/tools.ts`), its view in `frame/work.tsx`, its words in `says`.
   On a phone it needs a place too: a test fails for a tool that none leads to.
5. **Its part of the save:** `input` gives `lines`, `stamps`, `drawn`, `crops`, or `formValues` and `flattens`. The order is in `apps/tool-frame/src/editor/save.ts`.
6. **Its lines in `e2e/edit-pdf-reachable.spec.ts`:** the way to each of its functions with the mouse, a finger and the keyboard.

After one thing is placed, the tool is "Select" again with that thing chosen. "Highlight" and "Draw" stay on until another tool or Escape (`stays` in `TOOLS`).

## Fields and text on one page

- Fields are filled in with "Select". There is nothing to open for it. A click on one, or the Tab key, takes up "Select" whatever tool was on.
- A file with fields says so in a line over the pages, with the number of them and "Next field". It can be closed, and comes back with the next file. A form that is XFA alone says there
  that it cannot be filled in.
- The Tab key goes from field to field, then to the next page with fields in the present order, and Shift with Tab back. After the last field of
  the file it goes on out of the form. "Next field" does the same.
- All fields of a page lie in one layer (`.form-layer`) with the size of the page, which also measures their letters. What turns
  that layer turns all of them. A page with a position below 0 has been taken out, and its fields are left out of the way.
- A thing that was dragged over a field lies above it here. In the saved file a field that is still one lies above the page, so it
  can cover that thing.

## Where everything stands

**Nothing moves the page.** Settings, bars, panels at a button and sheets lie over it. Only the two panels beside it, and the line about a form, take room. When one of these panels opens or folds, the page goes to its new place in one go: the pages are kept in the middle by CSS, and never by a measured width (`pages-view.tsx`).

| From 48 rem | On a phone |
| --- | --- |
| Above: the mark, the name of the file with its menu, the page, the zoom, search, undo, redo, comments, help, "Save" | Above: back, the name, undo, redo, "Save" |
| Under it the tools. What has no room is behind "More" | Below: Text, Sign, Mark, Pages, More |
| At the side: small pages, contents, comments. Folded under 64 rem, and for the rest of the visit as somebody left it | The same behind "More", over all of the window |
| The settings of a tool over the top of the pages, 44 px | In a strip over the lower bar, 56 px, with "Done" |
| The bar of a chosen thing 12 px over it | The same, with icons |
| Panels open at their button | Sheets from below, over every bar. One that opens from something over the pages is drawn in the window, not in there |

- "Mark" on a phone has the highlighter, the lines and the pen in one strip.
- **What is put there without a place of its own** (a stamp, a code, an image, a signature, and all that a button adds, for the keyboard too) goes to the free place
  nearest to the middle of what is in view, and never over anything that a part has put there (`freePlace` in `placement.ts`). Frames and lines are left alone
  as long as there is other room. On a full page it goes beside what was put there last, never exactly over it. Words of the page do not count: a page of text has no free
  place. A part of its own learns from `surroundings` in `stage-view.ts` what the others have put there, and `sign`, `add-text` and `redact` use the same code.
- **No line of help stays on the page.** A hint is a dark pill for four seconds, once in a visit for each tool, and one line on a phone in every language. Only a changed line that goes into another font says so for as long as it is open. What it says is also in "Help", with the keys and what the editor cannot do.
- Between 768 and 1,023 pixels the page is its number without the arrows, the zoom is its menu alone, and comments and help are behind "…" at the top. At no width do two buttons lie over each other: `edit-pdf-window.spec.ts` measures it in every language.
- On a phone the search lies over the top of the pages. While it is open there is room above them, so that every word it finds can be scrolled free, and the page does not move when it opens (`data-search`).
- On a phone "1 / 2" over the corner of the page opens a field for the number of a page. Two taps on a column zoom to its width, and two more back.
- The right mouse button on a thing has what its bar has, on a small page what the bar of pages has, and on a word it selects the word, whose bar comes up. A finger that is held has the menu of the phone.

## Keys

| Key | What |
| --- | --- |
| V, T, S, H, D, N | Select, text, sign, highlight, draw, note |
| Escape | Closes what is open, then ends the tool, then lets go of what is chosen |
| Enter on the page | Puts there what the tool is for |
| Arrows, Delete, Ctrl+D | Move, remove and repeat the chosen thing |
| Ctrl+S, Ctrl+Z, Ctrl+F | Save, undo, search |
| Tab | From a tool to its settings, from a chosen thing to its bar, and from there to the next thing (`frame/to-bar.ts`) |

Undo leaves what is chosen, as it has the keys, unless it takes that off the page. What was just placed from a sheet has them too, though the sheet
gives them back to its button as it closes (`isReturned` in `parts/surface.ts`).

A letter never changes the tool while somebody types. Those of the reader are in `edit-pdf-reader.md`.

## Saving

**The button saves at once** with what was chosen the last time. The arrow beside it, and the button itself on a phone, opens "Before saving" (`edit-pdf-finish.md`). Afterwards the same place
says the name and the size, offers the file once more, and the tools that usually follow. What is said about the file stands there too: lines that are still found somewhere, hidden data that went.
A file that was refused says why in the same place, and everything that was done is still there. A second save with nothing new shows the same result again.
The line that somebody was typing in is saved with the rest. It closes a moment later, which is a step, and that step alone takes no result away (`frame/saved.ts`).
A new password is in one place in memory, never in the state, and is used for every save until the file is closed.

`save.ts`, one copy after the other, each only if it is needed:

1. Changed lines, which are found by their place in the file as it was opened (`edit-pdf-line.md`).
2. The answers in fields. With "Make answers permanent", every field becomes part of its page.
3. What lies on the pages. Every page still has its place.
4. Marks that the file has: changed or removed, before new ones change their places in the list of a page (`edit-pdf-marks.md`).
5. What is drawn over the pages, and marks along words, as annotations.
6. What stays of cropped pages. After all that is put on them, whose places count from the corner as it was, and before they are turned (`edit-pdf-finish.md`).
7. If pages were turned and none has moved or gone, `turn` of the engine sets that.
8. If a page has moved, was added or deleted, or only some are saved, a new document is made of the pages of that copy, turned as they are.
9. What was chosen in "Before saving": `edit-pdf-finish.md`, "The order".
10. If lines or marks of the file were changed, the finished file is opened again and looked at, after the ninth step. If they are not as they should be, there is no file, only the reason.

The first of them that is needed makes a copy of the file, and the others up to the seventh go on in that copy.
What lies on a deleted page is not written into any copy, and a test looks for it, and for the page, in the saved bytes.

- **Fields and answers go with their page** when it moves, and can still be filled in there. Those of a deleted page go with it, and a field that
  is on several pages stays on the others. Proof: `save-form.test.ts`.
- "Make answers permanent" is in "Before saving", only when the file has fields, and is off at first. It is no step for undo, and a new file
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
