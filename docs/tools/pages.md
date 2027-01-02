# Page tools: what is kept and how

`split`, `extract-pages`, `delete-pages`, `reorder` and `rotate` all make their files the same way:
from a list of pages, each one a page of an open file with a turn to add. Reorder also turns and
deletes pages, so its list holds order, turns and deletions together. `merge` uses the same list,
with every page of every file in order, so everything in `docs/tools/merge.md` holds here too.

Code: `assemblePdf` in `packages/pdf-core/src/merge/index.ts`, called through `engine.assemble`.
Proof: `packages/pdf-core/src/assemble.test.ts` and the `pages-` cases of the golden suite, which
also run in every browser.

Pages that are only turned, in the editor, stay in their file: `engine.turn` (`packages/pdf-core/src/turn.ts`) changes their
`Rotate` entry in a copy, so nothing below is left out. The tool `rotate` still makes new pages.

## The rules

A page that is not in the list is "left out". Anything that only belongs to pages left out is left
out with them.

| Structure | What happens |
| --- | --- |
| Pages | Content, all boxes and resources, as in merge. They come in the order of the list. A page may come from any open file |
| Rotation | Added to the rotation the page has, through its `Rotate` entry. Nothing is drawn again, so nothing is lost |
| Bookmarks | A bookmark whose page is left out goes, and the bookmarks below it take its place. A bookmark that only groups others goes when none of them is left. The rest lead to the new place of their page, in their own order |
| Links | A link to a page left out goes. Other links inside the file lead to the new place of their page. Links out of the file stay |
| Named destinations | A name for a page left out goes, and so do links that use it. The others stay |
| Annotations | Travel with their page |
| Form fields | Travel with their page. A field with widgets on several pages keeps the widgets of the pages kept. A field with none left goes |
| Page labels | Each page keeps the label it had. Where kept pages stop following each other, a new range starts that counts on from the right number |
| Metadata | None, as in merge. No file name of the input is written into the result |

A link, bookmark or name whose target never existed in its file is not "left out": it stays as it
was, without a target, exactly as merge treats it.

## Splitting into parts

How a split looks and works is in `split.md`. Its plan (`packages/ui/src/split-parts.ts`) is a list of parts,
in every way to split. Each part is one file, and a page is in at most one part, so pages next to each other in
two parts always make two files. Undo and redo cover cuts, ways, parts, order, turns and deletions; choosing pages
and making a part active are not steps.

**By file size** (`packages/pdf-core/src/parts-by-size.ts`). A megabyte is 1,000,000 bytes, as in the
compress tools. Pages share fonts and pictures, so sizes cannot be added up: the engine saves trial
files and searches for the last page that still fits, starting from a guess by the part before. Each
file gets as many pages as fit, with 1 KB to spare for what a password adds. A page that is too large
alone becomes a file of its own, and the tool says how many there are. Changing the parts by hand
afterwards may exceed the limit again.

## The keys in the grid

Delete, the turns and the moves act on the page that has the focus, whatever put it there: a key, a click or the program itself
(`onFocusIn` and the position of the key in `page-grid.tsx`). If it is one of several chosen pages, all of them go. If it is not
chosen, it goes alone, and the chosen ones stay. Undo leaves the focus on the page where it was, also when that page moves to another row.
A page that stays in the grid, marked as deleted, is read out with its number, not as a count.
Proof: `e2e/reorder.spec.ts`, and `e2e/edit-pdf-panels.spec.ts` for the small pages of the editor.

## Names of the results

Made in the tool frame from the name of the chosen file and what was done, for example
`report-pages-1-3.pdf` or `report-rotated.pdf`. The parts of a split are numbered:
`report-part-1.pdf`, padded to the number of parts (`report-part-0042.pdf` of 2,000), so that they
sort in order (D-044). Names are never written into the files.

## Passwords

A result made from a file that needed a password to open is saved with AES-256 encryption and the
same password as user and owner password, with no limits set (D-043). A file that opens without a
password gives a result without one, whatever limits its author set (D-030). The password reaches
the engine only, and is never kept in the state of the tool.

## Not kept

The same as for merge: attachments, document scripts, the structure tree for screen readers, and the
validity of signatures.
