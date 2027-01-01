# PDF to Excel

How `pdf-to-excel` works, for whoever changes it. Built in S41, public in seven languages since S42. The view is `packages/ui/src/excel.tsx`, the work `packages/pdf-core/src/xlsx/`. The tables are found by the reader of blocks (`docs/tools/pdf-to-blocks.md`), whose rules this tool does not change.

It takes the tables it finds. It says on which pages it found some, and where it saw something that it could not take. It never says that it finds all of them.

Scans have a page of their own, on staging since S44: `docs/tools/scan-to-excel.md`. This page does not read them, and leads to `ocr`.

## Before the button

`lookForTables` goes through the pages by itself, a quarter of a second at a time, so that the page in view is drawn in between. The first step waits for that page, half a second at most, since it begins with the repair of Arabic fonts and that can take seconds. What was read is kept in the worker, so the work after the button does not read the pages again.

| What is said | When | The way out |
| --- | --- | --- |
| Tables were found here | a page has a table of at least two rows, two columns and three cells with text | |
| This looked like a table, but couldn't be read as one | the reader noted `table-as-text` | whole pages |
| Text inside images, form fields, letters without a name | as in `docs/tools/pdf-to-word.md` | `ocr`, `flatten`, none |

- One choice is in view, **What to convert**: "Tables", which is chosen, or "Whole pages".
- Under "More options", for tables alone: a sheet for each table, or everything on one sheet.
- The way to `ocr`, and its sentence (`scans` in the labels), are only in a build with that tool. `check-build.ts` refuses a public build with the sentence.
- **A file without a table gives no empty file.** Once all pages were looked at, the button waits, and the view offers the whole pages with one click. Work that begins before the end of the look says the same as its answer.
- With "Whole pages", what looked like a table is not named, because its words are in the file.
- The result names the pages that differ, the pages where the rest of the file decided what a number is, and again what is not in the file. Under the pages with something like a table stands the button for whole pages.

## The sheets

- One sheet for each table, named by its page in the language of the site: "Page 3", "Page 3 (2)". At most 31 signs, without `[ ] : * ? / \`.
- Cells over several rows or columns are merged. Rows of the head are bold and stay in view, up to eight. Widths follow the text, within limits.
- A table that runs from the right gives a sheet from the right (`rightToLeft`). Its first column, A, is the right one.
- **Everything on one sheet:** one table below the other in the order of the file, each under the name that its sheet would have, with an empty row between them. The sheet is from the right if most of its tables are. No row stays in view.
- **Whole pages:** a sheet for each page with text, a row for each line. A line is cut into cells at its tabs and wide gaps, and cells that stand under each other share a column. A page is from the right when most of its lines are.
- A table with more than 1,048,576 rows or 16,384 columns goes on in another sheet. A text over 32,767 signs is cut. Control signs that XML does not allow are left out.
- Not kept: colours, fonts, borders, pictures, formulas, headings around a table.

## Numbers and dates

`write/values.ts`. A wrong number is worse than a text, so a cell becomes a number only when nothing else is possible, or when its column or its table decides.

| On the page | In the file |
| --- | --- |
| `1,234.50`, `1.234,50`, `1 234,50`, `1'234.50`, `١٬٢٣٤٫٥٠`, `۱٬۲۳۴٫۵` | a number. Excel shows 0 to 9, also for ٠ to ٩ |
| `1,234`, `1.234` | open. The other numbers of the column decide, or else those of the table: by a number whose signs are clear, or because "567" stands there and never "1234". If neither says anything, the whole file does (owner, S42): only if every column of the file that is clear says the same. The result names those pages. If they say two things, it stays text |
| `٤٦٣٬٧` | 463.7. Some write the Arabic sign for thousands before decimals. In such a table `١٬٢٣٤` stays text |
| `12.5%`, `٪١٢٫٥` | 0.125, shown as a percentage. One with one or two decimals, and a number with two kinds of signs (`1.234,50`), can be read in one way only, so it is a number also in a column that writes the other way |
| `$1,234.56`, `5 €`, `R$ 1.234,56`, `CHF 1'234.50`, `12 EUR` | a number, with the sign or the name of the currency in its format |
| `451 000` | a number where another cell of its column or table shows that spaces part thousands. A column of telephone numbers stays text |
| `-5`, `−5`, `–5`, `- 5`, `— 5`, `5.2-` | negative. With a space behind the minus only where others of the column have a sign so too. A whole number with the minus behind it only if another in its column has it so and decimals |
| `(1,234)`, `(150.25)` | negative in a column of numbers where fewer are in brackets than are not, no number of the table has a minus but for shares in other columns (`-2.0 %`), and the brackets have as many decimals as the others. Otherwise text: a standard error, or the number of a column. So whole numbers without thousands or money stay text, and so do rows without a name, a name that stands twice, and a name that says error |
| `0071`, more than 15 digits, more than 9 without a sign for thousands, a column of long numbers of one length | text: codes and telephone numbers |
| `1/2`, `2024-2025`, `4.1.3.1`, `<0.1`, `0.07***`, a number with a smaller one of a note behind or before it | text. Digits of two sizes alone are no reason: `176,9` whose last digits are smaller can hold no note |
| Two kinds of digits in one cell | text |
| `2026-12-30`, `30.12.2026` | a date |
| `15 Jan 2026`, `15. März 2026`, `Jan 15, 2026` | a date since S46, shown with the name of the month in the language of the page. Names and short forms of six languages are in `write/months.ts`, Arabic ones are not. Without a day or with two digits for the year it stays text |
| `03/04/2026` | text, unless another date of its column or table can be read in one way only |
| Names of columns | text, also years. A first row of which most cells are numbers with signs is none, however bold it is: a table that goes on from the page before has no head |

The value holds every digit that the page has. The format shows as many decimals as the page.

**No text becomes a formula.** Each text is in the table of texts of the file, and the cell holds its number there. One that begins with `=`, `+`, `-` or `@` also has the mark `quotePrefix`, so it stays text when somebody edits it.

## The writer and the check

`xlsx/write/` and `xlsx/read/` never import each other. The ZIP writer is that of the Word files (`docx/write/zip.ts`). The reader shares `docx/read/unzip.ts` and `tags.ts` with the check of Word files.

`checkXlsx` opens the finished file and holds it against three things:

1. **Every cell against the tables that were found**: its place, its text, or the digits, the sign and the percent of its number as it is shown.
2. **Every number against the page itself**, by the places of its digits, from the left. This finds a number that the reader turned round in an Arabic line.
3. **Rows and texts of each table against the page**, by the places of its letters and its lines (`docx/read/tables.ts`, S42): a row right above or below the table that no cell has, a text inside it that no cell has, and two rows in one. How it decides: `docs/tools/docx.md`, "The check".

A number that does not stand on its page becomes text, the file is written again, and the page is named all the same. In whole pages, letters that are missing count too.

**The name of a month** is held against the page too (S46). A program shows "January" or "Jan" in its own way, so the check looks on the page for the same month between the same day and year. The letters there have no spaces between them, so the month can hang on the word before it. Where a page has the date twice, the one that no cell with text holds is taken.

What the check does not see: a table that was not found, a cell in the wrong column, a sign that was read as thousands and is not.

## Loaded apart

`apps/tool-frame/src/excel/index.ts` holds the work of the frame, the view and its sentences. `main.ts` loads it for this page alone. `__EXCEL__` in `vite.config.ts` leaves it, and the part of `worker-text` that writes these files, out of a build without the tool. So a build without the tool has none of it (D-114). `lookAhead` in `workspace.ts` is what such a tool brings to look through a file before its button.

## Limits

- **Tables without lines** are found where the file has tags, or where they have three rows of figures (`docs/tools/pdf-to-blocks.md`, "Tables"). A table of words without lines is named as "looked like a table" at best. A page with fields gets no tables by their places.
- **A chart with a grid of lines** can be read as a table (EIA outlook, ECB report p. 125). The page says so.
- **A table can come apart.** On p. 17 of WHO EB144/5, table 3 has lost the first row of its head, and table 4 became two sheets, its head and its rows. In that head, "٢٠١٦" stands in two cells. Nothing names it, since every cell is as the reader found it.
- **Numbers of notes in the size of the text**: "2019" with a note 4 before it is "42019". The check catches it where the places show it.
- **Dates such as 03/04/2026** are decided by their column or table alone, never by the file.
- An Excel file has no password, also when the PDF needed one to open. The page says so.

## Words

A test holds what the texts never say, in every language: all tables, exact, accurate, without errors (`packages/i18n/src/content/pdf-to-excel.test.ts`). The first answer says what the tool does not take. "Excel" names the format, and no text speaks of its maker.

## What was tried

All 56 public files and the 7 of `arabic-tables`, 4,764 pages, with `node scripts/public-files/excel.ts`, and `--rows` for whole pages:

| | Tables | Whole pages |
| --- | --- | --- |
| Files with an Excel file, of 63 | 35 | 62 (the other holds only scans) |
| Sheets | 1,306 | 4,718 |
| Cells that are numbers or dates | 97,430 | 129,854 |
| Cells with a digit that stayed text, without rows of the head | 12,520 | 98,566 |
| Pages that the check names | 39 | 97 |

With "Tables", 161 pages had something that looked like a table and was left out.

The dates with the name of a month, S46, before and after on the 169 public files of that day, 5,299 pages: 99,471 and 99,479 cells are numbers or dates with "Tables", 132,519 and 132,583 with whole pages. The check names the same pages before and after, 38 and 84.

- **The 39 pages** are more than the six of S41, since the check counts rows and texts against the page since S42 (1,407 tables, `docs/tools/docx.md`, "The check"). A model went through them, not a person. About five are false alarms: a raised sign alone (WHO programme budget p. 11), years of three headings on one line (EB144/5 p. 18), scraps of a scan (CDOC p. 51 and 56), and probably FAO ca9692ar p. 259. In the others something is missing or broken:
  - The name of the first column is in no cell on 15 pages of the statistics of Jordan (116 to 119, 189 to 194, 202, 203, 206, 208, 251).
  - Upright names of regions beside the rows are in no cell (ca9692ar p. 254 to 258).
  - A row or the line of units is lost (Oman bulletin p. 11 and 24), half of the head (`mcs2024` p. 15).
  - Numbers of two cells touch (EB144/5 p. 24), are broken over two lines (ca9692ar p. 51) or have their signs in a wrong order (ca9692ar p. 205, cb4474ar p. 173).
  - Charts are read as tables (ECB p. 125, EIA p. 17, 24, 25 and 26), and two rows are one (Publication 17 p. 97).
- Of the pages named with "Whole pages", most are appendices of the FAO reports, where the number of a note touches a year. Three are new in S42 (cb4474ar p. 124, 134 and 139): a number that the whole file decided does not stand on the page, and is text again, as before.
- **What stayed text:** mostly `>0.1`, ranges, codes, and years in heads. The rule that the whole file decides (S42) made about 10,700 cells of the tax table of IRS Publication 17 into numbers, such as `1,403`. Seven-digit codes of products in the statistics of Jordan are text now.
- **Read one by one** by a model in S41: 60 cells that became numbers and 60 without letters that stayed text, in two draws spread over the files, each with its row and column, and seven of the numbers on a picture of the page. No number was wrong. Of the texts, 17 are numbers to a person. This was not repeated after S42.
- **Eight Arabic tables**, held cell by cell against `scripts/spikes/word/tables/truth.json` with `PDF_TOOLS_EXCEL=<folder> node scripts/spikes/word/tables/score.ts`: 1,188 of 1,404 cells are right (1,157 in S41), and six of eight have the right rows and columns (five). Most of the missing cells are one table (`oman-trade`), which the reader takes apart. No person has checked this truth, and no page of the site quotes it.
- **Headings over the wrong columns**, seen in S41 on page 59 of WHO A76/4, are corrected (`docs/tools/pdf-to-blocks.md`, "Tags that leave out a span"), and so is the lost row of upright labels below them. Two sums there do not add up, and the page itself prints them so (١٨٦,٦ and ١٣٤,٤).
- `openpyxl` 3.1.5 opens all 97 files, and finds no formula. The owner opened the five Excel files of S41 in Excel on 30 December 2026, without a complaint. No file made after the changes of S42 was opened there yet, and no script may open Excel.

Tests: `packages/pdf-core/src/xlsx/`, the golden cases `excel-*`, `e2e/pdf-to-excel.spec.ts`. The file for all of them: `fixtures/excel.ts`. Timing: `pnpm bench:tools pdf-to-excel`, with whole pages, which gives the most cells. With 2,000 pages, measured in S42 with the count of rows and cells: 20 seconds in Chromium, 31 in Firefox, 23 in WebKit (16, 25 to 27 and 21 in S41), and 120 MB of memory for a file of 200 MB. The file is made of a few large pieces and read back at once: with a piece for each part of each sheet WebKit held up the page for 300 ms, now 66.
