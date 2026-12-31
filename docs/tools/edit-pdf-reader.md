# The editor as a reader

On staging with the editor (`edit-pdf.md`). The pages stand one under the other and scroll, their text can be selected, copied and
searched, and links and bookmarks lead to their places. All of it works in every tab.

Code: `packages/ui/src/editor/` (`pages-view.tsx`, `sheet.ts`, `page-text.tsx`, `selecting.ts`, `nearest.ts`, `reads.ts`, `search.ts`,
`find-all.ts`, `reader.tsx`, `reader-panels.tsx`) and `packages/pdf-core/src/reader/`. Proof: the tests beside the code,
`e2e/edit-pdf-reader.spec.ts` and the golden cases `reader-…`.

## The pages

- `layPages` (`sheet.ts`) gives every page its place from the sizes of the pages alone. No page is measured in the browser, so 2,000 pages of
  different sizes are right at once. Only pages in view, and a quarter of a view above and below, are elements.
- Each page fits by itself, so a wide page between tall ones is as easy to read. Three ways: "reading" is how it begins (as wide as the
  room, up to 52 rem), and "Fit page" and "Fit width" are under "View". Zoom is a factor on top.
- No sheet is higher than 15 million pixels, which browsers cannot make. A longer one is drawn smaller.

**One page is open** (`state.page`). `things`, `over` and `onBlank` of a tab are about that one.

- The page that fills most of the view opens by itself, 100 ms after the scrolling stopped. Not while something on the open page has the focus
  or is chosen, and is in view.
- A press on another page opens that page, and then gets handed on to what lies there. So a field or a text on it takes one press, not two. A finger opens a page
  with its click, since its press may be the start of scrolling.
- Going to a page (small pages, arrows, undo, a link) puts it at the top. It stays open for as long as the view stands there.
- Every other page shows its `still` (`stage-view.ts`): the same pictures without handles, inert. A tab that puts things on pages has to give one, or
  its things are only seen on the open page.

**Pictures.** Each page in view has one canvas. One that leaves the view is emptied. All of them together have at most 8.2 million pixels, which is what one large page took
before, and no side is longer than 2,400.

## Text

- `pageToRead` gives the words of a page in the order of `packages/reading`, each with its box. `PageText` lays them over the picture, unseen,
  one element a word, stretched to the next word so that a selection has no gaps. The layer lies below all things and turns with the page.
- **A click works as before, and pulling selects.** With "Text" open, a click on a line opens it (`edit-pdf-line.md`), and beside all lines it
  begins a text. Pressing and moving over 4 pixels
  selects. A finger selects as everywhere on its device, by being held on a word. There is no mode and no button for it.
- A click that takes a selection back does nothing else.
- Pulling selects only where the press was on the page itself. A tab in which pulling means something else, such as drawing, puts a layer
  of its own over the page (`over`), and gets the press there.
- With the mouse, the ends of a selection come from the places of the words (`nearestLetter`) and not from the browser, which jumps to
  the end of the page when the pointer is beside all words.
- **What is copied comes from the words, not from the elements:** in reading order, with the line breaks of the page, a tab between columns
  of a table, over several pages in their present order. The same in every browser.
- A selection can reach over pages that are out of view. Its two ends stay in the page, and the words between are kept.
- A scan has no words, so nothing can be selected there.

## Search

- Ctrl+F while the tool has the focus, or the magnifying glass. The field lies over the pages, so nothing moves.
- Capital letters, accents, vowel signs, the stroke that makes a word longer, and the kind of digits make no difference (`foldText`). Alef with and without
  Hamza are the same. A phrase is also found over the end of a line, not over the end of a page.
- It begins at the open page and goes round. The engine reads for 50 ms at a time, so that the pages still scroll. The text is kept for the next search,
  up to 20 million letters.
- What people have added themselves is not searched, only what is in the file. A line that was changed is found by its new words (`edit-pdf-line.md`).
- A file without any text says so. If only some pages are scans, the answer is "Not in the text of this PDF", which is true there too.

## Contents and links

- Bookmarks are read when "Contents" is opened, at most 5,000. One whose page was deleted is shown without a button.
- A link in the file is a button in its place. One to a page goes there. One to a deleted page is not there. With "Text" open, a line lies over the links in it.
- **A web link shows its address, with a button to copy it.** The sandbox of the frame (`apps/web/src/components/ToolPage.astro`) lets it open no page, and that stays so.
  Only `http`, `https`, `mailto` and `tel` are shown. Scripts, programs, other files and `file:` are left out by the engine side already (`SAFE`).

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

A field, a text that is typed and a list keep Home, End, Page Up and Page Down. Plus and minus without Ctrl still change the chosen thing. Two fingers, or the
wheel with Ctrl, change the size around the pointer.

## What crosses to the shell

Nothing. No message was added, and the panels lie inside the box of the pages, so the height of the frame stays as it was.
