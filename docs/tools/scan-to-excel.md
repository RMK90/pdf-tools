# Tables in scans, and a scanned PDF to Excel

How tables are found on pages that were read from images, and the page `pdf-to-excel/scan`, for whoever changes them. Built in S44 and S45, on staging alone. It joins text recognition (`docs/tools/recognition.md`), the way of a scan to Word (`docs/tools/scan-to-word.md`) and PDF to Excel (`docs/tools/pdf-to-excel.md`).

| What | Where |
| --- | --- |
| The lines drawn on a page, from its picture | `apps/tool-frame/src/recognise/drawn-lines.ts` |
| Tables by these lines | `packages/reading/src/layout/scanned-tables.ts`, with `table-lines.ts` and `words-by-lines.ts` |
| Tables beside text, and what stands between columns that is no word | `scanned-columns.ts`, `words-by-lines.ts` and `leaders.ts` there |
| Misread signs | `misread-figures.ts` there |
| The language that fits better | `apps/tool-frame/src/scan/other-language.ts` |
| The Excel file of pages that were read | `toExcel(id, wish, recognised)`, `packages/pdf-core/src/xlsx/reading.ts` |
| The work of the page | `apps/tool-frame/src/excel/`, with `scan/read-first.ts`, which the way to Word uses too |
| Its sentences | `scans` of the variant `scan` in `packages/i18n/src/content/<locale>/pdf-to-excel.ts` |

## How a table is found

1. **Lines.** `readPage` looks for lines in the picture that it has read already, with even light. A line is a chain of dark pieces a tenth of an inch long. Three of four must be there, so a broken line counts. What lies in the words is a stroke of a letter and goes. This needs no other engine.
2. **Tables by lines.** Lines that belong together make a grid. Broken lines are joined, and sides that were never printed are closed. A word that reaches over a line is parted there, and the sign that a recogniser makes of a line, such as `|`, goes.
3. **Rows** come from the figures, because most printed tables have no line below each row. A name of two lines stays one row, with its figures beside the last line.
4. **In doubt there is no table.** One counts only with three rows of figures, or if a line is drawn around every cell. It is refused with two figures in many cells, with long text in more than one column (a newspaper, a gazette), with numbers that go on from box to box (a form), or with the same row twice.

What is not a table stays text, and the result names the page.

Drawn lines are also taken out of the share of print that was not read. Without that, a clean page with a table was called hard to read.

### Without lines

Where no lines are drawn, the rules for the words of any PDF look for a table (`free-tables.ts`). They were made for files with text and are not changed for scans. What stands in their way on a scan goes first, in `scannedTables.prepared`:

- **Strokes** (`|`) that stand below each other three times or more are a line that was too faint to be found. They are no words, and a number that has one at its end loses it.
- **Specks** that were read as a dash between two columns. A dash stays where a name stands above it, where lines are drawn beside it, or where no figure follows: there it says that there is nothing, or begins an item.
- **Dots that lead from a name to its figures**, also where they were read as `0000`, `00ER` or `ooiiii`. They go only where two figures follow, or a line that is drawn. A table of contents has one number behind its dots, and must not become a table.

Then `tablesInColumns` looks into each column of a page that has two columns of text. The rules for a whole page take the lines of text beside such a table for one of its columns. It counts only with four rows and three columns: names with one number are a table of contents too often.

## Misread signs

`Ql` is Q1 where two others in its column, or beside it in its row, are written alike (Q2, Q3) and none is Q1 already. In a column of numbers one `l`, `I` or `i` becomes 1 and one `O` becomes 0 (`4O7`), if the word has a digit, three of four others are numbers and all have as many decimals. Running text is never touched: only cells of at most three words are looked at, and only against cells like them. Two misread signs in one number stay, because then more is wrong: `ss72` was 55 722.

**The first of a row that goes on with 2 and 3 is 1**, whatever it was taken for (S46): `Qf Q2 Q3` and `QT Q2 Q3` begin with Q1. That also holds where the cells stand so close that they look like one, and where the recogniser made a line of each cell, which the rule above missed until then. If Q1 stands in the row already, or if Q3 does not follow, nothing is changed.

**An `S` is not made a 5.** On the real scans that was right once and wrong three times (`s53` was 853, `s96.074` was 896.074, `S67` was 86,7), and nobody sees such a number in a sheet, while everybody sees `s53`. B and Z never came up. With 1 and 0 alone, the rule changes two cells on 258 pages of real scans, both rightly by their pictures, and none on 131 pages of public files.

A number that is much larger than all others of its column, and not if it had a point where they have one, has probably lost it: `231%` among `12.5%` and `30.4%`. It stays as it was read, and its page is named among those to begin with.

## The language

With English alone, "März" is read as "Mérz", and nothing in the file shows it. `betterLanguage` counts common words of six languages, with the months and the heads of tables, also where their accents were misread. It names one only with four different words of it, three times as many as speak for the languages that were read, half as many again as for any third language, and in 8 of 100 words. Where the recogniser saw other letters on most pages, it says "another language". Otherwise nothing.

**Two languages on one page** (S46). A German table below an English one has too few words to speak for the whole page. So where nothing else was said, `languageOfPart` looks for the lines in a row of one page that speak most for another language. Of them it asks more: three lines, five different words, a quarter of all their words, and the same distance to the languages that were read and to any third. The sentence then speaks of a part of the pages (`partLanguage`, `ReadForWord.isPart`).

The result says it beside the check, with a button that lets the file go and leads to the choice of a second language. **Nothing is loaded by itself**, because a file is open. `ReadForWord.better` holds it and `WordScanMode.Better` shows it, so `pdf-to-word/scan` can say the same once its texts have `betterLanguage` and `otherLanguage`. `ocr` has a sentence and a button for other letters already, and would call the same function.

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
| Clean, before S44 | 7 of 25 | 3 | 895 of 1,793 | 3 |
| Clean, S44 | 14 of 25 | 7 | 1,077 of 1,793 | 2 |
| Clean, S45 | 14 of 25 | 7 | 1,080 of 1,793 | 3 |
| Poor, before S44 | 2 of 25 | 1 | 57 of 1,793 | 3 |
| Poor, S44 | 7 of 25 | 4 | 81 of 1,793 | 5 |
| Poor, S45 | 7 of 25 | 4 | 81 of 1,793 | 5 |

The third is a page of NASA with a table of 16 columns, which its own text does not show. No wrong table stands on a page without a table. Those on the poor pages are mostly tables that are there, with too many figures misread to count as found. 27 pages with form fields are counted by themselves: 0 of 5 tables found before and 1 after, with one wrong table after (a matrix of NIST FIPS 197).

**Paper that was scanned**: 174 pages of 34 files in seven languages, 42 tables. Claude counted them from the pictures (`scan-truth.ts`), and no person has checked that.

| | Found | With the right rows and columns | With the right columns | Rows with figures in those | Wrong tables |
| --- | --- | --- | --- | --- | --- |
| Clean, before S44 | 9 of 42 | 2 | 5 | 31 of 1,049 | 8 |
| Clean, S44 | 31 of 42 | 20 | 26 | 614 of 1,049 | 0 |
| Clean, S45 | 33 of 42 | 22 | 28 | 662 of 1,049 | 0 |
| Poor, before S44 | 5 of 42 | 0 | 1 | 3 of 1,049 | 2 |
| Poor, S44 | 28 of 42 | 20 | 24 | 564 of 1,049 | 0 |
| Poor, S45 | 28 of 42 | 20 | 25 | 590 of 1,049 | 0 |

The rules were made while looking at these same pages, so new scans do worse. **Pages kept aside** show by how much. They are other pages of the same files, and what came out of them was not looked at before the rules of S45 were done:

| 84 pages, 21 tables | Found | With the right rows and columns | With the right columns | Rows with figures in those | Wrong tables |
| --- | --- | --- | --- | --- | --- |
| Clean, S44 | 13 of 21 | 8 | 10 | 324 of 596 | 1 |
| Clean, S45 | 13 of 21 | 9 | 12 | 400 of 596 | 1 |
| Poor, S44 | 11 of 21 | 7 | 8 | 229 of 596 | 1 |
| Poor, S45 | 11 of 21 | 9 | 10 | 288 of 596 | 1 |

One thing was changed after that look, and only taken away: an `S` is no longer made a 5. The sets are `--set=real-aside` and `--set=public-aside`. They have been looked at now, so the next change of the rules needs new pages.

On the public files kept aside (206 pages, 76 tables by their own text) 29 were found before and after S45, with 9 and then 10 wholly right. 11 count as wrong, the same as before S45, 6 of them on pages without a table by their text. By their pictures five of those six are tables that the text of the file does not show. The sixth is wrong: **footnotes of a report of the IPCC became a table of four rows**. A page of a gazette (`dz-1968#2`) and a chart became one too. None of these three is mended. Poor, 17 were found and 7 wholly right, before and after, with 19 and then 21 wrong: the two new ones are tables that came out in a wrong shape. In that run `it-entrate-2003` could not be read when poor, since Tesseract did not come to an end on two of its pages, and it counts as without words. Since S46 such pages are read (`docs/tools/recognition.md`, "Pages full of noise"); these figures were not made again.

On the 13 pages of real scans that S41 looked at there are 4 tables: none was found before S44, and one after. S45 did not count these again.

### The language

`node scripts/public-files/scan-languages.ts <folder>` counts how often the sentence about another language is right, on real scans and on public files in seven languages. By file:

| Read as | Files | Right | Silent | Wrong |
| --- | --- | --- | --- | --- |
| Its own language | 71 | 71 | | 0 |
| English | 67 | 65 | 2 | 0 |
| Another language in Latin letters | 61 | 57 | 4 | 0 |
| Arabic | 56 | 30 | 26 | 0 |

"Right" in the first row means that nothing is said. Files of one page alone do worse: it spoke wrongly on 1 of 141 pages in their own language, and on 1 of 122 that were read as another. The limits were set on these same files.

The look at a part of a page (S46) is asked where these say nothing. In the same run it spoke on none of the 71 files and 141 pages in their own language, and nowhere wrongly. Where a page was read as another language it named the right one on two pages, and on one file. So it is quiet on pages of one language; that it finds a second one is shown by made pages alone, since none of these files has two.

**What the second language brings**: on 12 pages in five languages (Spanish, Portuguese, French, German, Italian), words with accents came out right 140 times of 566 with English alone, 520 with the language of the page as the second, 534 with it as the first of the two, and 558 with it alone. So it helps much, and not always: in a short German table "März" was still "Marz" with English before German, and right with German first. The order is that of `ScanLanguages`, which the public pages share, so it was left.

### For the owner

`node scripts/public-files/scan-table-sheet.ts <folder with readings> <folder to write in>` makes `tables.html` and `tables-pictures`: each table that came out of the 13 Arabic scans beside its cells, to mark as right or wrong, and the pages where one was not found. In S45 that was 9 tables and 5 such pages. It opens from disk, asks for nothing and gives the marks as a file. Never commit it.

`node scripts/spikes/ocr/lines-time.ts` times the look for lines, in half a minute.

## Limits

- **Without drawn lines** between the columns, many tables are still missed, and one of two columns beside text always is.
- **Lost points and signs.** `23,1 %` can be read as `231%`, and a minus can be lost. The first is pointed to, the second is not.
- **Money with points for thousands**, as in the Algerian gazettes, is often misread altogether: `6.000.000` came out as `68.000 .000`.
- **Two figures printed close together** are often one word to the recogniser, and stand in one cell: 59 of 3,804 cells with figures on the real scans.
- A chart with lines, or a matrix, can come out as a table.
- What was misread is wrong in Excel too, and nothing in the file shows it. ٠ to ٩ are misread more often.
- A page on its side is not read.

## Tests

`e2e/scan-to-excel.spec.ts` (`tablePdf` in `fixtures/scans.ts` makes the scan), `scanned-tables.test.ts`, `scanned-columns.test.ts` and `misread-figures.test.ts` in `packages/reading/test`, `scan/other-language.test.ts`, `drawn-lines.test.ts`, `excel/scans.test.ts`, and "pages that were read from their pictures" in `xlsx/reading.test.ts`.
