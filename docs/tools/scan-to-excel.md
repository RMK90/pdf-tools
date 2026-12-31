# Tables in scans, and a scanned PDF to Excel

How tables are found on pages that were read from images, and the page `pdf-to-excel/scan`, for whoever changes them. Built in S44, on staging alone. It joins text recognition (`docs/tools/recognition.md`), the way of a scan to Word (`docs/tools/scan-to-word.md`) and PDF to Excel (`docs/tools/pdf-to-excel.md`).

| What | Where |
| --- | --- |
| The lines drawn on a page, from its picture | `apps/tool-frame/src/recognise/drawn-lines.ts` |
| Tables by these lines | `packages/reading/src/layout/scanned-tables.ts`, with `table-lines.ts` and `words-by-lines.ts` |
| The Excel file of pages that were read | `toExcel(id, wish, recognised)`, `packages/pdf-core/src/xlsx/reading.ts` |
| The work of the page | `apps/tool-frame/src/excel/`, with `scan/read-first.ts`, which the way to Word uses too |
| Its sentences | `scans` of the variant `scan` in `packages/i18n/src/content/<locale>/pdf-to-excel.ts` |

## How a table is found

1. **Lines.** `readPage` looks for lines in the picture that it has read already, with even light. A line is a chain of dark pieces a tenth of an inch long. Three of four must be there, so a broken line counts. What lies in the words is a stroke of a letter and goes. This needs no other engine.
2. **Tables by lines.** Lines that belong together make a grid. Broken lines are joined, and sides that were never printed are closed. A word that reaches over a line is parted there, and the sign that a recogniser makes of a line, such as `|`, goes.
3. **Rows** come from the figures, because most printed tables have no line below each row. A name of two lines stays one row, with its figures beside the last line.
4. **In doubt there is no table.** One counts only with three rows of figures, or if a line is drawn around every cell. It is refused with two figures in many cells, with long text in more than one column (a newspaper, a gazette), with numbers that go on from box to box (a form), or with the same row twice.

Where no lines are drawn, the rules for tables without lines go on as before. What is not a table stays text, and the result names the page as it did.

Drawn lines are also taken out of the share of print that was not read. Without that, a clean page with a table was called hard to read.

## The page

The variant `scan` of `pdf-to-excel` has `readsScans: 'here'`: this page alone reads scans, and the page of the tool offers no choice for it. English and Arabic (`only`).

- The language is loaded with the page. Then a file, and one button. Nothing is fetched once a file is there.
- What was read is kept while the file is open, so whole pages after the tables do not read it again.
- The result says that **every number must be checked against the scan**. It names the pages with a number that the recogniser was very unsure of (`doubtful`, below 0.3). That is where to begin, and no more: of the numbers it is sure of some are wrong too. In the made Arabic scan of the tests, 1118.40 is misread and is not among them.
- The check of the file compares the cells with what was read. It cannot see a misread number, and the page says so.

## Only on staging

`stagingOnly` on the variant keeps all of it out of the public build: the page, its sentences, the look for lines (`__SCAN_TABLES__`) and the finder (`moreScans`). `check-build.ts` refuses a public build that holds a sentence of the page or the code of the finder.

**To turn it on**, take `stagingOnly` off the variant in `packages/tools/src/text.ts` and change `published.test.ts`. Then `pdf-to-word` finds these tables in scans too, since both read them alike. Before that:

- the questions about scans on the pages `pdf-to-excel` and `pdf-to-word/scan` should be read again. They tell people to run `ocr` first, and that tables only sometimes stay tables
- the other five languages need the texts, or stay without the page (`only`)

## How well it works

```
PDF_TOOLS_FILES=<main> node scripts/public-files/scan-tables.ts <folder> [--set=real] [--poor] [--before] [--pages]
```

It keeps what was read in the folder. `--before` leaves the finder out. No page of the site quotes these figures.

**Public files, drawn as scans** (three pages of each; the same as in `docs/tools/scan-to-word.md`). Their own text says which tables are there, which is agreement and not truth. 131 pages, with 24 tables and an Arabic one:

| | Found | With the right rows and columns | Right cells | Wrong tables |
| --- | --- | --- | --- | --- |
| Clean, before | 7 of 25 | 3 | 895 of 1,793 | 3 |
| Clean, after | 14 of 25 | 7 | 1,077 of 1,793 | 2 |
| Poor, before | 2 of 25 | 1 | 57 of 1,793 | 3 |
| Poor, after | 7 of 25 | 4 | 81 of 1,793 | 5 |

No wrong table stands on a page without a table, before or after. Those on the poor pages are mostly tables that are there, with too many figures misread to count as found. 27 pages with form fields are counted by themselves: 0 of 5 tables found before and 1 after, with one wrong table after (a matrix of NIST FIPS 197).

**Paper that was scanned**: 174 pages of 34 files in seven languages, 42 tables. Claude counted them from the pictures (`scan-truth.ts`), and no person has checked that.

| | Found | With the right rows and columns | With the right columns | Rows with figures in those | Wrong tables |
| --- | --- | --- | --- | --- | --- |
| Clean, before | 9 of 42 | 2 | 5 | 31 of 1,049 | 8 |
| Clean, after | 31 of 42 | 20 | 26 | 614 of 1,049 | 0 |
| Poor, before | 5 of 42 | 0 | 1 | 3 of 1,049 | 2 |
| Poor, after | 28 of 42 | 20 | 24 | 564 of 1,049 | 0 |

The rules were made while looking at these same pages, and there is no other set to judge them on. New scans will do worse.

On the 13 pages of real scans that S41 looked at there are 4 tables: none was found before, and one after.

`node scripts/spikes/ocr/lines-time.ts` times the look for lines, in half a minute.

## Limits

- **Without drawn lines** between the columns, most tables are still missed.
- **Two figures printed close together** are often one word to the recogniser, and stand in one cell: 72 of 3,599 cells with figures on the real scans.
- A chart with lines, or a matrix, can come out as a table.
- What was misread is wrong in Excel too, and nothing in the file shows it. ٠ to ٩ are misread more often.
- A page on its side is not read.

## Tests

`e2e/scan-to-excel.spec.ts` (`tablePdf` in `fixtures/scans.ts` makes the scan), `packages/reading/test/scanned-tables.test.ts`, `drawn-lines.test.ts`, `excel/scans.test.ts`, and "pages that were read from their pictures" in `xlsx/reading.test.ts`.
