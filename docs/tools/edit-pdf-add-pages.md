# Pages from elsewhere, and pages as a file of their own

In the tab "Pages" of `edit-pdf`, on staging with it. Code: `packages/ui/src/editor/add-pages.tsx`, `chosen-pages.ts` and
`pages-tab.tsx`, `apps/tool-frame/src/editor/added-pages.ts`, `added-fields.ts`, `blank-page.ts` and `save.ts`. Proof:
`added-pages.test.ts`, `save-added.test.ts`, `blank-page.test.ts` and `chosen-pages.test.ts` beside the code, and
`e2e/edit-pdf-add-pages.spec.ts`.

## Adding pages

- "Add pages" opens a line with the place (before or after the open page, after at first) and what to add: an empty page, or
  PDFs and images, several at a time. All of one choice are one step for undo, and the first new page is open then.
- **An empty page** has the size of the page beside it, the way that one is turned now.
- **An image** becomes a page with what `images-to-pdf` begins with: upright as the photo says, and without the data of the camera,
  such as the place. The same code makes it and checks the result (`pdfOfPictures`).
- **A PDF with a password** asks for it in that line, or is left out. Until then the main button waits and says so. The
  password goes to the engine's list in the workspace, as for every file, and never into the state.
- **A file that cannot be opened** is named with the reason, and the others are added.
- The limit is that of `merge`: 500 MB for all files together with the open one, and none for their number. Above it nothing is
  added, and a line says so. A file counts until its pages cannot come back.

## A page keeps its number

An added page gets the next number in `pages.shapes`, and keeps it for good. `pages.own` says how many pages the opened file has, so
a page with that number or a higher one came from elsewhere. Undo takes it out of `pages.items` alone, and redo puts it back, with no need for the
file again. So everything that lies on pages works on an added one with no change.

`PagesFromElsewhere` knows which file a number belongs to. A file stays open in the engine for as long as undo or redo can bring one
of its pages back. Then it is closed. Files are read from their Blob, never copied into memory as a whole.

**A new part of the editor** that has page numbers in its input for the save needs a line in `sourcesOf` (`save.ts`), which gives each
file its own part of the work with its own numbers.

## Fields

- Fields of an added PDF can be filled in like those of the file. Their keys begin with the key of the added file (`added-fields.ts`), since
  two files have the same ones.
- In the saved file, a name that is already used gets a number, `name_2`, as in `merge`. Both keep their answers.
- "Make answers permanent" is for all files.

## Saving

Each file whose pages are kept gets its own answers and things on its pages, in a copy of its own (`edit-pdf.md`, "Saving"). Then
one new document is made of the pages of all of them. Bookmarks, links and page labels come along as in `merge`. Attachments, title,
author and tags are lost, as with a moved page. The password is that of the opened file, never that of an added one.

If somebody added pages, wrote on them and took them back, the file is saved as it is.

## Some pages as a file

"Save some pages" opens a field for ranges and puts a box in the corner of every small page. A click on the box chooses, and a click
on the page still opens it. With the keys, Tab goes from the small page to its box, and Space ticks it.

- Choosing is no step for undo. A page stays chosen wherever it moves, and the field shows its present place.
- **What the file holds:** the chosen pages in their present order, turned as they are, with everything that was put on them, and nothing of the
  others. It is made anew, also of all pages, so it loses what a moved page loses. It has the password of the opened file.
- Its name is `report-page-3.pdf` or `report-pages-2-4.pdf` by the present places, and `report-extracted.pdf` for pages that
  do not follow each other.
- The work in the editor stays, for the whole file or another choice.

## Speed and memory

`pnpm bench:tools edit-pdf-add`: 40 pages of a second file with 20 MB, and a mark in each file.

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 189 | 695 | 570 |
| Firefox | 212 | 834 | 1068 |
| WebKit | 296 | 834 | 616 |

Engine memory for 200 MB: 754 MB. Longest stall: 53 ms. Measured on 2027-01-01.

Memory of the engine for a file of 200 MB with those pages, `node scripts/bench/tool-memory.ts edit-pdf-add <empty folder>`: **754 MB**
(S45), against 729 for `edit-pdf` alone. Five documents are open then: both files, a copy of each with its mark, and the new one. As in
the editor without added pages, the peak comes when the new document is written.
