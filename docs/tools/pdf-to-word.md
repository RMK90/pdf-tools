# PDF to Word

How `pdf-to-word` works, for whoever changes it. Built in S40, public since S41 in seven languages. The view is `packages/ui/src/word-tool.tsx`, the work `packages/pdf-core/src/docx/from-pdf.ts`. What it is made of has documents of its own: the reader (`docs/tools/pdf-to-blocks.md`), the writer and its check (`docs/tools/docx.md`). The study: `docs/studies/pdf-to-word.md`.

There is a choice of two ways, and "Keep the layout" is chosen (next section): on staging since S42, on the public site since S43. Neither promises the look of the PDF.

## Two ways to write

| Choice | What it gives | Code |
| --- | --- | --- |
| Keep the layout | Fonts, places, columns, tables with their shades, headers and footers, drawings as pictures, each page where it began | `toWordWithLayout`, `layout/` |
| Text only | Headings, lists, tables and pictures as Word has them, for editing. The Word file of S40 | `toWord` |

- **To take the first back from the public site**, name the option in `waitingOptions` of the registry entry (`packages/tools/src/text.ts`). `__LAYOUT__` then leaves its code out of the worker, and `scripts/deploy/check-build.ts` refuses a build that has it. The texts of the page would need a version for the text alone (`labels.more`, `content/more.ts`).
- They are two calls of the engine, `toWord` and `toWordWithLayout`, and two writers. Nothing in the one asks for the other.
- **A scan gives the text alone**, without a choice: of recognised words there are places, but no fonts, lines or shades.
- With the layout, headers and footers are in the file, so they are not named as left out. Text at an angle still is.
- **Crowded pages are not named before the button** (S43). The plan was to name the pages where texts would lie over each other, and to offer "Text only" for them. After the corrections of S43 there is nothing to name in the forms it was meant for: of the letters of the 1040, the 10-10EZ and the I-9, at most 0.5 per cent lie over another. In 1,817 pages of the public files, 12 of those that Word keeps in step have more than 1 per cent, and no count of pieces, lines or fields finds them: the best one we tried named 14 pages, 10 of them wrongly, and missed 8. A false warning would lead people away from the better file.

## Before the button

`lookForWord` (`docx/look.ts`) goes through the pages by itself, a quarter of a second at a time, so that the page in view is drawn in between. It draws no picture and changes nothing. It says what this file has, each with its pages, and a click shows the first of them; another click the next.

| Row | A page has it when | The way out |
| --- | --- | --- |
| Text inside images | it has an image and no letter, or images over half of it and fewer than 100 signs. So a cover counts too, and the words are true for it | where a build can read scans, the choice "My PDF is a scan" (`docs/tools/scan-to-word.md`). Elsewhere none |
| Form fields, and what was typed into them | it has any field. The engine gives the text of the page without its fields | `flatten`, which makes the answers part of the page |
| Letters that the PDF does not name | one sign is "unknown", or over 2 per cent are private ones. The reader notes the same | none |

- **Arabic is asked twice.** The work begins with the repair of Arabic fonts, in memory. So pages with unknown signs are looked at again after that repair (`stillUnreadable`), and only then are they named.
- **The button does not wait for the look.** Work that begins earlier goes first, and the look goes on when somebody comes back.
- The button is blocked only when no page has text to edit: a file of scans that are not read, or an empty one. A number of up to 20 signs on a scan is not text to edit.

`before` in the registry names the tools that a file may need first. They get the file as it was chosen, in the memory of the frame, as "Continue with" does. The page around the frame hears only which tool it is.

## The work

One call of the engine, `toWord`, in the worker `worker-text`. Nothing of the document but the finished file comes back.

1. `documentBlocks` reads the pages. Each picture is put aside in a `Blob` as soon as it is drawn (`putAside`), so no two pictures are in memory at once.
2. `writeDocxFile` writes the ZIP around these pictures, without another copy of them (`write/zip.ts`).
3. `checkDocxFile` opens the finished file, reads its text without its pictures, and holds it against the letters of each page as the engine gave them. A letter that is drawn twice to look bold counts once.

The bar moves with the pages. "Cancel" stops the worker, as in every tool.

## The result

The pages that differ, the pages whose tables became lines with tabs (`table-as-text`), and the rows from before, with the pages of the PDF beside them to compare.

**Nothing is left out without a word** (S42). `headers` are the pages of which the reader left out a line that repeats at the top or foot, `margins` those with text at an angle. Both rows say "Not in the Word file", and with one of them the result says "No page differs, apart from what is listed below" instead of "No page differs". Before that, two scanned pages with the same first line lost it, and the result said that no page differs: the check counts the text that was left out as said.

The tool never refuses a file because of a difference: it names the page (decision of the owner, `docs/tools/docx.md`).

A file without text to edit gives no Word file, only the reason, and where scans can be read, the way to do that.

## Limits

- What the reader and the writer cannot do is in their documents. The page names what people meet most: headers, footers and page numbers with the text alone, links, comments, charts drawn with lines.
- A Word file has no password, also when the PDF needed one to open. The page says so.
- The check does not see a wrong order. The page says that too.
- Text that a PDF draws twice, a little apart, was twice in Word at first, and the check missed some of it. The reader cures that since S40 (`packages/pdf-core/src/text/drawn-twice.ts`).
- An image with 21 to 99 letters over it is left out by the reader as the paper of the text. The page counts as a scan, so it is named, but the image is not in the Word file.

## Words

A test holds what the texts never say, in every language: the same look, identical, exact, perfect, without errors, 100% (`packages/i18n/src/content/pdf-to-word.test.ts`). "Word" names the format. No text speaks of its maker.

## What was tried

All 56 public files, 4,294 pages, with `node scripts/public-files/word.ts`, in about a minute (S40, with the tables and the doubled text of the same session): 55 became a Word file, and one, which is only scans, gave none. The check named 19 pages in six files: NTRS (an old scan with a text layer) 6, IRS Publication 17 5, the Financial Stability Report 3, EIA outlook 2, FAO ca9692ar 2 and cb4474ar 1. We did not look for the cause of each. On 492 pages a table became text. `python-docx` opens all 55.

**With the count of rows and cells (S42)** the check names 34 pages in nine files: the 19 from before and 15 with a table that is not as on the page. A model looked at these, not a person. Two are false alarms, both scraps of a scan (CDOC p. 51 and 56). In the others something is missing, such as upright names of regions (ca9692ar), half of a head (`mcs2024` p. 15), or a figure that became an item of a list ("182. 8", cb4474ar p. 170). The other counts are the same: 55 files, 492 tables as text.

**After the corrections of the reading in S41** the counts are the same: 55 files, the same 19 pages, 492 tables as text. Of the seven files of Arabic tables 4 pages differ instead of 5. Inside the files, paragraphs changed in 10 of them:

- Numbers with a low quotation mark for a comma, or a space between thousands, stand the right way round (`A76/4`, `EB144`, `ca9692ar` and others). In `A77/14` digits of one number are of one kind, where there was «٥3٤٬7».
- The text of the EIA outlook that is drawn twice a little apart came as "pprroodduuctcitoionn", and is right now. Four of its lines "Data source: …" at the foot of a page are left out as footers since then: they were too garbled before to be seen as the same line.
- Page 2 of the population estimates of Jordan has its "في" and "التي".

`cb4474ar` (240 pages) and `pub-450` went through the tool in a browser, and `python-docx` opens both. Since S41 all of them open in Word, see below.

Tests: `packages/pdf-core/src/docx/from-pdf.test.ts`, the golden cases `word-*`, `e2e/pdf-to-word.spec.ts`. The file for all of them: `fixtures/word.ts`, with one page for each thing that a Word file cannot take. Timing: `pnpm bench:tools pdf-to-word`.

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Text only (S40): Chromium | 2,393 | 20,416 | 9,871 |
| Firefox | 2,464 | 21,139 | 15,810 |
| WebKit | 2,654 | 22,762 | 12,597 |
| With the layout (S43): Chromium | 2,517 | 20,565 | 13,736 |
| Firefox | 2,600 | 22,332 | 20,703 |
| WebKit | 2,864 | 22,867 | 16,312 |

Engine memory for 200 MB: 143 MB in both. Longest stall: 55 ms with the layout. In S42 the layout took 17.5, 25.8 and 29.5 seconds for 2,000 pages.

## How alike the pages are

The yardstick for the layout (S42). Word makes a PDF of each of our Word files, and page 1 is held against page 1 of the source, page 2 against page 2, and so on: `node scripts/word/layout.ts <folder>`, on a computer with Word, under the conditions of D-205. The files are the 56 public ones and five made ones (`fixtures/layouts.ts`): a table of benefits, a letter with a striped table, the same letter in Arabic, a paper in two columns, and since S43 a bill with a drawn mark, boxes to tick and a chart.

**The one figure for the look of a page: of the ink that either page has, how much both have at the same place, in fields of 6 points.** 100 is the same picture, 0 is nothing in common. A page that Word does not have counts as an empty one. All others are shares of 100 too, and a page without such a thing is left out of the mean:

| Figure | What it says |
| --- | --- |
| Words | those that both pages have, of the words of both |
| Edges | words in the upper and lower tenth of the page that Word has there, too: headers and footers |
| Places | of the words that both have, those within 12 points of their place |
| Sizes, bold, serifs, colours | of the words that both have, those with the same size (give or take a tenth), and so on |
| Shades, lines, pictures | the area that both cover, of the area that either covers |

White lines are left out, since nobody sees them. Of a file with more than 40 pages, 40 are looked at, spread over it; its pages are counted whole.

**Text only**, which is what the public tool gives (before S42, commit cb64bf4):

| | Pages, PDF and Word | Look | Words | Edges | Places | Sizes | Bold | Serifs | Colours | Shades | Lines | Pictures |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Table of benefits | 5 and 4 | 6 | 37 | 0 | 1 | 100 | 100 | 100 | 98 | 0 | 0 | 1 |
| Letter | 2 and 1 | 8 | 35 | 0 | 6 | 92 | 99 | 100 | 97 | 0 | 0 | 6 |
| Letter in Arabic | 2 and 1 | 7 | 37 | 0 | 0 | 93 | 98 | - | 95 | 0 | 0 | 6 |
| Paper | 2 and 2 | 19 | 96 | 13 | 7 | 98 | 99 | 0 | 100 | - | 11 | - |
| 9 public files in Arabic | equal in 0 | 13 | 20 | 2 | 1 | 70 | 84 | 11 | 85 | 0 | 1 | 9 |
| 46 others | equal in 3 | 14 | 34 | 6 | 1 | 83 | 94 | 34 | 96 | 0 | 1 | 10 |

**Keep the layout** (S45, with the figures of S44 in brackets where they differ):

| | Pages, PDF and Word | Look | Words | Edges | Places | Sizes | Bold | Serifs | Colours | Shades | Lines | Pictures |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Table of benefits | 5 and 5 | 97 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 45 | 100 |
| Letter | 2 and 2 | 95 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 90 | 100 |
| Letter in Arabic | 2 and 2 | 75 | 100 | 100 | 89 | 100 | 100 | 0 | 100 | 99 | 90 | 100 |
| Paper | 2 and 2 | 89 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | - | 91 | - |
| Bill with a mark, boxes and bars | 2 and 2 | 96 | 100 | 100 | 100 | 99 | 100 | 100 | 100 | - | 100 | - |
| 9 public files in Arabic | equal in 9 (6) | 66 (57) | 95 (76) | 91 (72) | 67 (51) | 87 (82) | 99 (96) | 60 (69) | 100 (97) | 31 (17) | 73 (65) | 91 (57) |
| 46 others | equal in 46 (45) | 74 (73) | 99 (97) | 96 (94) | 87 (84) | 99 (98) | 100 (99) | 80 | 99 | 30 | 73 (71) | 65 |

How to read them:

- The words are few because they stand on other pages in Word, not because they are lost: the tool's own check counts those. One page too many near the beginning takes all pages after it out of step here, though a reader hardly notices.
- The made files were there while the writer was built. **The public ones are the honest figure.**
- Two low figures are no loss. In the table of benefits Word draws shades in slices, and the thin rests between them count as lines. The made Arabic font says of itself that it has serifs, and Arial does not.
- **A drawing that stands in Word as a picture counts neither for nor against the pictures** (S43). It is told by its place: a picture of the Word page that lies on lines and shapes of the PDF, and on no picture of it. How right it is, the look of the page says.
- **The pictures of the 46 others fell without a loss** (S43). Two old scans with a text layer had their scan behind the text, so that every word showed twice, and now it is left out. Drawings that became pictures count for nothing. Against S42 the look of 30 files is better by a point or more, and of one worse: IRS Publication 17, from 50 to 48.
- **The serifs of the Arabic files fell without a loss** (S44, S45). More pages of an FAO book stand opposite their own now, and its file says of a font without serifs (Futura) that it has some.
- **A few words of tables of figures count as lost and are there** (S45). Digits and the signs beside them have one font now, and the yardstick takes "2018 –2020" or " >2.5" with its space for one word.
- One page that lost its boxes hardly showed in these means. So after a change look also at every page whose look fell by 3 points or more, not only at the means (S44).
- One of the 56 public files is only scans and gives no Word file.

Commands (S43): what was seen of the PDFs is kept in the temporary folder of the computer, and with `--against=<folder>` a Word file that is the same to the byte is not opened again. `--fresh` sees everything anew. Four Word processes at most. The figures are the same with and without all this, checked on 59 files.

**What is still wrong with the layout**, seen on the pages:

- **None of 55 public files gets more pages than it had** (S45; S44: 4, S43: 13, S42: 18). These four were the last:

  | File | Pages | In Word, S43 | S44 | S45 | What made it longer |
  | --- | --- | --- | --- | --- | --- |
  | FAO ca9692 | 320 | 326 | 326 | 320 | Names of several lines read as several rows, a chart read as a table, and full columns where one line too many was enough |
  | FAO cb4474 | 240 | 253 | 241 | 240 | A cell with margins wider than itself, which pushed the columns beside it aside |
  | WIPO 450 | 28 | 33 | 30 | 28 | Large decorative letters and photos that took room in the text |
  | NASA 19930091059 | 70 | 74 | 73 | 70 | A scan with up to 1,900 pieces of recognised text on a page, whose small laps added up |

  What made pages longer, and what is done about it: `docs/tools/docx.md`, "Places" and "Lines".
- Pages whose colours are mixed with those below look different, as the first page of USGS 2020-3034. Other covers come as they are since S43: their pictures lie over each other as the page draws them (`layer` of a picture), light titles stay light on a dark page, and a white mark on it keeps its holes.
- In a few dense pages texts lie over each other in places: charts with many labels (EIA outlook), some tables of WHO A76/4.
- Heads of tables with many narrow columns come out a little higher. Since S45 the rows below them give that room back.
- **The photos of a cover keep their white ground** (WIPO 450), and pale large letters of a page come out darker, or not at all.
- A heading of which the page has a drawing too stands twice, a little apart (FAO ca9692, page 318).
- Where a table is turned on its page and its heads stand across it, the heads are left out as text at an angle, and the result says so (FAO cb4474, pages 156 to 180).
- Formulas and listings of algorithms (FIPS 180 and 197) come out of order on the page.
- Some lists begin with a sign of a chart that was no list.
- **Two titles side by side, each on a shade of its own,** can be read as one text over both (Federal Reserve, financial stability, page 15).
- **LibreOffice was not there to look at.** What was corrected for it (footers cut off, a third page of the Arabic letter) follows from the standard and from widths.

**Arabic loses nothing** by the layout. `node scripts/word/arabic.ts` counts the nine paragraphs of `docs/studies/arabic-text.md` in the Word files: 501 of 521 words and 23 of 27 numbers with their signs, in both ways of writing, the same as before S42 (counted again in S45).

## In Word

Word may be opened by a script, as a test tool on a computer that has it (owner, S41): each file read-only, macros off, nothing saved by Word, no setting of it changed, Word closed afterwards.

```
node scripts/public-files/word.ts --save=<folder>
powershell -File scripts/word/open-in-word.ps1 -Folder <folder> -Out <file.json> -Workers 4
```

Give both paths in full: with others no file comes back. It takes about three minutes for the 70 files, and refuses to start while Word is open. Each window that Word puts up is written down and closed, and a file that Word repaired is known by its lost name. `node scripts/word/broken-files.ts <folder>` makes four broken files and a whole one, to see that it notices: Word refused the four and opened the whole one. `-Pictures <folder> -Pages "1 5"` takes pictures of pages. In them the text of a list with letters as numbers can run into its first line. That is a fault of the picture: Word itself gives each item its own line.

**Every file opened, without a message and without a repair** (S41, Word 16.0.20430 on Windows, 4,796 pages, the slowest in 3.7 seconds). With the layout too (S42 to S44): the 55 public files and the made ones.

- **Direction.** Word keeps the direction of every paragraph as it stands in the file. Of 29,067 Arabic paragraphs 199 run from the left. They are lines in two languages, such as "Total المجموع", most of them in tables, and single strokes.
- **Lists with ١ ٢ ٣ show 1 2 3**, with Word's own setting for numerals, "Arabic", which is where it starts. No list of ours shows ١ ٢ ٣ there. The two other ways do not either: a format of its own ("١, ٢, ٣, ...") gives 1 2 3, and `hindiNumbers` gives १ २ ३. We did not change the setting to see the others. Digits in the text stay as they are. Lists with أ ب ج keep them.
- **A slash turned numbers round.** In a run that is marked right to left, Word showed 15/06/2026 as 2026/06/15, 3/4 as 4/3 and the WHO number ج٧٦/٤ as ج٤/٧٦. LibreOffice does not. Such a number has a run of its own since, without that mark, and stands in Word as on the page (`docs/tools/docx.md`, "Right to left").
- What Word shows was looked at on a few pages of five files. Nobody has gone through all of them.

The lists are those of the first 40 items of a file. "Signs" are bullets and the like.

| File | Opens without a message | Pages in Word | Arabic paragraphs, of these from the left | Lists show |
| --- | --- | --- | --- | --- |
| **Public files** | | | | |
| apps-who-int-gb-bd-PDF-bd47-AR-constitution-ar | yes | 14 | 260, 1 | 1 2 3, أ ب ج |
| apps-who-int-gb-ebwha-pdf-files-WHA75-A75-1-ar | yes | 7 | 182, 0 | 1 2 3, signs |
| apps-who-int-gb-ebwha-pdf-files-WHA76-A76-4-ar | yes | 79 | 935, 0 | 1 2 3, signs |
| journals-plos-org-plosme…ournal-pmed-0020124-type-printable | yes | 9 | - | 1 2 3, a b c |
| journals-plos-org-ploson…ournal-pone-0185809-type-printable | yes | 19 | - | 1 2 3, a b c |
| ntrs-nasa-gov-api-citati…-19930091059-downloads-19930091059 | yes | 127 | - | 1 2 3, a b c, signs |
| nvlpubs-nist-gov-nistpubs-CSWP-NIST-CSWP-29 | yes | 30 | - | signs |
| nvlpubs-nist-gov-nistpubs-FIPS-NIST-FIPS-180-4 | yes | 30 | - | 1 2 3, signs |
| nvlpubs-nist-gov-nistpubs-FIPS-NIST-FIPS-197-upd1 | yes | 53 | - | 1 2 3, signs |
| nvlpubs-nist-gov-nistpub…ecialPublications-NIST-SP-800-63-3 | yes | 66 | - | 1 2 3, signs |
| nvlpubs-nist-gov-nistpub…ecialPublications-NIST-SP-800-88r1 | yes | 65 | - | 1 2 3, signs |
| nvlpubs-nist-gov-nistpubs-ai-NIST-AI-100-1 | yes | 39 | - | 1 2 3, signs |
| pubs-usgs-gov-fs-2020-3034-fs20203034 | yes | 10 | - | signs |
| pubs-usgs-gov-periodicals-mcs2024-mcs2024 | yes | 252 | - | signs |
| treaties-un-org-doc-publication-ctc-uncharter | yes | 87 | - | 1 2 3 |
| bls-gov-news-release-pdf-cpi | yes | 43 | - | - |
| bls-gov-news-release-pdf-empsit | yes | 40 | - | signs |
| boe-es-boe-dias-2018-12-06-pdfs-BOE-A-2018-16673 | yes | 67 | - | 1 2 3, a b c, signs |
| boe-es-buscar-pdf-1978-BOE-A-1978-31229-consolidado | yes | 34 | - | 1 2 3, a b c |
| cdc-gov-growthcharts-data-set1clinical-cj41c021 | yes | 3 | - | - |
| cdc-gov-vaccines-hcp-vis-vis-statements-flu | yes | 2 | - | signs |
| congress-gov-118-bills-hr2-BILLS-118hr2ih | yes | 203 | - | - |
| ecb-europa-eu-pub-pdf-annrep-ecb-ar2022-8ae51d163b-en | yes | 139 | - | 1 2 3, signs |
| eia-gov-outlooks-steo-pdf-steo-full | yes | 78 | - | a b c, signs |
| fao-org-3-ca9692ar-ca9692ar | yes | 337 | 8140, 12 | a b c |
| fao-org-3-cb4474ar-cb4474ar | yes | 248 | 5914, 8 | 1 2 3, signs |
| federalreserve-gov-monetarypolicy-files-monetary20231213a1 | yes | 2 | - | signs |
| federalreserve-gov-publi…inancial-stability-report-20231020 | yes | 50 | - | 1 2 3, signs |
| gao-gov-assets-gao-23-105562 | yes | 28 | - | a b c, signs |
| gesetze-im-internet-de-englisch-gg-englisch-gg | yes | 47 | - | 1 2 3 |
| govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50 | yes | 66 | - | a b c |
| govinfo-gov-content-pkg-PLAW-117publ58-pdf-PLAW-117publ58 | yes | 1010 | - | 1 2 3, a b c |
| govinfo-gov-content-pkg-…f-USCODE-2011-title17-chap1-sec107 | yes | 5 | - | 1 2 3, a b c |
| gsa-gov-system-files-SF1449-21 | yes | 3 | - | 1 2 3, a b c |
| ipcc-ch-report-ar6-syr-downloads-report-IPCC-AR6-SYR-SPM | yes | 34 | - | a b c, signs |
| irs-gov-pub-irs-pdf-f1040 | yes | 11 | - | 1 2 3, a b c, signs |
| irs-gov-pub-irs-pdf-f4506t | yes | 3 | - | signs |
| irs-gov-pub-irs-pdf-f8822 | yes | 3 | - | signs |
| irs-gov-pub-irs-pdf-fw4 | yes | 17 | - | 1 2 3, a b c, signs |
| irs-gov-pub-irs-pdf-fw7 | yes | 4 | - | signs |
| irs-gov-pub-irs-pdf-fw9 | yes | 8 | - | 1 2 3, a b c, signs |
| irs-gov-pub-irs-pdf-iw9 | yes | 9 | - | 1 2 3, a b c, signs |
| irs-gov-pub-irs-pdf-p17 | yes | 227 | - | signs |
| irs-gov-pub-irs-pdf-p1ar | yes | 3 | 62, 0 | signs |
| irs-gov-pub-irs-pdf-p501 | yes | 40 | - | signs |
| legislation-gov-uk-ukpga-2018-12-pdfs-ukpga-20180012-en | yes | 303 | - | 1 2 3, a b c |
| supremecourt-gov-opinions-22pdf-21-869-87ad | yes | 53 | - | 1 2 3, a b c |
| supremecourt-gov-opinions-23pdf-22-451-7m58 | yes | 69 | - | 1 2 3, a b c, signs |
| uscis-gov-sites-default-files-document-forms-g-28 | yes | 9 | - | - |
| uscis-gov-sites-default-files-document-forms-i-130 | yes | 21 | - | 1 2 3 |
| uscis-gov-sites-default-files-document-forms-i-9 | yes | 6 | - | 1 2 3, a b c, signs |
| uscis-gov-sites-default-files-document-guides-M-618-a | yes | 101 | 827, 0 | 1 2 3, signs |
| va-gov-vaforms-medical-pdf-VA-20Form-2010-10EZ | yes | 10 | - | 1 2 3, a b c, signs |
| wipo-int-edocs-pubdocs-ar-wipo-pub-450-2020 | yes | 41 | 215, 0 | signs |
| wipo-int-edocs-pubdocs-ar-wipo-pub-909-2016 | yes | 32 | 197, 0 | - |
| **Arabic tables of the yardstick** | | | | |
| api-ncsi-gov-om-uploads-…lletin-december-2025-ar-1766561896 | yes | 43 | 1065, 106 | 1 2 3, a b c, signs, أ ب ج |
| applications-emro-who-in…ons-Programme-Budget-2024-2025-ara | yes | 20 | 265, 0 | 1 2 3, أ ب ج |
| apps-who-int-gb-ebwha-pdf-files-EB144-B144-5-ar | yes | 76 | 1444, 0 | 1 2 3, signs, أ ب ج |
| apps-who-int-gb-ebwha-pdf-files-WHA77-A77-14-ar | yes | 13 | 220, 0 | 1 2 3, signs |
| apps-who-int-gb-ebwha-pdf-files-WHA77-A77-19-ar | yes | 7 | 77, 0 | 1 2 3, signs, أ ب ج |
| dosweb-dos-gov-jo-DataBa…ares-PopulationEstimatesbyLocality | yes | 30 | 1351, 38 | - |
| unstats-un-org-unsd-envi…-20Statistics-202014-2015-20Arabic | yes | 301 | 7793, 34 | 1 2 3 |
| **Made files of the yardstick, through the tool** | | | | |
| made-ar | yes | 1 | 25, 0 | 1 2 3, signs |
| made-ar-tagged | yes | 1 | 25, 0 | 1 2 3, signs |
| made-en | yes | 1 | - | 1 2 3, signs |
| made-en-tagged | yes | 1 | - | 1 2 3, signs |
| **Written by hand, with every kind of block** | | | | |
| made-arabic | yes | 2 | 39, 0 | 1 2 3, signs, أ ب ج |
| made-english | yes | 2 | - | 1 2 3, a b c, signs |
| made-mixed | yes | 1 | 11, 0 | 1 2 3, signs |
| numbers | yes | 1 | 20, 0 | 1 2 3, signs, أ ب ج |
