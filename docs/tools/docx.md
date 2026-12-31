# Word files: the writer and its check

`packages/pdf-core/src/docx/` turns the blocks of a document (`packages/reading/src/blocks.ts`) into a Word file, and checks the finished file. The tool `pdf-to-word` uses it (`docs/tools/pdf-to-word.md`). It needs no engine and no package but `fflate`. The study is `docs/studies/pdf-to-word.md`.

- `writeDocx(document)` gives the bytes.
- `writeDocxFile(document, shelf)` gives the same file as a `Blob`, around pictures that were put aside in blobs, so that no two of them are in memory at once. The ZIP is our own (`write/zip.ts`): XML is deflated, pictures are stored as they are.
- `checkDocxFile(file, pages)` is the check of such a file. It reads the list at the end of the ZIP and only its XML.
- `checkDocx(bytes, pages)` opens them again and gives the pages that differ from the PDF. It shares no code with the writer: `write/` and `read/` never import each other.

## What the file keeps

| Of the PDF | In Word |
| --- | --- |
| Headings | Styles `Heading1` to `Heading6`, so that the navigation of Word finds them |
| Paragraphs | One each, without line breaks. One that goes on over the end of a page or column is put together |
| Size, bold, italic, colour | The most common look goes into the styles, and a run says only what differs |
| Lists | Numbers that Word counts itself, on up to nine levels |
| Tables | Cells over several rows and columns, widths, rows of the head, which Word repeats on each page |
| Pictures | In the line, once in the file however often they show, with their description |
| Columns, size of the page | Sections. A page over 22 inches is made smaller, since Word opens none |

This is the text alone, `write/`. Not kept in it: fonts (Calibri, and Arial for Arabic), margins, lines and shades of tables, places on the page, headers and footers. The other writer keeps them, see "Keeping the layout". Light letters are written black, because the ground they stood on is gone.

## Right to left

- Paragraphs have `w:bidi`, runs `w:rtl`, tables `w:bidiVisual`, and sections with columns `w:bidi`. Bold, italic and size are written twice (`w:b` and `w:bCs`), since Word reads the second for Arabic letters.
- `w:jc="right"` is the end of the line in both directions: Word turns it round in a paragraph from the right.
- A run is split where the direction changes. A space or a sign takes the direction of the words on both sides, or that of the paragraph.
- A number that runs from the left keeps its parts together: "1 625,1" gets a space that breaks no line. With an ordinary one, an Arabic paragraph shows "625,1 1".
- A number with a slash has a run of its own without `w:rtl`: 15/06/2026, 3/4, ٤/٧٦. In a run with it, Word turns the parts round at the slash (seen in Word, S41). The signs and spaces beside it stay with the paragraph.

## Numbers of lists

- A list goes on until Word would count something else than the page shows. Only then a new one begins. So whoever adds an item gets the right numbers.
- A label that Word cannot count stays text, with a tab.
- **Word files have no format for ١ ٢ ٣.** `hindiNumbers` in ISO 29500 is १ २ ३. We write `decimal`: Word counts right, and shows 1 2 3 as long as its setting "Numeral" is as Word sets it at first (seen in S41). LibreOffice shows 1 2 3 too. `node scripts/spikes/word/numbers-in-word.ts <file>` makes a file with the other ways. In Word none of them shows ١ ٢ ٣.

## Pages

Each page of the PDF begins with a bookmark, `Page_1`, `Page_2` and so on, also in the middle of a paragraph and for an empty page. Word breaks lines elsewhere, so a page of the PDF begins a new one in Word only after a page that was less than about 60 per cent full, before a heading of the first level, or when the size changes.

## Keeping the layout

A second writer, `layout/` (S42), for the same blocks when the reader was asked for the layout (`{ layout: keepsLayout }`). `writeLayoutDocx` and `writeLayoutFile` stand beside the two above. The two ways are apart in files, so that a build without the layout has none of its code, and the text alone cannot change with it. They share what makes XML: `write/xml.ts`, `runs.ts`, `lists.ts`, `package.ts`, `zip.ts`.

Everything below about Word was measured in Word 16, in files with the compatibility mode 15, by the places in the PDF that Word makes. None of it comes from the standard.

| File | What it does |
| --- | --- |
| `plan.ts` | Which pages share a section: the same size, margins, columns, headers |
| `arrange.ts` | Which blocks stand one below the other, and which get a place of their own |
| `flow.ts` | Paragraphs, lists, lines and pictures, each at its height on the page |
| `table.ts` | Tables, also over several pages |
| `fit.ts`, `fonts.ts`, `font-widths.ts` | Fonts, and where lines end |
| `chart.ts` | Tables that are a part of a chart |
| `drawings.ts` | What hangs at a place on the page: pictures, lines, boxes with text |
| `body.ts` | Pages, columns, headers and footers, put together |

### Fonts

No font is embedded. A font by a name that Word brings with it keeps this name, the 14 fonts of every PDF reader get their usual stand-ins (Helvetica: Arial, Times: Times New Roman, Courier: Courier New), and any other the one of a few that is nearest in width, by kind: with serifs, without, or all letters as wide. Its letters are then drawn wider or closer (`w:w`, 62 to 118 per cent) until words are as wide as on the page. `font-widths.ts` holds the widths of the fonts of Word, numbers only. A font is one with letters all as wide if it is, whatever the file says of it (S44): the columns of code in FIPS 197 were written in Cambria, too wide for their cells. An ordinary sign in Symbol or Wingdings, such as a bullet that the PDF names, is written in Arial: in the font of signs it is an empty box.

### Lines

A line more moves everything below it, so `fit.ts` breaks each paragraph as Word will, before Word does. The reader says where the lines ended (`lineEnds`). In this order it takes the first that gives the same lines:

1. The paragraph as it is, with letters up to 3 per cent closer or wider.
2. A side of its own (`w:ind`): the next word did not fit, so the room was between the longest line and the shortest with one word more.
3. A break (`w:br`) after a line that ended although the next word had room, as in an address. Only there.
4. Letters up to 14 per cent closer or 8 wider.

Since S44:

- **A text has at least the room of its longest word**, and 2 per cent more. Word parts a word that is a hair too long, such as the numbers at the side of a chart.
- **Lines that all end at one place are flush with it.** Drawn from the other side, each ends a little elsewhere.
- **Letters are counted as wide as Word is told.** It takes whole hundredths, so 99 of a font drawn at 76 are 75, and not 75.24.
- **Arabic words are up to 1.2 hundredths wider in Word than the figures of its own fonts say.** Of two widths that end the lines alike, the one that still does so with this room is taken. Not for a font that is known from the file alone, such as Simplified Arabic: those came out narrower. Measured again on lines by themselves (S45), Arial and Times New Roman are within half a hundredth of the figures, in Arabic too, so the rest comes from elsewhere. The rule stays, since it does no harm.
- A tab that leads to the side of its column stands a tenth of a point inside. A twentieth of a point past it, the dots before a number took a line of their own.
- An item whose sign is no text of the page keeps the room for the sign.

Since S45:

- **The digits of an Arabic text name their font for both kinds of letters.** Word writes 0 to 9 in a run from the right in the font for Latin letters, and not in the one for Arabic. The file named only the second, so digits came in Calibri, however wide they were measured. They have a run of their own now, with the font that is nearest to the digits of the page.
- **Letters set closer are as wide as Word draws them**: the whole hundredths that Word takes are looked at for each font before a line is said to fit.
- **Where a line too many would be left, letters may stand up to 20 per cent closer** instead of 14, if at least one line then ends as on the page. In a full column one line more is a page more.

Text between tabs is drawn as close as 65 per cent, because a word that passes its tab goes to the next one. Where it passes it all the same, a space stands for the tab. Text of one line runs on over the side instead of making a second. Where every line has a break of its own, the whole side is free. In justified text Word takes one more word by making the spaces narrower, by a quarter at most, and only by less than half of what they would grow without it.

Raised and lowered letters keep their own size, with `w:position`. Word's own superscript would draw them smaller once more.

### Places

The room above a block is what lies between it and the end of the last one, so a block that comes out too high does not move all others. Lines have an exact height, and Word puts the letters on a line at four fifths of it. Word leaves out the room above the first paragraph of a page after a page break, so an empty paragraph holds it.

Text in Word runs from the top to the bottom. Of two blocks beside each other the larger stands in the text, and the other in a box without lines at its place on the page (`wps`, anchored in the first paragraph of the page). Pictures that text stands on are anchored behind it. A list whose items stand beside each other is taken as two. Text that reaches over the edge of its page hangs there, or it would begin a new page.

Since S43:

- **The words of a drawing** that stand beside each other each get their place, as on the chart, because a line of text would break them. Those of a drawing as large as the page stay in the text.
- Pictures lie over each other in the order in which the page draws them (`layer`), and lines and texts over all of them. Word goes by the number of each (`relativeHeight`), but it does not keep the order of small ones: the numbers begin where Word's own do (S43, tried in Word).
- **Text flows around a picture only where a text of several lines reaches over it** (S44). A text at its side has its own place, and the picture lies behind it: Word breaks a line for want of room there. Word also bends a line that merely touches the edge of such a picture. On a form of the VA that broke a heading in two and gave an empty page.
- A line that stands lower than where the next part of the page begins hangs at its place. In the text it would push that part down.
- A table of small letters stays in its column: a wide block becomes a part of its own only if less than half of its height is beside the columns.
- Upright text in a cell stays upright (`w:textDirection`), and makes no row higher.

Since S44, each from a page that became two in Word:

- **What stands in one row of the page is one line** of the text, with tabs, also where its parts are set a little higher or lower. As paragraphs one below the other they made the page longer.
- **A line that reaches over the side of its page hangs there.** In the text Word gave it two lines.
- **A picture that ends within 12 points of the lower edge of its page hangs there**, such as the photo of a cover. Word wants room below a picture in the text, and set it on the next page.
- **The grid and the numbers of a chart are no table** (`chart.ts`): one that lies on a drawing, without shades, with words across each other in two cells or more. Its words and its lines each get their place.
- **Bars behind words are drawn as bars**, as wide as on the page, and not as the shade of a paragraph (the parts of Form W-9).

Since S45, each again from a page that became two:

- **A row that came out too high takes the room from the rows below it**, as far as they have some, and then from what follows the table.
- **A table that lies on a chart keeps its shade and its lines, and its words get their places** (`isNet` in `chart.ts`). It is told by rows that are lower than their own letters: at least three, and three in ten. No row of a real table is. Of all tables in the 56 public files two are such.
- **A picture in the text that another is drawn on hangs with it.** What hangs behind the text is covered by a picture that stands in it, such as the logo on the photos of a cover.
- **Scraps that would push a page over its end get their places.** The writer adds up how high the page will be in Word. Only if that is past the end, short lines beside others hang at their places, and all other text stays in the text.

### Pages

Each page of the PDF begins a page: with `pageBreakBefore`, with a section where size, margins, columns or headers change, or with a break inside a paragraph or a table that goes on. So a page that comes out too long gives one page more, and does not move the pages after it out of step. The lower margin leaves room for one or two lines more than the page had, and without a footer down to 2 points from the edge (S44).

Headers and footers are parts of the file, with `PAGE` and `NUMPAGES`, one for the first page, and for pages with an even number where these differ. Where one reaches close to the text, the margin is negative: Word then keeps the text at its place, whatever the header needs. That takes a number below zero: with a margin of 0 it makes room for them.

A section has one distance to the edge for all its headers. Where the one for odd pages begins lower than the one for even pages, it holds the difference itself, as room above its first line.

**LibreOffice takes the room of a footer from the page** (S43): with a margin below zero a footer has a fixed height there, and what stands out of it is cut off. So a number at the right edge of a footer stands behind a tab that aligns to the right, or in a box with room for more digits, and not more than 26 points are left below the text. This follows the standard and what LibreOffice says of itself. LibreOffice is not on this computer, so nobody has seen it there.

If pages with an even number have headers of their own, Word puts an empty page between two pages whose numbers are both even, or both odd. So where the numbers begin anew like that, no page has headers of its own for even numbers, and each change of the header is a section.

### Tables

The margins of cells are written as zero or as they are, never left to the style. `w:trHeight` does not count the margins of the cell and its upper line. Lines between two columns are centred on the edge, and those between two rows are not. Word hides text that runs over the side of its cell, so there it stays inside: text of one line may use the margins of the cell, and the edges of columns are moved to where they cut the fewest texts. A text that does not stand in its cell on the page gets a box at its place. Borders and margins of a cell turn round with `w:bidiVisual`, the borders of a paragraph do not. An empty cell has no margins at its sides: Word makes a cell as wide as its margins, and takes that from the others of the row (S44). Nor has a cell that is narrower than its margins (S45): the tags put a text there that stands elsewhere and hangs at its place, and the cell that was left pushed ten columns aside. Columns of 1 to 15 points without text keep their width in Word (measured). Two tables that touch become one, so a tiny paragraph stands between them. A text that stands below its own row in the PDF gets no room above it: tags can name rows that the page does not draw, and each would be a page high.

### Not kept

How colours mix with those below them, text at an angle, letters with an outline. A page that was recognised from its picture has no layout but the places of words, so a scan is always written as text alone.

## The check

It counts the letters and digits of each page in the file, and holds them against the text of the page less what was left out. The numbers of lists are no text in Word, so it computes them as Word does. For each page that differs it says how many are missing, how many are too many, how many items would get a wrong number, and how many rows and texts of its tables are not as on the page. Never which: nothing of the document goes into a message. By the decision of the owner it never refuses a file; the tool names the page.

It raises no alarm for these, and a test holds each: numbers and signs of lists, headers, footers and text in the margin, ی and ي, ک and ك, Persian digits, letters stored as shapes, joined letters, vowel marks, stretched words, hyphens at the end of a line, and ١ ٢ ٣ that Word counts as 1 2 3.

**Rows and cells of tables** (`read/tables.ts`, S42). It reads the tables of the finished file and holds each against the letters and the lines of its page. It shares no code with what finds tables. The check of Excel files uses the same.

1. A table is where the texts are that both it and the page have once. It needs such texts in two rows and two columns. One that is not in the order of the rest is left out: the same number can stand in another table.
2. **Inside** that place, every text of the page must be in a cell, also one that stands upright. A figure must be there as often as on the page.
3. **Right above and below** it, a line is a row if it is as near as the rows are to each other, has two texts or more, all shorter than 45 letters, and a figure that stands under the figures of a column. A sentence, a note and the number of a page are none.
4. A row of the file is **two rows of the page** if a line of the page runs through it, with texts of two columns above and below.

Marks of notes, also on a line of their own in the cell, words without room between them, "1 234" for "1,234", years in the order of an Arabic line, and the numbers of items, which Word writes itself, are no difference. A table whose texts all stand on the page more than once is not looked at. On 1,407 tables of the public files about five of 39 named pages are false alarms (`docs/tools/pdf-to-excel.md`, "What was tried").

It does not see text in a wrong order, a wrong direction, or a table with its cells in the wrong columns.

## What was tried

`node scripts/spikes/word/checked.ts [folder]` writes 239 pages of 84 samples with what the prototype of S38 found on them, and checks them (S39):

- Against the blocks that went in, no page differed.
- Against the PDF, 27 pages did. In 14 files we looked at a page or more, and each time the words did differ: headers that the prototype drops without saying so, a table taken twice, mixed columns.
- The eight Arabic tables of the study lose nothing in writing: 1,288 of 1,404 cells right, as in the blocks that went in.
- All files kept the schema of ISO 29500 and opened in `python-docx` and LibreOffice. In Word too, since S41: `docs/tools/pdf-to-word.md`, "In Word".

`node scripts/spikes/word/write.ts <folder>` writes three documents made by hand (`made.ts`), with every kind of block. `node scripts/spikes/word/time-docx.ts` measures writer and check; run it alone.
