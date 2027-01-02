# The editor as a reader

On staging with the editor (`edit-pdf.md`). The pages stand one under the other and scroll, their text can be selected, copied and
searched, and links and bookmarks lead to their places. All of it works with every tool.

Code: `packages/ui/src/editor/` (`pages-view.tsx`, `sheet.ts`, `page-text.tsx`, `selecting.ts`, `nearest.ts`, `reads.ts`, `search.ts`,
`find-all.ts`, `reader.tsx`, `reader-panels.tsx`) and `packages/pdf-core/src/reader/`. Proof: the tests beside the code,
`e2e/edit-pdf-reader.spec.ts` and the golden cases `reader-…`.

## The pages

- `layPages` (`sheet.ts`) gives every page its place from the sizes of the pages alone. No page is measured in the browser, so 2,000 pages of
  different sizes are right at once. Only pages in view, and a quarter of a view above and below, are elements.
- Each page fits by itself, so a wide page between tall ones is as easy to read. Three ways: "reading" is how it begins (as wide as the
  room, up to 52 rem, and on a phone with 12 pixels at each side), and "Fit page" and "Fit width" are in the menu of the zoom, with 50 to 400%. Zoom is a factor on top.
- No sheet is higher than 15 million pixels, which browsers cannot make. A longer one is drawn smaller.

**One page is open** (`state.page`). `things`, `over` and `onBlank` of a part are about that one.

- The page that fills most of the view opens by itself, 100 ms after the scrolling stopped. Not while something on the open page has the focus
  or is chosen, and is in view. Also when the view gets another height in between, because a choice shows other words above it.
- A press on another page opens that page, and then gets handed on to what lies there. So a field or a text on it takes one press, not two. A finger opens a page
  with its click, since its press may be the start of scrolling.
- A press on the page that is open keeps it open until the view moves, whatever fills the view. Before S47 a page that was about to open did so under
  the hand, and the number in the bar named it while the work went on in the other.
- Going to a page (small pages, arrows, undo, a link) puts it at the top. It stays open for as long as the view stands there.
- Every other page shows its `still` (`stage-view.ts`): the same pictures without handles, inert. A part that puts things on pages has to give one, or
  its things are only seen on the open page.

The page that opens by itself is looked up at that moment. Safari tells late that the view has moved, and the page of before would open.

**Pictures.** Each page in view has one canvas. One that leaves the view is emptied. All of them together have at most 8.2 million pixels, which is what one large page took
before, and no side is longer than 2,400.

## Text

- `pageToRead` gives the words of a page in the order of `packages/reading`, each with its box. `PageText` lays them over the picture, unseen,
  one element a word, stretched to the next word so that a selection has no gaps. How far is measured on the elements themselves: a canvas
  picks another font for Arabic than the page does. The words are laid out once, with a point as a pixel, and their layer is scaled to the page. Safari
  makes letters below 9 pixels larger again when their size depends on something else. The layer lies below all things and turns with the page.
- **A click works as before, and pulling selects.** With "Edit text", a click on a line opens it (`edit-pdf-line.md`), and with "Add text" it begins a text. Pressing and moving over 4 pixels
  selects. A finger selects as everywhere on its device, by being held on a word. There is no mode and no button for it.
- On a phone the lines that can be changed (`edit-pdf-line.md`) lie over the words and let every touch through, or a held finger would
  select nothing. A tap finds its line by the place.
- A click that takes a selection back does nothing else. Only a link works with it.
- A selected line is one even band. All words of it are as high as its highest one and reach two points into the next, and the colour gets its transparency as one layer (`.page-words`). Each word by itself was darker or lighter where two of them touch.
- Pulling selects only where the press was on the page itself. A tool with which pulling means something else, such as drawing, puts a layer
  of its own over the page (`over`), and gets the press there.
- With the mouse, the ends of a selection come from the places of the words (`nearestLetter`) and not from the browser, which jumps to
  the end of the page when the pointer is beside all words.
- Somebody can pull before the engine has read the page, most of all with "Edit text", where the lines are asked for first. What was pulled over
  is then selected as soon as the words are there, also after the mouse was let go (S46). Until then such a pull was lost. The next press or key ends the waiting.
- **What is copied comes from the words, not from the elements:** in reading order, with the line breaks of the page, a tab between columns
  of a table, over several pages in their present order. The same in every browser.
- A selection can reach over pages that are out of view. Its two ends stay in the page, and the words between are kept.
- A scan has no words, so nothing can be selected there.

## Search

- Ctrl+F while the tool has the focus, or the magnifying glass, on a phone under "More". The field lies over the pages, so nothing moves. On a phone it is one line under the bar and not a whole screen: what is found is marked on the pages, and has to be seen.
- Capital letters, accents, vowel signs, the stroke that makes a word longer, and the kind of digits make no difference (`foldText`). Alef with and without
  Hamza are the same. A phrase is also found over the end of a line, not over the end of a page.
- It begins at the open page and goes round. The engine reads for 50 ms at a time, so that the pages still scroll. The text is kept for the next search,
  up to 20 million letters.
- What people have added themselves is not searched, only what is in the file. A line that was changed is found by its new words (`edit-pdf-line.md`).
- A file without any text says so. If only some pages are scans, the answer is "Not in the text of this PDF", which is true there too.

## Contents and links

- Bookmarks are read when the panel beside the pages is open, at most 5,000. They have a tab there, which a file without any does not show. On a phone they are under "More". One whose page was deleted is shown without a button.
- A link in the file is a button in its place. One to a page goes there. One to a deleted page is not there. With "Edit text", a line lies over the links in it.
- **A web link shows its address, with a button to copy it.** The sandbox of the frame (`apps/web/src/components/ToolPage.astro`) lets it open no page, and that stays so.
  Only `http`, `https`, `mailto` and `tel` are shown. Scripts, programs, other files and `file:` are left out by the engine side already (`SAFE`).

## Pages of other files

Added pages (`edit-pdf-add-pages.md`) can be read, selected, copied and searched like all others, and their links work.

- The tool gives `PageText` and the search the number of a page among all of them. `Workspace.reader` finds its file with `#placeOf`, and
  turns the pages that links lead to into those numbers again. Nothing in `packages/ui` knows of several files.
- A link to a page that was not kept is not there, as for the file itself.
- **The contents stay those of the file that was opened.** Bookmarks of an added file are kept in the saved file, as in `merge`.
- A file is closed when nothing brings its pages back. Its numbers stay, and a search takes them as empty pages.

## Print

Not possible from the frame: `print()` does nothing in a sandbox without `allow-modals`. The help says to save the file and print it from there.

## Keys

| Key | What it does |
| --- | --- |
| Ctrl+F | Opens the search, or goes back to its field |
| Enter, Shift+Enter in the search | Next, previous |
| Ctrl with plus, minus | Larger, smaller |
| Ctrl+0 | The whole page |
| Page Up, Page Down | Nine tenths of a view |
| Home, End | First page, end of the file |
| Escape | Closes what lies over the pages |

A field, a text that is typed and a list keep Home, End, Page Up and Page Down. Plus and minus without Ctrl still change the chosen thing. The letters for the tools are in `edit-pdf.md`, "Keys". Two fingers, or the
wheel with Ctrl, change the size around the pointer.

## Speed and memory

Memory of the engine (S45), `node scripts/bench/tool-memory.ts <case> <empty folder>` for 200 MB and the same work with 2,000 pages:

| Case | 200 MB | 2,000 pages |
| --- | --- | --- |
| `edit-pdf`: a mark and a moved page | 729 MB | 28 MB |
| `edit-pdf-read`: every page read, searched and its bookmarks listed first | 730 MB | 28 MB |

So reading costs next to nothing, since the engine lets go of each page. The pictures in the browser have the limit above. The words of 24 pages
and at most 20 million letters for the search are kept.

`pnpm bench:tools edit-pdf-read` measures the time in browsers.

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 72 | 615 | 67 |
| Firefox | 91 | 769 | 203 |
| WebKit | 133 | 775 | 90 |

Engine memory for 200 MB: 730 MB. Longest stall: 55 ms. Measured on 2027-01-01.

## What crosses to the shell

Nothing. No message was added, and the panels lie inside the box of the pages, so the height of the frame stays as it was.
