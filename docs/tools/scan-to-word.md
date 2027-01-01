# A scanned PDF to Word

How `pdf-to-word` makes a Word file of a scan, for whoever changes it. Built in S41, public since S43. It joins two tools that have documents of their own: text recognition (`docs/tools/recognition.md`) and PDF to Word (`docs/tools/pdf-to-word.md`).

| What | Where |
| --- | --- |
| Recognised words as letters with places | `packages/reading/src/layout/recognised.ts` |
| The Word file of pages that were read | `toWord(id, recognised)`, `packages/pdf-core/src/docx/from-pdf.ts` |
| The work: which pages, reading, writing, what the result says | `apps/tool-frame/src/scan/scan-to-word.ts`, with `read-first.ts` |
| Whether scans are read, and waiting for the language | `apps/tool-frame/src/scan/word.ts` (`ReadScans`) |
| What is seen | `packages/ui/src/word-scan.tsx`, with the contract in `word-scan-mode.ts` |
| Its sentences | `labels.scans` in `packages/i18n/src/content/<locale>/pdf-to-word.ts`. About the languages: `says` of `ocr` |

A scan always gives the text alone. The choice "Keep the layout" (S42, `docs/tools/pdf-to-word.md`) goes away when scans are read, and a line says so.

## Two ways in

- **A page of its own**, the variant `scan` with `readsScans`. The language is loaded with the page, as in `ocr`, and there is nothing to tick.
- **A choice above the file field on the page of the tool**, "My PDF is a scan". Without it nothing for reading is loaded. With it the languages appear, and the frame grows for them.

Whoever chooses a scan without the choice reads which pages are images, and that the choice comes first. A button there begins again: the file is let go, the choice is ticked, the language loads, and the focus is on the file field. The file has to be chosen once more, because **nothing is fetched while a file is open**. For the same reason a file waits for a language that is still on its way, also when the choice was taken back meanwhile (`ReadScans.settled`), and the choice is gone while there is a file.

A tool that goes on to `pdf-to-word` with its result shows it without the choice. Its code would have to be fetched while the file is there.

## From the file to the result

1. `textOnPages` says which pages have no text, or fewer than 100 signs on an image. Only these are read, several at a time. The bar counts them.
2. The words go through the rules for blocks (`docs/tools/pdf-to-blocks.md`) as letters with places, together with the pages that have text. There are no rules of their own for scans, except for tables with drawn lines, on staging (`docs/tools/scan-to-excel.md`).
3. The Word file is written and checked. For a page that was read, the check holds the file against the words that were read, letter by letter. It says nothing about whether they were read right.

**Stopping** keeps the pages that were read, as in `ocr`. The others stay images in the Word file, and the result names them. The screen says so beside the button. While no page is read yet, the button is "Cancel". A page too full of specks to be read stays an image too, and has a line of its own in the result (`recognition.md`, "Pages full of noise").

## Words as letters

A recogniser gives a box for each word and one for its line, no letters and no size. `partsOfRecognised` makes them:

- The letters of a word share its box evenly. That is enough for the rules, which ask for lines, gaps and edges.
- The size of a line comes from the height of its ink and from which letters it has: a line of "nose" is lower than one of "dogs". There are three kinds of lines: the text, what is much smaller, and what is surely a heading (below). All else is as large as the text.
- The order of a line and the spaces between its words are those of the recogniser (`asItWasRead`), and are not found again from places.
- A sign before two lines or more of a page that recognisers make of a dot, such as `*` or `°`, is a dot again (`withDots`).
- Words that lie over each other are moved apart. Otherwise equal letters at one place count as drawn twice, and one was lost: "1.801" became "1.81".

## Headings, only when sure

A wrong heading is large, bold and in the navigation of Word, and harder to mend than a heading that came as a paragraph. Most wrong ones were lines out of the middle of a paragraph: the ink of a poor scan is higher in one line than in the next, or a page is in larger print than the rest of the file. Others were noise, running headers and letters over figures. So `headingsOf` in `read-headings.ts` asks for all of these, for text that was read alone:

- clearly larger than the text of its page and of the file, in three of four words too
- room above it, at most three lines, and no small letter at its beginning
- a word of three letters, and no word that the recogniser is quite unsure of
- a page that was read well (`UNREAD_LIMIT`) and whose lines have nearly one size

What fails one of them is as large as the text, and so a paragraph. The rule for pages with text of their own is another one, and knows nothing of this.

## Limits

- **Bold and italic are not known**, so a heading is found by its size alone. One in the size of the text is a paragraph, and so are many others: the rule above misses more than it finds. A page that was read badly has none.
- **Tables** come through the rules for tables without lines (`docs/tools/pdf-to-blocks.md`), at no cost, so few of them stay tables. The others are lines with tabs, and the result names their pages. A build with the page for scans of `pdf-to-excel` also finds them by the lines that are drawn on the paper: on staging since S44, `docs/tools/scan-to-excel.md`, with the figures before and after.
- **Images inside a scan are not found**, and the image of a page that was read is not in the Word file.
- An item whose number was read without its dot is a paragraph.
- Words that stand at the same place on several pages are left out as headers, as in every file.
- A page that lies on its side is not read. It is named as hard to read, and stays an image.

## How well it finds the structure

`scripts/spikes/word/scans.ts` draws pages of the public files, reads them, and holds the blocks against those that the tool finds in the text of the same pages. That is agreement, not truth: the text of these pages is read by the same rules, and nobody has checked it.

```
PDF_TOOLS_FILES=<main> node scripts/spikes/word/scans.ts <folder> [--poor] [--pages]
```

It keeps what was read in the folder, so that a second run takes seconds. S41, three pages from the middle of each file:

| | Pages | Blocks found | Headings found, and wrong | Items found | Tables found, with the right cells |
| --- | --- | --- | --- | --- | --- |
| Arabic, clean | 26 | 271 of 371 | 20 of 53, 3 | 28 of 59 | 0 of 1, 0 |
| Other languages, clean | 99 | 1,444 of 2,337 | 40 of 147, 6 | 440 of 637 | 7 of 24, 3 |
| Arabic, poor | 26 | 246 of 371 | 2 of 53, 5 | 31 of 59 | 0 of 1, 0 |
| Other languages, poor | 99 | 1,321 of 2,337 | 25 of 147, 10 | 452 of 637 | 3 of 24, 1 |

The causes were looked for in all files. The limits were chosen on every other file, and judged once on the rest. Headings found, and wrong:

| | Chosen on | Judged on | Before the rule, all files |
| --- | --- | --- | --- |
| Arabic, clean | 7 of 13, 2 | 13 of 40, 1 | 29 of 53, 16 |
| Other languages, clean | 29 of 75, 5 | 11 of 72, 1 | 62 of 147, 57 |
| Arabic, poor | 2 of 13, 2 | 0 of 40, 3 | 28 of 53, 28 |
| Other languages, poor | 14 of 75, 4 | 11 of 72, 6 | 42 of 147, 160 |

On poor Arabic pages the rule names more wrong headings than right ones, though few of either. 23 of the 28 right ones before stood in one file, whose pages were read badly and so have no headings now. How sure the recogniser is does not tell a poor Arabic page from a clean one, so these pages cannot be left out by that.

"Poor" is turned by 1.5 degrees, with ink that ran, grey paper and noise. No letter that was read is missing in the blocks, in any of the 250 pages. No page of the site quotes these numbers.

## Only in a build that reads scans

`publishedTools` leaves out a page with `readsScans` as long as no tool of the build reads scans. With it go the choice, its sentences (`frameTexts`) and the recogniser (`__SCANS__`). `scripts/deploy/check-build.ts` looks for them in the finished build and refuses it. So if `ocr` ever waits on staging again (`stagingOnly`), all of this goes with it.

The page of the tool loads the code of the choice, two small scripts. No other tool loads anything of it, except `ocr`, which shares one of them.

## Tests

- `e2e/scan-to-word.spec.ts`: both ways in, with nothing fetched after the file, in Arabic and English, and the room above the file field in every language.
- `packages/reading/test/recognised-blocks.test.ts`, `scan-to-word.test.ts`, `word.test.ts`, and "pages that were read from their pictures" in `from-pdf.test.ts`.
- The golden cases `word-read-*`. They use what was recorded in `fixtures/recognised/`, so nothing is read. After a change of the recogniser: `node fixtures/recognised/make.ts report`.
- The scans are made by `reports` in `fixtures/scans.ts`: a title, headings, a list and two columns, in both scripts.
- `pnpm bench:tools pdf-to-word/scan` measures one page and twelve, in every browser.
