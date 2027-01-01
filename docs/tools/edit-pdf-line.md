# Changing a line that is already in the file

A part of the tab "Text" of `edit-pdf`, on staging (S45). It is step 1 of `docs/studies/edit-text.md`: one line at a time, in the font of the
file, in Latin, Greek and Cyrillic letters. The rest of the editor: `edit-pdf.md`.

Code: `packages/pdf-core/src/lines/`, `apps/tool-frame/src/editor/lines.ts`, `packages/ui/src/editor/line-*`. Proof: the tests beside the code,
the golden cases `change-lines-*`, `e2e/edit-pdf-line.spec.ts`, `scripts/public-files/lines.ts`.

## What a person sees

- With "Text" open, a click on a line opens it with its words chosen. A click beside all lines begins a new text (D-241). While a tick, a cross, a dot or
  a date is to be placed, lines do not open, since such a mark often belongs onto a line.
- Pulling over a line selects its words, as beside it (`edit-pdf-reader.md`, "Text"). In the other tabs lines are not there to be opened, and everything
  on the page works as in a reader. **With "Text" open, a line lies over a link in it,** so a click there opens the line and not the link.
- **A finger goes through the lines** (`pointer: coarse`), so that one that is held on a word selects it, as in every other tab. A tap finds its line by
  the place, also on a link.
- The mouse shows which lines can be changed. A click on another one says why not.
- While somebody types, the engine tries each text. Letters that the font lacks are marked and named, and so is the part that has no
  room. Such a line stays open and nothing can be saved, until its text fits or "Keep the old line" is pressed.
- Enter, a click elsewhere and "Done" keep the new words, Escape the old ones. One line is one step for undo.
- The field shows the typed words in a font of ours, since no browser can show the one of the file, bold and slanted as most letters of the line are. Bold is what
  its font calls so, what is drawn with an edge, and what is drawn twice. As soon as it closes, a picture takes its
  place that the engine has drawn from the page as it will be saved.
- An empty text takes the line away.
- With the keyboard: the lines are one stop of the Tab key, and arrows go from line to line.
- A signed file says from the start that its signature is no longer valid after a change. A page that is a scan says so, and names "OCR PDF".

The small pages beside the open one still show the old line.

## With the reader

- **What is selected, copied and searched are the new words** as soon as a line is closed, and the old ones are not given to anybody any more. The engine reads such a
  page with its changed lines in it, and puts it back (`whileChanged`), so the words are those that the new file will have, at their places. `follow` in
  `reads.ts` and `forget` in `find-all.ts` let go of what was read before.
- A search that is open looks again, and people stay where they are.
- The picture of a changed line lies below the words and below everything that was put on the page, on every page in view. So a mark of the search and a
  text over the line are seen.
- A link that moves along with its words does so in the new file. Until then it can be pressed at its old place.
- Not read again: what a line says while somebody still types in it.

## On added pages

A page of another file (`edit-pdf-add-pages.md`) has its lines too. A question of the interface names the page by its number among all, and `ask` in
`workspace.ts` gives it the document and the number there. The save cuts the lines by file, as it does with things on pages, and looks at the finished file
once for each file that has changed lines. That also holds when only some pages are saved. The words that are left are told together, by the
pages of the new file.

## With drawing

- A changed line can be drawn over. The drawing lies above it, on the screen and in the file, and hides nothing: the words below can be copied.
  With "Text" open, a press on a drawing takes hold of the drawing, and one inside of a box without a fill opens the line.
- While something draws, a press on a line opens no line. With "Select" in "Draw", its new words can be selected as in the other tabs.
- A note that has the old word is a comment, so the result says that the word is still there.

## How a line changes

1. `page-lines.ts` reads the letters of a page from its content, with their fonts and places, and puts them into lines. A cell of a table is a line of its own.
   Text that is drawn twice, for a shadow or to look bold, changes in both drawings.
2. `letters.ts` looks for each new letter in the font of the place where it is typed (`font.ts`, `program.ts`). A letter counts only when the font has a drawing
   and a width for it, and a table or a name says which letter it is. So nothing is written that a reader could not copy.
3. `layout.ts` keeps every letter that stays and moves the rest. The kind of line is that of its whole paragraph (`paragraph.ts`): it keeps its start, its
   middle, its end, or both edges. With both edges the spaces take up the difference, between 65% and 200% of their width. A line
   that got much shorter ends early, like the last one of a paragraph.
4. `room.ts` says how far the line can grow: to the margin of the text, and never into something that is drawn beside it.
5. `rewrite.ts` writes only the instructions that hold a letter of the line. Letters that stay are written at their old places to a thousandth of
   their size, since a whole row of a table is often one instruction.
6. `beside.ts` takes along what belongs to a word: the rule under it, colour behind it, and its link.
7. `contents.ts` writes the page. A form that is drawn in several places gets a copy for this one place, so no other place changes. The label for screen
   readers (`ActualText`) goes from a changed word, since it would say the old one.

## What is refused, and with which words

| When | The text |
| --- | --- |
| The font lacks a letter | `lineMissing`, which names it |
| No room | `lineLong`, and the part is underlined |
| The file does not say which letters these are, or the engine reads others than we do, or the page would look different beside the line | `lineFont` |
| Arabic, Hebrew and every script but Latin, Greek and Cyrillic | `lineScript` |
| Slanted or mirrored text. Text turned by quarters can be changed | `lineTurned` |
| A scan | `lineScan`, and there are no lines to open |
| The finished file is not as promised | `lineRefused`, and there is no file |

## Checks

- **While typing:** the page is written into the open file, read and drawn, and put back. The new text has to stand at its place, what stood beside it has
  to be there, and no pixel outside the line may differ. So nobody hears only at the end that a line cannot be changed. No copy of the file is made for it.
- **When saving:** the same again in the copy, and the pages before and after look as they did.
- **After saving** (D-181): the finished file is opened again. Each new line stands in it, no old one is left at its place, and unless pages have moved every one
  of these pages looks like the copy that was checked. If not, there is no file, only the reason. With moved pages the letters are compared, not the pixels.
- **The engine draws a page once.** While a page is open, loading it again gives the same one, with its new content. So the picture of "before" has to be taken
  before anything is written (`#lookOf`).

**A changed line is no redaction.** The result says when words that went can still be found, on which pages, or in the title, bookmarks, notes and fields, and names "Redact
PDF". It looks for words of at least four letters or digits, and never says that a word is gone from the file.

## In the save

First of all steps, since a line is found by its place in the file as it was opened: `edit-pdf.md`, "Saving". Lines of a deleted page are not
written, and with "Save some pages" neither are those of the others. A page that only has a changed line keeps everything else in the file, such as attachments and tags.

## How often it works

`node scripts/public-files/lines.ts`, about two minutes: run it after a change of `packages/pdf-core/src/lines`. "Not as promised" has to be 0. Of
110 public files, up to six pages each:

| | Lines | Can be changed | Letters not known | Other script |
| --- | --- | --- | --- | --- |
| 54 files in five languages | 27,079 | 99.9% | 0.1% | 0 |
| 56 public files, nine of them Arabic | 22,487 | 90.6% | 0.6% | 8.8% |

| Tried in them | Tries | Done | Letter missing | No room | Could not be checked |
| --- | --- | --- | --- | --- | --- |
| Another figure | 466 | 94.0% | 5.8% | 0.2% | 0 |
| Another letter | 694 | 98.1% | 0.7% | 0.9% | 0.3% |
| Another word of about the same length | 705 | 94.6% | 2.3% | 3.0% | 0.1% |
| A word more | 540 | 71.1% | 0.6% | 28.1% | 0.2% |
| A word less | 518 | 100% | 0 | 0 | 0 |
| All | 2,923 | 92.0% | 1.7% | 6.2% | 0.1% |

Every change that was offered passed the check of the finished file. The words come from the same page, so letters are missing more rarely here than in life.

**Letters and invoices refuse much more often.** `node scripts/public-files/lines.ts --made` makes such files as an office program writes them, with fonts that hold only the
letters of the page, and tries 120 changes that people make: a date, a sum, a name. **56 of them were
refused, all for a missing letter:** 32 of 60 in letters, 24 of 60 in invoices. A short letter
has few letters to write with. What would help is a font of ours for the letters that are missing, which is step 2 of the study.

## Memory and time

`node scripts/bench/tool-memory.ts edit-pdf-line <empty folder>`: 738 MB of the engine for 200 MB, with a line and a moved page, beside 729 for `edit-pdf`. Trying and
drawing a line makes no copy. Time: `pnpm bench:tools edit-pdf-line` for the save, and `node scripts/bench/type-lines.ts` for the answers
while somebody types. The page never waits for them, since they come from the worker.

Measured on 2027-01-01:

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 152 | 958 | 1207 |
| Firefox | 139 | 1010 | 1976 |
| WebKit | 244 | 1095 | 1266 |

The code is in a worker file of its own (`worker-lines.ts`), which only this tool loads. The reader is in it too.
