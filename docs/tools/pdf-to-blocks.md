# The blocks of a PDF: headings, paragraphs, lists, tables and pictures

What the writer of a Word file needs from a PDF. The tool `pdf-to-word` uses it (`docs/tools/pdf-to-word.md`). The contract between the two is `packages/reading/src/blocks.ts`. The study before it: `docs/studies/pdf-to-word.md`.

Code: `packages/reading/src/layout/` (the rules, which know nothing of PDF files) and `packages/pdf-core/src/blocks/` (letters, lines, pictures and tags, from the engine). The engine calls it `documentBlocks`. Tests: `packages/reading/test/layout.test.ts`, `packages/pdf-core/src/blocks/blocks.test.ts` and the golden cases `blocks-*`.

## The way of a document

1. **Arabic fonts are repaired** as `repair-arabic` does it (`docs/tools/repair-arabic.md`), in a copy in memory. Nobody gets that copy.
2. **Each page is made upright**, if most of its text is turned.
3. **Tables** are looked for first, see below.
4. **Headers and footers:** a line in the upper or lower 12 per cent of a page that stands at the same place on one of the two pages before or after, whatever its numbers are. Text that is turned otherwise than the page, larger than 150 points or smaller than one is "margin". All of it goes to `leftOut`. A page that has nothing but such a line keeps it as its text.
5. **Tags or places.** The tags of the file are used where they hold every letter and digit of the page. Otherwise the places of the letters decide: columns as in `pdf-to-text`, then paragraphs by the room between lines, by indents and by lines that end early.
6. **Headings** are what the tags call so. Where a page has none, short text that is larger than most of the file, or bold, is a heading. The larger, the higher.
7. **Lists** by their label, also with Arabic digits and letters.
8. **A paragraph that goes on** from the page before is marked.
9. The order and the direction of the text are those of `pdf-to-text`.

## Tables

- A table is a table only with tags, or with lines around every cell. Shaded rows count as lines.
- Any other is paragraphs with tabs, one for each row, and the page has the note `table-as-text`.
- More than 4,000 cells are the net of a map or a chart, and no table.

## Pictures

- Each is drawn by itself, turned and cut as on the page, with every dot it has, up to 2,400 on the longer side.
- PNG if it has holes or at most 256 colours, otherwise JPEG at 92. The same picture is kept once.
- Left out: pictures under 12 points, and one that covers half of the page or more with over 20 letters on it.
- Charts that are drawn with lines are no pictures. Only their words come.

## No letter goes unsaid

Every letter of a page is in a block or in `leftOut`. `scripts/spikes/word/reader.ts` counts it with the letters as the engine gives them, on the 56 public files and the 4 made ones: 4,302 pages, 1,842 of them read by their tags.

| | |
| --- | --- |
| Letters | 9,576,481 |
| Missing | 18, on 6 pages |
| Too many | 143, on 27 pages of 5 files |
| Pages that break the contract (`blocksProblems`) | 0 |

- 14 of the 18 are drawn twice at the same place, in three Arabic files, and come once. The other 4 are signs over each other in the text layer of a NASA scan.
- Those that are too many are labels of charts and words drawn twice, a little further apart than the count takes for one.

## How right it is

`truth.json` was written by a model from pictures of the pages. **It is not yet checked by a person**: the page for that is made (S40). The nine paragraphs behind the words that are right are checked, but for three that wait for a second look.

The 20 files of the study, beside its prototype with tags first. The rules were made with these files, so this is the best case:

| | Ten Arabic: prototype | Now | Ten others: prototype | Now |
| --- | --- | --- | --- | --- |
| Beginnings of blocks | 130 of 138 | 134 | 121 of 128 | 127 |
| Too many | 14 | 3 | 10 | 7 |
| Order | 120 of 128 | 123 | 103 of 105 | 104 |
| Headings, and wrong ones | 22 of 30, 1 | 22, 1 | 24 of 33, 2 | **23, 3** |
| Items | 33 of 36 | 36 | 9 of 9 | 9 |
| Tables, and right ones | 1 of 1, 1 | 1, 1 | 8 of 8, 7 | **5, 5** |
| False tables | 0 | 0 | 1 | 0 |
| Right to left | 120 of 130 | 134 of 134 | | |

The two rows that are worse:

- **Tables.** The two of PLOS and the one of the consumer prices have no lines around their cells. They come as text with tabs, on purpose.
- **Headings.** "II. The Federation and the Länder" is a plain paragraph in the tags of the Basic Law, and its number makes it an item of a list. On the page of the consumer prices two more short bold lines are taken for headings.

**Pages that the rules had not seen** are the more honest numbers: four of every public file, `unseen.ts`. Do places alone say what the tags say? Tags are not always right, so this is agreement and not truth. The two columns do not have quite the same pages, since each reader used tags where it could:

| Pages without form fields | Prototype, 101 pages | Now, 105 pages |
| --- | --- | --- |
| Beginnings | 1,221 of 1,388 (88%) | 1,295 of 1,435 (90%) |
| Too many | 351 | 316 |
| Order | 1,184 of 1,293 (92%) | 1,233 of 1,335 (92%) |
| Headings, and wrong ones | 165 of 194, 102 | 165 of 193, 59 |
| Items | 330 of 403 (82%) | 341 of 416 (82%) |
| Tables, right ones, false ones | 21 of 37, 3, 32 | 20 of 41, 10, 5 |
| Right to left | 177 of 177 | 178 of 178 |
| Letters lost, all pages | 3,752 of 460,318 | 0 of 465,281 |

On 24 pages with form fields, places find 488 of 1,678 beginnings. **A form is not for this reader**, and its pages have the note `form`.

```
PDF_TOOLS_BLOCKS=<folder>
node scripts/spikes/word/reader.ts <folder>
node scripts/spikes/word/yardstick.ts --files
node scripts/spikes/word/unseen.ts --pages
```

The first writes the blocks of every file into the folder and counts letters, in a few minutes. The others read them from there. `PDF_TOOLS_FILES` names the folder that has `public-files/` and `spike-files/`. `node scripts/spikes/word/time-blocks.ts` measures how long it takes, in about a minute, with nothing else at work.

## Limits

- **Arabic printed by a browser in a font that draws its dots by themselves**, such as Noto Naskh Arabic, comes with signs for "unknown". Only the labels for copying name those letters, and the reader of blocks does not ask them yet. `pdf-to-text` does since S40, through `withLabels` (`docs/tools/pdf-to-text.md`).
- Without tags, half of the tables of unseen pages are not found as tables.
- A short bold line that is no heading is taken for one.
- A header that stands on one page only stays in the text. A title that is repeated at the top of the next page is taken for a header.
- The logo of a header stays, as a picture.
- A picture made of several layers comes as several pictures.
- The brackets ﴾ and ﴿ come as round ones.
- In an Arabic table, a cell that holds only a number with a percent sign gives it as it is seen, "%8" for "8%". Found by the count of numbers and signs of S40: 11 of 14 on our own Arabic pages, 14 of 14 on the English ones.
- 108 of 116,372 Arabic words of `cb4474ar` have fifteen letters or more, and most are several words without their spaces, a third of them on page 237.
- Notes at the foot of a page are paragraphs at its end.
