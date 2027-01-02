# Changing a line that is already in the file

A part of the tab "Text" of `edit-pdf`, on staging (S45). It is steps 1 and 2 of `docs/studies/edit-text.md`: one line at a time, in the font of the
file or, where that lacks a letter, in one of ours that looks like it (S46). In Latin, Greek and Cyrillic letters. The rest of the editor: `edit-pdf.md`.

Code: `packages/pdf-core/src/lines/`, `apps/tool-frame/src/editor/lines.ts`, `packages/ui/src/editor/line-*`. Proof: the tests beside the code,
the golden cases `change-lines-*`, `e2e/edit-pdf-line.spec.ts`, `e2e/edit-pdf-own-font.spec.ts`, `scripts/public-files/lines.ts`.

## What a person sees

- With "Text" open, a click on a line opens it with its words chosen. A click beside all lines begins a new text (D-241). While a tick, a cross, a dot or
  a date is to be placed, lines do not open, since such a mark often belongs onto a line.
- Pulling over a line selects its words, as beside it (`edit-pdf-reader.md`, "Text"). In the other tabs lines are not there to be opened, and everything
  on the page works as in a reader. **With "Text" open, a line lies over a link in it,** so a click there opens the line and not the link.
- **A finger goes through the lines** (`pointer: coarse`), so that one that is held on a word selects it, as in every other tab. A tap finds its line by
  the place, also on a link.
- The mouse shows which lines can be changed. A click on another one says why not.
- While somebody types, the engine tries each text. **Where the font lacks a letter, the whole line goes into a font of ours that looks like it.** The
  line above the page says so and names the letter, and the line as it will be stands right below the field, drawn by the engine. All of that is there before the line can
  close: somebody who goes on too fast finds it still open, and the next "Done" keeps it.
- Where no font of ours looks like it, the letters are marked and named, and so is the part that has no
  room. Such a line stays open and nothing can be saved, until its text fits or "Keep the old line" is pressed.
- Enter, a click elsewhere and "Done" keep the new words, Escape the old ones. One line is one step for undo.
- "Keep the old line" and "Done" stand in a dark bar below the line (`LineTools`), since people read what stands above it. Tab goes from the line into the
  bar and Shift+Tab back. The tool has no settings, so nothing stands over the pages.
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

## A font of ours

**Which fonts.** Twelve are inside the engine already (Nimbus: as wide as Arial, Times New Roman and Courier New) and cost nothing to load. Set to 82% of its width,
Nimbus Sans is also the nearest to Arial Narrow: nearer than Archivo Narrow, so no narrow font was added. Two families come as files, in four styles each: Carlito, as wide as Calibri, and Gelasio, as wide as
Georgia. `scripts/fonts/line-fonts.ts` cuts them down to the letters of the seven languages and of Latin, Greek and Cyrillic, and gives them another
name, since "Carlito" is reserved (`docs/THIRD_PARTY.md`). Noto Sans, which the tab "Text" writes with, is used too.

**Which one is near** (`near.ts`). Nothing is taken from the name of a font. The engine draws up to 40 letters that the page uses in the font of the file and in each of ours, 40 pixels
high. The size is fitted by how high the letters are, and the width by how far they go, each by at most 8% (10% for the width where the size
was fitted the other way). Then four things are compared:

| | Limit | What it keeps out |
| --- | --- | --- |
| The share of the ink at another place, all letters together | 0.15; 0.17 if every letter is as wide as in the other font | Garamond, Palatino, Century Gothic, Candara |
| How much ink there is | 0.85 to 1.18 | Calibri Light (1.32), Courier New (1.25: ours is visibly darker) |
| How wide the stems stand, which tells serifs | 0.8 to 1.25 | Cambria Bold beside Noto Sans Bold (0.64), which passes the first two |
| Letters known | at least 4 | Two fonts that are alike by chance |

The limits were set by looking. `node scripts/fonts/near.ts <fonts…> --out=<folder>` draws each font above its nearest of ours, and
`node scripts/public-files/own-font-pictures.ts` draws ten changed lines before and after. With the fonts of Windows on 2027-01-01:

| Offered | Apart | | Refused | Apart |
| --- | --- | --- | --- | --- |
| Courier New Bold, Arial Bold | 0.05, 0.06 | | Trebuchet, Lucida Sans | 0.16, 0.15 |
| Times New Roman, Arial, Arial Narrow | 0.07, 0.08, 0.08 | | Cambria Bold, for its serifs | 0.16 |
| Calibri, Segoe UI, Georgia | 0.12 | | Palatino Bold, Verdana Italic | 0.17 |
| Tahoma, Verdana | 0.14 | | Georgia Italic | 0.20 |
| The worst that is offered: Franklin Gothic Medium 0.15, Calibri Italic (same widths) 0.16 | | | Garamond, Cambria Italic | 0.23 |

Cambria stays refused: Caladea was made for it, but the version that is published now has other widths and is heavier. Aptos, the new font of Word, was not at hand and is not measured.

**What is written.** The whole line, with its spaces, so that no word stands out. A sign in a font that none of ours is like, such as a bullet, stays in its own if that lacks nothing. Letters keep how close they
stood. The font is put into the file once, with no more letters than are used (about 8 KB), and with the table that says which letter is which, so the line can be copied and searched.

**When it is loaded.** The eight files weigh 386 KB, 206 KB on the way. They are asked for when the tool is ready, so nothing waits for them, or with the
first file if somebody is faster than that. Nothing is asked for again once a file is there. If they did not come, the
tool has the fonts of the engine and Noto Sans, and a refused line says that the fonts were still loading (`ownFontEarly`). A change that was kept never changes
its font: it holds the names of the fonts that were shown, with their size and width (`inOurs`). The engine starts anew after a save that was cancelled or that failed, and can
have more fonts then. It writes the line in those very fonts, and if one is not there, it refuses the line. It never takes another one that is like it.

## What is refused, and with which words

| When | The text |
| --- | --- |
| The font lacks a letter, and no font of ours with that letter looks like it | `lineMissing`, which names it, and `ownFontEarly` if our fonts had not come |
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

| Tried in them | Tries | In the font of the file | In ours | Letter missing | No room | Could not be checked |
| --- | --- | --- | --- | --- | --- | --- |
| Another figure | 466 | 94.0% | 3.9% | 1.9% | 0.2% | 0 |
| Another letter | 694 | 98.1% | 0.3% | 0.4% | 0.9% | 0.3% |
| Another word of about the same length | 705 | 94.6% | 2.0% | 0.3% | 3.0% | 0.1% |
| A word more | 540 | 71.1% | 0.4% | 0.2% | 28.1% | 0.2% |
| A word less | 518 | 100% | 0 | 0 | 0 | 0 |
| All | 2,923 | 92.0% | 1.2% | 0.5% | 6.2% | 0.1% |

Every change that was offered passed the check of the finished file. The words come from the same page, so letters are missing more rarely here than in life.

**Letters and invoices** lack letters much more often. `node scripts/public-files/lines.ts --made` makes such files as an office program writes them, with fonts that hold only the
letters of the page, and tries 120 changes that people make: a date, a sum, a name. In S45, 64 of them went through. They are set in Noto Sans, which is one of ours, so that figure
flatters now. `--fonts=<usual .ttf>,<bold .ttf>` sets them in others, here in those of Windows:

| The file is set in | In its own font | In ours | Letter missing | No room | Together |
| --- | --- | --- | --- | --- | --- |
| Calibri, Georgia, Segoe UI | 64 | 56 | 0 | 0 | 120 |
| Arial, Times New Roman | 62 | 56 | 0 | 2 | 118 |
| Verdana, whose bold is refused. 6 lines run into the next column and are not there | 58 | 42 | 12 | 2 | 100 |
| Courier New, whose usual style is refused. 4 lines are not there | 56 | 16 | 36 | 8 | 72 |
| Garamond | 62 | 2 | 54 | 2 | 64 |

So with a font that is near one of ours, no change is refused for a letter any more.

## Memory and time

`node scripts/bench/tool-memory.ts edit-pdf-line <empty folder>`: 738 MB of the engine for 200 MB, with a line and a moved page, beside 729 for `edit-pdf`. With a
line that goes into a font of ours, `edit-pdf-own-font`, 736. Trying and drawing a line makes no copy. Time: `pnpm bench:tools edit-pdf-line edit-pdf-own-font` for the save, and `node scripts/bench/type-lines.ts` for the answers
while somebody types. The page never waits for them, since they come from the worker.

Measured on 2027-01-01:

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 152 | 958 | 1207 |
| Firefox | 139 | 1010 | 1976 |
| WebKit | 244 | 1095 | 1266 |

The code is in a worker file of its own (`worker-lines.ts`), which only this tool loads. The reader is in it too.
