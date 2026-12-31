# The blocks of a PDF: headings, paragraphs, lists, tables and pictures

What the writer of a Word file needs from a PDF. The tool `pdf-to-word` uses it (`docs/tools/pdf-to-word.md`). The contract between the two is `packages/reading/src/blocks.ts`. The study before it: `docs/studies/pdf-to-word.md`.

Code: `packages/reading/src/layout/` (the rules, which know nothing of PDF files) and `packages/pdf-core/src/blocks/` (letters, lines, pictures and tags, from the engine). The engine calls it `documentBlocks`. Tests: `packages/reading/test/layout.test.ts` and `free-tables.test.ts`, `blocks.test.ts` and `drawn-twice.test.ts` in `packages/pdf-core/src/blocks/`, and the golden cases `blocks-*`. For the layout `look.test.ts` in `packages/reading/test/`, `layout.test.ts` beside `blocks.test.ts`, and the golden cases `blocks-layout-*`.

## The way of a document

1. **Arabic fonts are repaired** as `repair-arabic` does it (`docs/tools/repair-arabic.md`), in a copy in memory. Nobody gets that copy.
2. **Each page is made upright**, if most of its text is turned.
3. **Tables** are looked for first, see below.
4. **Headers and footers:** a line in the upper or lower 12 per cent of a page that stands at the same place on one of the two pages before or after, whatever its numbers are. Text that is turned otherwise than the page, larger than 150 points or smaller than one is "margin". All of it goes to `leftOut`. A page that has nothing but such a line keeps it as its text.
5. **Tags or places.** The tags of the file are used where they hold every letter and digit of the page. Otherwise the places of the letters decide: columns as in `pdf-to-text`, then paragraphs by the room between lines, by indents and by lines that end early.
   - **Tags that cut the lines of a page are not used** (`cut-lines.ts`, S43). In the contents of the USCIS guide in Arabic each tag holds the beginning of one line and the end of the next. A line is cut where a text ends in it and the next text stands right before that end. Three such lines, and more than 15 per cent of the texts, are enough. Of 7,497 pages (56 public files, 7 with Arabic tables, 54 in five languages) this finds two, pages 5 and 6 of that guide. A text of one line does not count: it can be the label of a chart.
   - **An entry of a list of contents** (five dots or more, then the number of a page) ends its paragraph, however full its line is, and is no heading, however bold. Without tags the entries ran together before. 13 more pages changed for this, in eight files, and all were read: none is worse.
6. **Headings** are what the tags call so. Where a page has none, short text that is larger than most of the file, or bold, is a heading. The larger, the higher.
7. **Lists** by their label, also with Arabic digits and letters. A sign so much smaller than its item that it became a line of its own is the label too, but never a dash or a letter there: that can be part of the text. An item of the tags whose sign we do not know gets a dot, and so had two signs in Word where the sign was an arrow or the "o" of Word in the font of the text. Since S43 an arrow is a label, and the "o" where it stands more than 0.8 of its size before the text. Items with two signs in 117 files: 226 before, 36 now. Left are dashes, which can belong to the text, dots of charts and noise of scans, and two items of WHA76/4 (page 63).
8. **A paragraph that goes on** from the page before is marked.
9. The order and the direction of the text are those of `pdf-to-text`.

## Tables

A table is found in three ways, in this order:

1. **By the tags** of the file.
2. **By lines** around its cells. Shaded rows count as lines. Many tables have lines only around groups of rows, or between some of the columns: where the words show more rows or columns than the lines, the words decide (`refine.ts`).
3. **By the places of the words** alone (`free-tables.ts`, `figures.ts`):
   - There are three rows or more of figures, and between their columns is room all the way down. One row in ten may break it.
   - At least one column has names, or the figures fill an even grid of three columns or more.
   - The lines above the rows are the head, if they stand over the columns. A name over several columns becomes one cell over them.
   - A line without figures belongs to the row it is nearest to. If it is as far away as a row, it is the name of a group.
   - In an Arabic table the first column is the right one.
   - **Lines drawn between all rows say what a row is** (S45): where such lines go over nearly all columns, and between each two of them is at most one row of figures, all text between them is one row. Before that a name of three lines became up to three rows, with its figures in one of them. This holds for Excel and for the text alone too.

What looks like a table and is none: contents (its pages go up, Roman ones too), numbers that only count the rows, the scale and the bars of a chart, long prose in two columns, names without figures, a form (a page with fields has no tables found by places), and lines that cut through the words of a map.

- What is left are paragraphs with tabs, one for each row, and the page has the note `table-as-text`. It means "rows on this page look like a table, and are lines with tabs". The same page can have real tables too: 66 of the 531 pages with the note do.
- A false table is worse than text with tabs (D-193), so in doubt there is none.
- More than 4,000 cells are the net of a map or a chart, and no table.

## The layout

Built in S42 for a Word file that looks like its PDF. `documentBlocks` gives it only when it gets `layout: keepsLayout` (`packages/pdf-core/src/blocks/layout.ts`). **Without that every document is to the letter what it was**, and a build that never imports that value does not need its code. The contract names all of it: `PageLayout`, `TextLayout`, `TableLayout`, `CellLook`, `Furniture`, `Rule` and `FontFacts` in `packages/reading/src/blocks.ts`.

| What | How it is found | Code in `packages/reading/src/layout/` |
| --- | --- | --- |
| Fonts | Name, serif or not, and how wide each letter is on the pages, by the letter that people type | `packages/pdf-core/src/blocks/fonts.ts` |
| Lines under words | A thin line right below the letters, not much longer than they are, that touches no upright line | `for-layout.ts` |
| Shades and lines | Every shape of the page with its colour, in the order in which it is drawn | `ground.ts` |
| Places of a paragraph | Indents, first line, room above, height of a line, tabs with what fills them, and where its lines ended | `loose-text.ts`, `place.ts`, `runs.ts` |
| Tables | Heights of rows, shade and four lines of each cell, room around its text, and whether it goes on from the page before | `table-look.ts` |
| Headers and footers | Text, pictures and lines that come again on a page near this one, and what stands at their height | `furniture.ts` |
| Lines by themselves, pictures beside or behind text | What is left of the shapes when tables, headers and words have theirs | `looks.ts` |
| Drawings, as one picture each | See "Drawings" | `drawn.ts`, `packages/pdf-core/src/blocks/drawings.ts` |
| Everything over all pages | Margins, columns, the numbers of the pages, a first page that differs | `with-layout.ts` |

- **A line of text is as high as the step to the next one**, and its letters stand at four fifths of that (`BASELINE`). So the boxes of the blocks add up to the page. A single line gets the usual height of its size in the file.
- **Headers and footers** stand once in `furniture`, and each page names its own. The number of a page is a `field`, and so is the number of all pages if it is that of the file. `textOfFurniture` gives them as they read on one page. They are not in `leftOut` then.
- **A title that two pages share is no header.** It stands close to its text or is larger than it, and stays in the text.
- A paragraph that goes on in the next column is two, and the second one has `continues`. A word that was parted at the end of a line keeps a soft hyphen there (U+00AD).
- A page whose text runs up or down is turned, with width and height changed over. Its pictures say how far they have to be turned (`turn`).
- **Tags that lie over each other give way to the places** (`orderly.ts`). Some files put the words of a whole chart into one paragraph, or the end of one line into the next, and nothing could be written at such a place. Where three texts or more, and more than one in seven, begin above the end of the one before, the page is read by its places, if that is at least twice as good and loses no table.
- A foot of the page that the tags name before all others comes last, and the tags stay in use.
- **Columns stand where most of their lines begin and end** (`at-columns.ts`), and as wide on every page of one pattern. A table or a heading over two of them does not widen one. Tags that go down a page several times side by side are columns too, as in an index.
- **Small letters keep their height** (`rise`): the number of a note, a power, an index. They have to stand right beside larger ones of their line, or it is a label of a chart. The number before a note can stand a little apart.
- **The places of the texts have the last word on a table** (`table-look.ts`, `fit-table.ts`). A side between two columns stands where the fewest texts are on its wrong side, so one text from elsewhere does not move it. Cells that the tags name from the wrong side or in no order stand where their texts are, and a text over several columns reaches over them. Rows with a cell over several rows stay as they are tagged.
- One tagged table whose rows go down the page several times side by side is several (`tables-apart.ts`), as the tax tables of the IRS are. The head of the next one, which can stand in the last cell of the one before, goes to its own table.
- A table with lines between its rows only is a table (`banded-grid.ts`), and not text with tabs as without the layout. Where a row is one line of text, it stays text. So does one whose columns would cut through words, as the lines of a chart do.
- A small "o" of another font before an item is its label. A thick bar beside a text is an upright rule before it, up to 6 points wide.
- A table of one column that has neither lines nor shade comes as the texts in it.
- **Columns find their lines among their own letters.** A large heading in one of them would otherwise draw two lines of the next into one. The foot of the page that tags put to the end of a text is a text of its own.
- **Tags that share a line are one paragraph** (`shared-lines.ts`, S43). Some files end a tag in the middle of a line and begin the next one there. Two paragraphs at one height would stand in two places in Word.
- An upright line at the side of a page says nothing about where a line across belongs. Lines across stand before the first text below them.
- A shade below a photo is no shade of the text on the photo.
- The scan behind a text layer that nobody sees is not given as a picture behind the text.

Since S44:

- **Words under a large letter are a line of their own**, as "(Rev. March 2024)" under "W-9" (`page.ts`, `onTheirLine`). A small number goes to the line of the letter beside it, and the first of these words did, too. The numbers of a formula stand far apart, and still go to theirs. This one also holds without the layout.
- **What stands in one row of the page is one line** (`one-row.ts`), with tabs, and not one paragraph below the other.
- **A bar behind the first words of a line is drawn**, as behind "Part I" of Form W-9. A bar behind all of a text is its shade. Such bars do not count among the 150 lines above which a page is taken for a map, whose lines are left out.
- **One row that the tags name before those above it** goes to its place on the page. A table that goes down the page several times side by side stays as tagged.
- **How high a single line is** follows from the texts of its size with several lines. Fewer than three of these count only if they are set as usual (up to 1.3 times the size).
- **The letters of a formula** have numbers above FFFF. Word writes only the lower half into a PDF, four times for each letter, which says a letter of Korean. In a font for formulas (`Math` in its name) each is itself again, and once.

Since S45, with the layout alone:

- **A picture with a line of text that runs on over its side takes no room** and stands behind the text (`isUnderLines` in `looks.ts`), such as a large decorative letter. Text beside a picture ends before it. Not on a page with a text layer that nobody sees.
- **A stroke of more than 8 points is no line between rows** (`withoutStrokes` in `banded-grid.ts`). It is a bar of the design.

### Drawings

Charts, logos and boxes to tick are drawn with lines and shapes. Word has no such thing in a text, so since S43 each is **drawn as a picture at its place**, with holes where nothing is drawn. The rules are in `drawn.ts` (`drawingsOn`), and the looking and the drawing in `packages/pdf-core/src/blocks/` (`as-drawn.ts`, `drawings.ts`).

- **No text becomes a picture.** The letters are left out of the drawing and stand over it as text. What they say can be edited, and the check of the finished file counts it.
- What Word can say itself is no drawing: lines across, upright lines, shades behind text, the lines and shades of a table. A line of dots or dashes stays one, and its ends that a PDF draws once more as dots are left out.
- What was drawn over is not looked at: a line under a white shade is seen by nobody.
- **A picture that the page cuts is drawn as it is seen** (`cutOut`), whether by a shape, by a mask, or because only a part of it is let through. A large one gets the white of the page in its holes and is a JPEG, unless another picture lies under it: as a PNG it is many times as large.
- **What a mask is made of is no picture of the page.** The engine lists it among the pictures. Until S43 the black of such a mask stood in Word over photos that fade out, and made texts unreadable.
- The page is gone over once more for this, without drawing it, and only with the layout.
- Not kept: how colours mix with those below ("multiply"). The covers of some brochures live on it (USGS fact sheet 2020-3034, page 1).

Counted in S42 over 67 files with 4,772 pages (`reader.ts <folder> --layout`): `blocksProblems` finds nothing, 27 letters are missing and 20 are too many of 10,290,462, headers and footers included, as many as without the layout. Of 155,834 texts in 1,464 tables, 4,312 stand more than 4 points outside of their own cell; more than half of those are in two files of statistics from Jordan.

What it cannot do:

- A box around a paragraph that is no table comes as lines by themselves. Its shade is kept.
- On a page that was read by its places because of a chart, lines of the text beside it can come as headings.
- Two blocks of one column can stand beside each other, as in a form.
- A number that a header or footer has on one page alone is not known as the number of the page.

## Words that are parted

A word in Latin letters that is parted at the end of a line becomes whole again, and a hyphen that belongs to the text stays (`parted.ts`, tests in `packages/reading/test/parted.test.ts`).

- **What stands around the hyphen decides first.** "Ein- und Ausgabe" keeps the hyphen and gets a space. "Baden-" before "Württemberg", a digit on either side and a hyphen that breaks no line (U+2011) keep the hyphen. After an apostrophe it goes.
- **Between two small letters, or two capitals, the words of the whole file decide:** "porte-parole" or "porteparole", whichever stands more often within a line elsewhere. If neither does, the hyphen stays after small words such as "à" and "et" ("c'est-à-dire") and before what Portuguese and French hang on with a hyphen ("tornando-se", "eux-mêmes"). Otherwise it goes.
- A paragraph goes on where a line ends within a word, also where the next line is set in or out.
- A soft hyphen that the page shows is a hyphen like the others.
- **What stays wrong:** a word with a hyphen of its own that stands only once in the file ("franco-allemand") loses it. A word that is parted by the end of a page or a column is joined only where the paragraph is seen to go on.

Counts in five languages: `docs/studies/five-languages.md`.

## Text that is drawn twice

Some files draw a text twice, a little apart, to make it bold or give it a shadow. `packages/pdf-core/src/text/drawn-twice.ts` takes the second drawing away before anything else reads the letters. Only a run counts: three letters or more with the same step to the same letters before, to the end of the word. So "ll" and "لل" stay, and so do two numbers that cover each other in part. A second drawing that is a little wider than the first goes as well, since its steps grow little by little. `pdf-to-text` has the same rule. `node scripts/spikes/word/drawn-twice.ts` lists what goes: 10,156 letters on 36 pages of 10 public files.

## Pictures

- Each is drawn by itself, turned and cut as on the page, with every dot it has, up to 2,400 on the longer side.
- PNG if it has holes or at most 256 colours, otherwise JPEG at 92. The same picture is kept once.
- Left out: pictures under 12 points, and one that covers half of the page or more with 100 letters or more on it. With fewer it is a scan with a stamp, and stays.
- Charts that are drawn with lines are pictures only with the layout ("Drawings" above). Otherwise only their words come.
- **A picture keeps its holes**, from a mask as well as from a stencil. Until S42 both had a black ground, in the public tool too: the engine makes a ground opaque when it is given a value to clear with, and leaves the mask to whoever draws. Compared on 71 files (56 public ones, 7 with Arabic tables, 8 made ones), text and places are the same to the letter. 311 pictures in 19 files changed, 150 in 5 files are gone, which their mask hides whole and which were black boxes over the text before, and 28 faint shades in one file came back.
- A stencil is drawn in black, whatever its colour on the page: the engine does not say it here. A shadow that a file has as a picture of its own stays one. A stencil without a hole is an area of one colour and no picture (S43): two scans had such areas on 44 pages, unseen on the page and black in Word.
- **Black where the page is light** (S43): of 3,015 pictures in 117 files, held against the drawn page, 121 before and 31 now, in 9 files. They are shadows under photos, and the fades of a soft mask, which the engine hands out like a picture of the page. The price: the areas had parted the page of one scan of 1960 (IBGE), and three of its pages have a part of a table less now.

## No letter goes unsaid

Every letter of a page is in a block or in `leftOut`, but for the second drawing of a text. `scripts/spikes/word/reader.ts` counts it with the letters as the engine gives them, on the 56 public files, the 7 files of Arabic tables and the 4 made ones: 4,772 pages, 2,178 of them read by their tags.

| | |
| --- | --- |
| Letters | 10,290,462 |
| Missing | 27, on 7 pages of 4 files (S41) |
| Too many | 20, on 11 pages of 5 files |
| Pages that break the contract (`blocksProblems`) | 0 |

- **19 of the 27 are on page 2 of the population estimates of Jordan, and none is a letter that a reader would miss.** 13 are dots that the font names after another letter, 5 are the "ى" that became a "ي" with its dots, and one stands beside nothing. The 23 real letters that were lost there until S41, as in "ف" for "في", are read now, see `docs/tools/pdf-to-text.md`, "A last letter off its line".
- The others are one to four letters on a page: signs over each other in the text layer of a NASA scan, page numbers that are drawn twice, and labels of charts.

## How right it is

`truth.json` was written by a model from pictures of the pages. **It is not yet checked by a person**: the page for that is made (S40). The nine paragraphs behind the words that are right are all checked by the owner.

The 20 files of the study, beside its prototype with tags first. The rules were made with these files, so this is the best case:

| | Ten Arabic: prototype | Now | Ten others: prototype | Now |
| --- | --- | --- | --- | --- |
| Beginnings of blocks | 130 of 138 | 134 | 121 of 128 | 127 |
| Too many | 14 | 3 | 10 | 6 |
| Order | 120 of 128 | 123 | 103 of 105 | 104 |
| Headings, and wrong ones | 22 of 30, 1 | 22, 1 | 24 of 33, 2 | **23, 3** |
| Items | 33 of 36 | 36 | 9 of 9 | 9 |
| Tables, and right ones | 1 of 1, 1 | 1, 1 | 8 of 8, 7 | **6, 5** |
| False tables | 0 | 0 | 1 | 0 |
| Right to left | 120 of 130 | 134 of 134 | | |

The two rows that are worse:

- **Tables.** Two of the eight are not found and one has other rows or columns than `truth.json` says.
- **Headings.** "II. The Federation and the Länder" is a plain paragraph in the tags of the Basic Law, and its number makes it an item of a list. On the page of the consumer prices two more short bold lines are taken for headings.

**Pages that the rules had not seen** are the more honest numbers: four of every public file, `unseen.ts`. Do places alone say what the tags say? Tags are not always right, so this is agreement and not truth. The two columns do not have quite the same pages, since each reader used tags where it could:

| Pages without form fields | Prototype, 101 pages | Now, 105 pages |
| --- | --- | --- |
| Beginnings | 1,221 of 1,388 (88%) | 1,295 of 1,435 (90%) |
| Too many | 351 | 299 |
| Order | 1,184 of 1,293 (92%) | 1,233 of 1,335 (92%) |
| Headings, and wrong ones | 165 of 194, 102 | 165 of 193, 59 |
| Items | 330 of 403 (82%) | 341 of 416 (82%) |
| Tables, right ones, false ones | 21 of 37, 3, 32 | 28 of 41, 14, 6 |
| Right to left | 177 of 177 | 178 of 178 |
| Letters lost, all pages | 3,752 of 460,318 | 0 of 465,150 |

**Tables on every page that has them in its tags**, read by places alone and held against the tags (`tables/agree.ts`). It counts pairs of neighbouring cells. Again agreement, not truth:

| | S39, with the two faults of S40 mended | Tables by places (S40) | With the edges of tables (S42) |
| --- | --- | --- | --- |
| Pairs of the tags that are found | 13.0% of 186,477 | 80.3% of 186,482 | 82.4% of 187,668 |
| Pairs found that the tags have | 44.9% of 54,018 | 89.1% of 168,136 | 91.0% of 170,031 |
| Pages with nine in ten, with some, with none | 68, 266, 349 | 284, 296, 103 | 327, 253, 103 |
| Pages with a table that the tags do not have | 74 | 94 | 94 |

**Eight Arabic tables** of `truth.json` (`tables/score.ts`): 1,171 of 1,404 cells right by places alone and 1,188 with the tags (S42; 1,157 before). No person has checked this truth. Before the rules for tables it was 491 by places.

**Pages whose tables changed (S40):** 210 pages in 10 files. Of each file up to six were looked at, evenly spread, 53 in all, by a model and not by a person: 44 right in their body, 1 wrong (columns run together), 8 false. All 8 false ones, seven charts and a page of prose with shaded links, had a false table before too. The heads are often imperfect: a small table of their own, or lines of text above.

**Pages whose tables changed (S42):** 383. A model, not a person, looked at about 80 of them beside a picture of the page, evenly spread, and at about 35 more by their old and new rows. Worse or no better: ca9692ar p. 264, where text of the head that is drawn twice is now garbled in a cell, p. 55 and 101, two charts that now have the words of their axes, p. 257, and Publication 17 p. 97. No letter was lost or added.

On 24 pages with form fields, places find 488 of 1,678 beginnings. **A form is not for this reader**, and its pages have the note `form`.

```
PDF_TOOLS_BLOCKS=<folder>
node scripts/spikes/word/reader.ts <folder>
node scripts/spikes/word/yardstick.ts --files
node scripts/spikes/word/unseen.ts --pages
node scripts/spikes/word/tables/agree.ts <folder>
node scripts/spikes/word/tables/score.ts
```

The first writes the blocks of every file into the folder and counts letters, in a few minutes, and with `--layout` the layout too, with headers and footers counted on their pages. The others read them from there. `PDF_TOOLS_FILES` names the folder that has `public-files/` and `spike-files/`. `node scripts/spikes/word/time-blocks.ts` measures how long it takes, in about a minute, with nothing else at work. In S40: 21 ms a page for 354 pages without tags, 77 for 240 Arabic pages, 91 for 142 pages in three columns and 130 for 30 pages full of tables with tags. In S42: 89, 103 and 141 for the last three, and 96, 121 and 140 with the layout.

## Limits

- **Arabic printed by a browser in a font that draws its dots by themselves**, such as Noto Naskh Arabic, comes with signs for "unknown". Only the labels for copying name those letters, and the reader of blocks does not ask them yet. `pdf-to-text` does since S40, through `withLabels` (`docs/tools/pdf-to-text.md`).
- Without tags, a third of the tables of unseen pages are not found as tables, and half of those that are found have other rows or columns than their tags say.
- Two columns of a table that stand close together can come as one.
- A decimal number with a gap behind its point can become an item of a list in its cell ("182. 8", cb4474ar p. 170).
- A chart drawn with lines, with labels in its fields, can still come as a small table. So can links with a shade behind them.
- A table without figures and without lines is text.
- What is filled into the fields of a form is not read.
- A short bold line that is no heading is taken for one.
- A header that stands on one page only stays in the text. A title that is repeated at the top of the next page is taken for a header. So is a line of the head of a table that only the tags show (`mcs2024` p. 14 and 15: "Value (millions)").
- The logo of a header stays, as a picture.
- A picture made of several layers comes as several pictures.
- The brackets ﴾ and ﴿ come as round ones.
- Some Arabic words come without the space between them: 57 of `cb4474ar` have fifteen letters or more (167 before S40). Most of these are now two texts that lie over each other.
- Notes at the foot of a page are paragraphs at its end.

## The edges of a table

Built in S42, after faults that a person saw in finished files. The made pages are in `fixtures/table-edges.ts`, English and Arabic.

- **A row below the lines** (`rows-below.ts`). The total often stands under the last line. It belongs to the table if a figure stands under the figures of a column, if it is as near as a row, and if it has at most two names of 40 letters. At most four such rows: more are a table with lines around its head alone, and the words decide.
- **A line across all columns** parts the head from first rows without figures, and ends a table without other lines (`headAtLine` and `endAtLine` in `free-tables.ts`).
- **The second line of a cell** can begin with a bracket. The guess that a full line goes on below is made for the names of the rows alone. For other columns it joined rows in Arabic tables.
- **Text that stands upright** in a table whose text is level is in its cell. It was text in the margin until S42. Two lines of it beside each other are one name, also over two columns.
- Tags that call every cell a heading say nothing, and the table has no head.

## Tags that leave out a span

Some programs write a heading over three columns as one cell and do not say `ColSpan`. Of 728 tagged tables in the public files 33 have such short rows, and in 8 of them it is a first row with several headings. Until S42 the headings stood over the first columns. Now, only where a row is too short:

1. **The lines around the cells** decide (`cells-by-lines.ts`): each cell reaches to the nearest lines beside, above and below it. Two lines close together are one. The order of the cells in the tags says nothing, since some programs write it as they like. If the tags have every cell of most rows, more columns are only the room between two shades, and the lines are not used.
2. **Without such lines** the headings stand over the columns that they are nearest to.

