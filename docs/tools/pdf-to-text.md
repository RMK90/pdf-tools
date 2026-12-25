# Text out of a PDF, in the order in which it is read

How `pdf-to-text` works, and the package that `compare` and later tools share. Code: `packages/reading` (the rules, which know nothing of PDF files), `packages/pdf-core/src/text/letters.ts` (letters and their places, from the engine) and `read-text.ts`. Tests: `packages/reading/test/`.

## The way of a page

1. **Letters** with their place, size and direction. Text turned by any angle is turned back. Up to two degrees count as straight, for scans.
2. **Clusters:** marks go to their letter, both letters of one shape (lam-alef) stay together, and shapes (U+FB50 to U+FEFE) become letters.
3. **Lines** by the height of the baseline, and parts of a line where the gap is wide.
4. **Columns**, if both sides fill their width over three lines or more. Otherwise wide gaps are cells of a table, with tabs.
5. **Direction** of each line: that of the page, unless its own letters clearly say otherwise.
6. **Order:** what the bidirectional algorithm (UAX #9) did for the eye is undone, for words, numbers, dates, amounts, addresses, percent signs and brackets.
7. **Language:** fonts such as Arial, Tahoma and Times have one shape for ي and ی, ه and ھ, ك and ک, and most digits. A file then names the wrong one. Letters that only Persian or Urdu use speak for those, ة, إ, أ and the article for Arabic: line by line, and for the whole file where a line says too little.

## How right it is

Wrong letters and words in per cent, all from synthetic text. `evidence.test.ts` fails when a number gets worse.

| Set | Letters | Words | S21 |
| --- | --- | --- | --- |
| Files of our own tools, 14 documents | 0.8 | 1.4 | 0.8 / 1.4 |
| Printed by Chromium, the same | 0.9 | 1.8 | 0.9 / 1.8 |
| As old software writes | 1.0 | 5.9 | 1.0 / 5.9 |
| Unseen, the texts of S21 in four fonts | 0.3 | 1.4 | 1.6 / 8.0 |
| **Unseen, new texts of S22 in four fonts, first run** | **0.1** | **0.7** | |
| Persian and Urdu | 1.8 | 8.5 | |

- The new texts were written before the rules were. One rule was corrected after their first run (a line that starts with one Arabic letter before Latin words), and they now have no errors. So they are no longer unseen: the next change of the rules needs new ones.
- `fixtures/reading/capture.ts` prints the texts with Chromium and the fonts of Windows, and writes down only letters and places. CI needs neither.
- **No real file was ever read.** The test library is empty. That criterion of `SPECS.md` 11.2 stays open.

## Limits

The page of the tool names the first four.

- Scans have no text. Pages without text are named, and a file without any gives no file.
- Vowel marks: Chromium writes shadda with a vowel as a sign without a meaning. In files that draw a line from the left with its marks first, the engine finds the first mark at the end of the line above.
- A heading that is half in each language can come in the wrong order: the page does not say which half is first.
- Headers, footers, notes in the margin and merged cells are taken as they stand.
- Lines are not joined to paragraphs. Nothing on a page says reliably where one ends: short last lines, room between lines and indents all have exceptions, and a wrong join is harder to notice than a line break.

## The tool

- `.txt` as UTF-8 without a byte order mark. An empty line between pages, a tab between cells.
- The box shows up to 20,000 signs. Its height is fixed, since the height of the frame must not tell how long a text is.
- Copying uses the older command of browsers: the newer one needs a permission from the page around the frame.
- The rules are part of the worker of the engine, which is one file so that it can start again without a network. They add about 3 kB to it, compressed.

## Speed and memory

`pnpm bench:tools pdf-to-text`, work in ms, on the development computer:

| File | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| 10 MB, 50 pages | 171 | 153 | 198 |
| 100 MB, 200 pages | 689 | 596 | 807 |
| 2,000 pages | 3,119 | 4,492 | 3,232 |

The longest stall was 56 ms. The engine took 23 MB for a file of 200 MB, since it reads no pictures.
