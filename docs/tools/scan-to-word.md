# A scanned PDF to Word

How `pdf-to-word` makes a Word file of a scan, for whoever changes it. Built in S41, on staging only. It joins two tools that have documents of their own: text recognition (`docs/tools/recognition.md`) and PDF to Word (`docs/tools/pdf-to-word.md`).

| What | Where |
| --- | --- |
| Recognised words as letters with places | `packages/reading/src/layout/recognised.ts` |
| The Word file of pages that were read | `toWord(id, recognised)`, `packages/pdf-core/src/docx/from-pdf.ts` |
| The work: which pages, reading, writing, what the result says | `apps/tool-frame/src/scan/scan-to-word.ts` |
| Whether scans are read, and waiting for the language | `apps/tool-frame/src/scan/word.ts` (`ReadScans`) |
| What is seen | `packages/ui/src/word-scan.tsx`, with the contract in `word-scan-mode.ts` |
| Its sentences | `labels.scans` in `packages/i18n/src/content/<locale>/pdf-to-word.ts`. About the languages: `says` of `ocr` |

## Two ways in

- **A page of its own**, the variant `scan` with `readsScans`. The language is loaded with the page, as in `ocr`, and there is nothing to tick.
- **A choice above the file field on the page of the tool**, "My PDF is a scan". Without it nothing for reading is loaded. With it the languages appear, and the frame grows for them.

Whoever chooses a scan without the choice reads which pages are images, and that the choice comes first. A button there begins again: the file is let go, the choice is ticked, the language loads, and the focus is on the file field. The file has to be chosen once more, because **nothing is fetched while a file is open**. For the same reason a file waits for a language that is still on its way, also when the choice was taken back meanwhile (`ReadScans.settled`), and the choice is gone while there is a file.

A tool that goes on to `pdf-to-word` with its result shows it without the choice. Its code would have to be fetched while the file is there.

## From the file to the result

1. `textOnPages` says which pages have no text, or fewer than 100 signs on an image. Only these are read, several at a time. The bar counts them.
2. The words go through the rules for blocks (`docs/tools/pdf-to-blocks.md`) as letters with places, together with the pages that have text. There are no rules of their own for scans.
3. The Word file is written and checked. For a page that was read, the check holds the file against the words that were read, letter by letter. It says nothing about whether they were read right.

**Stopping** keeps the pages that were read, as in `ocr`. The others stay images in the Word file, and the result names them. The screen says so beside the button. While no page is read yet, the button is "Cancel".

## Words as letters

A recogniser gives a box for each word and one for its line, no letters and no size. `partsOfRecognised` makes them:

- The letters of a word share its box evenly. That is enough for the rules, which ask for lines, gaps and edges.
- The size of a line comes from the height of its ink and from which letters it has: a line of "nose" is lower than one of "dogs". Lines that are close to the size of the text are taken for text. The limits are written there.
- The order of a line and the spaces between its words are those of the recogniser (`asItWasRead`), and are not found again from places.
- A sign before two lines or more of a page that recognisers make of a dot, such as `*` or `°`, is a dot again (`withDots`).
- Words that lie over each other are moved apart. Otherwise equal letters at one place count as drawn twice, and one was lost: "1.801" became "1.81".

## Limits

- **Bold and italic are not known**, so a heading is found by its size alone. One in the size of the text is a paragraph.
- **Tables** come through the rules for tables without lines (`docs/tools/pdf-to-blocks.md`), at no cost, so few of them stay tables. The others are lines with tabs, and the result names their pages.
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
| Arabic, clean | 26 | 272 of 371 | 29 of 53, 16 | 28 of 59 | 0 of 1, 0 |
| Other languages, clean | 99 | 1,447 of 2,337 | 62 of 147, 57 | 440 of 637 | 7 of 24, 3 |
| Arabic, poor | 26 | 248 of 371 | 28 of 53, 28 | 31 of 59 | 0 of 1, 0 |
| Other languages, poor | 99 | 1,322 of 2,337 | 42 of 147, 160 | 445 of 637 | 3 of 24, 1 |

"Poor" is turned by 1.5 degrees, with ink that ran, grey paper and noise. There most headings that it names in other languages are none. No letter that was read is missing in the blocks, in any of the 250 pages. No page of the site quotes these numbers.

## Not on the public site

`publishedTools` leaves out a page with `readsScans` as long as no tool of the build reads scans. With it go the choice, its sentences (`frameTexts`) and the recogniser (`__SCANS__`). `scripts/deploy/check-build.ts` looks for them in the finished build and refuses it. To publish, take `stagingOnly` from the tool `ocr` and from the page `scan`.

On staging the page of the tool loads the code of the choice, two small scripts. No other tool loads anything of it, except `ocr`, which shares one of them.

## Tests

- `e2e/scan-to-word.spec.ts`: both ways in, with nothing fetched after the file, in Arabic and English, and the room above the file field in every language.
- `packages/reading/test/recognised-blocks.test.ts`, `scan-to-word.test.ts`, `word.test.ts`, and "pages that were read from their pictures" in `from-pdf.test.ts`.
- The golden cases `word-read-*`. They use what was recorded in `fixtures/recognised/`, so nothing is read. After a change of the recogniser: `node fixtures/recognised/make.ts report`.
- The scans are made by `reports` in `fixtures/scans.ts`: a title, headings, a list and two columns, in both scripts.
- `pnpm bench:tools pdf-to-word/scan` measures one page and twelve, in every browser.
