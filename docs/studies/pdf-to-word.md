# PDF to Word, Arabic first (S38)

Question: can a PDF become a Word file in the browser, with Arabic that can be edited, and what of it must be our own work?

**Answer:** yes, for ordinary text. MuPDF's own Word writer is not worth a custom build: its files hold Arabic letters in reverse and no mark for right to left. A throwaway prototype on the engine we already ship kept the order of the text in 120 of 128 places in ten Arabic files, and marked every readable paragraph it found right to left. The best source is one that the research did not name: **42 of our 56 public files carry tags**, which say what is a heading, a paragraph, a list and a table. Without tags, paragraphs and columns can be found from places. Tables mostly cannot, and forms should be refused.

Nothing of this is in the product.

## How it was measured

- **20 files, 25 pages.** Ten Arabic: the 9 public ones of S37 and a made one. Ten others: 9 public and a made one. Each made file has headings, paragraphs with numbers and a word in the other script, a ruled table, two kinds of list and two columns.
- **What is right** was written down from pictures of the pages by the model that made this study: 266 beginnings of headings, paragraphs, items and captions, and 9 tables. Six pages were judged mainly from a list of their lines. `truth.json` holds only kinds and places, no text. **Not yet checked by a person.**
- **Words** are held against the known text of the made files, and against S37's paragraphs for the nine Arabic pages. The owner checked them on 29 December 2026: six are right, three were written anew (S40) and **wait for a second look**. The Arabic counts below were made again after that. **`order.ts` and `yardstick.ts` also count numbers with their signs since S40.**
- **The prototype was improved with these same 20 files.** Its numbers there are the best case. So it also ran on 202 other pages, see "Pages it had not seen". They are the more honest numbers.
- **Text and order only. No picture of a result was compared.** LibreOffice is not on this computer, and Word was not opened.

What the columns below mean: a *beginning* is found when a block of the result begins there; *too many* are blocks that begin where nothing begins, such as a paragraph cut in two; *order* is how many neighbours still follow each other.

## The 20 files

Ten Arabic files:

| | Beginnings, of 138 | Too many | Order, of 128 | Headings, of 30 | Items, of 36 | Marked right to left |
| --- | --- | --- | --- | --- | --- | --- |
| MuPDF's text, no options | 105 | 206 | 80 | 0 | 0 | none |
| with `paragraph-break` | 107 | 219 | 80 | 13, and 13 wrong | 2 | none |
| with `segment`, `paragraph-break`, `table-hunt` | 68 | 126 | 76 | 5, and 12 wrong | 2 | none |
| with `structured` (tags) | 112 | 107 | 94 | 0, and 1 wrong | 20 | none |
| MuPDF's Word file | 27 | 175 | 47 | 0 | 0 | none |
| the same, `analyse=yes` | 55 | 305 | 57 | 0 | 0 | none |
| **Prototype, places alone** | 132 | 18 | 119 | 23, and 1 wrong | 33 | 117 of 132 |
| **Prototype, tags first** | **135** | **9** | **120** | 22, and 1 wrong | 33 | 120 of 135 |

The 15 without a mark are all in the WHO constitution, whose letters nobody can read (S37).

Ten others:

| | Beginnings, of 128 | Too many | Order, of 105 | Headings, of 33 | Items, of 9 | Tables, of 8 |
| --- | --- | --- | --- | --- | --- | --- |
| MuPDF's text, no options | 105 | 30 | 105 | 0 | 0 | 0 |
| with `paragraph-break` | 126 | 69 | 105 | 25, and 25 wrong | 6 | 0 |
| with `segment`, `paragraph-break`, `table-hunt` | 101 | 56 | 97 | 22, and 24 wrong | 3 | 7, 3 right, 5 false |
| with `structured` (tags) | 125 | 32 | 105 | 6 | 3 | 4, all right |
| MuPDF's Word file | 27 | 35 | 101 | 0 | 0 | 3, 1 right |
| the same, `analyse=yes` | 83 | 69 | 102 | 0 | 0 | 0 |
| **Prototype, places alone** | 120 | 10 | 103 | 24, and 4 wrong | 9 | 7, 4 right, 3 false |
| **Prototype, tags first** | **121** | **10** | 103 | 24, and 2 wrong | 9 | **8, 7 right**, 1 false |

- A table is *right* when it has the right number of rows and columns. Whether each word stands in the right cell was checked by eye for the made files only.
- For English, MuPDF's `paragraph-break` finds more beginnings than the prototype (126 against 121), but makes many more false ones.
- The one Arabic table is the made one. Both prototypes read it right, with its columns from the right. **No public Arabic table is among the 20.**

Words of the known text that come out right, in per cent. In brackets, those that also stand in the right order, where that differs:

| File | MuPDF's text | MuPDF's Word file | Prototype | Prototype, after S37's repair |
| --- | --- | --- | --- | --- |
| made, Arabic | 83 (75) | 8 (5) | 100 | - |
| WHO constitution | 0 | 0 | 0 | 96 |
| WHO A75/1 | 78 (76) | 19 (11) | 74 (72) | 74 (72) |
| WHO A76/4 | 60 (52) | 0 | 71 (63) | 96 |
| FAO `ca9692ar` | 60 (47) | 19 (12) | 93 | 100 |
| FAO `cb4474ar` | 52 (48) | 9 | 93 | 100 |
| IRS `p1ar` | 66 (56) | 14 (11) | 100 | 100 |
| USCIS `M-618-a` | 96 (91) | 0 | 100 | 100 |
| WIPO 450 | 95 (92) | 0 | 90 | 100 |
| WIPO 909 | 26 (14) | 4 (2) | 84 (80) | 86 (80) |
| made, English | 100 | 100 (73) | 100 | - |

What is still wrong after the repair is in the fonts, or letters set apart, not in the structure. **The repair of S37 belongs in front of this tool.**

## Pages it had not seen

`unseen.ts` takes four pages of every public file, spread evenly, without those above: 202 pages, 11 of them without text. The prototype was **not** changed after the first run, only the counting.

**Do places alone say what the tags say?** On the 125 pages where the prototype used the tags, they are the reference. Tags are not always right, and the first words of each block come from our own reader, so this is agreement, not truth.

| | 101 pages without form fields | 24 pages with form fields |
| --- | --- | --- |
| Beginnings | 1,222 of 1,386 (88%) | 168 of 1,452 (12%) |
| Too many | 344 | 121 |
| Order | 1,183 of 1,291 (92%) | 911 of 1,428 (64%) |
| Headings | 165 of 194, and 98 that are no headings in the tags | 26 of 93 |
| Items | 332 of 403 | 0 of 68 |
| Tables | 21 of 37 found, **3 right**, 33 false | 3 of 3 found, none right, 45 false |

The pages were parted by form fields after the first run had shown that forms caused most of the difference. All 125 together: 1,390 of 2,838 beginnings, 49%.

- **Paragraphs, order and lists** hold up without tags.
- **Tables do not.** Without tags they are a guess.
- **Forms** are no text in reading order. They should be refused.

**Is every letter in the Word file?** The file was opened again and its letters and digits counted against the page, without headers and footers. On 174 of 191 pages all were there, and none too many. On 11 only text was missing that stands on its side in the margin. Six had real faults:

- one page of a form was lost whole, 3,292 letters: its tags call all of it decoration;
- one table was written twice, 1,699 letters too many;
- two pages of a leaflet lost 123 and 66 letters that no tag holds. The prototype lets 2% go without a word. The product must not;
- two pages had 5 letters too many and 6 too few. Why was not looked into.

So **the check finds real faults**, and the product needs it, see "Proposal". It took three tries to count right: the numbers of a list are not text in Word, and our reader rightly writes the Persian ی of an Arabic text as ي. A check that does not know this raises false alarms, on 25 pages here.

## What MuPDF gives, and what must be ours

Version 1.28.6, as we ship it.

| | From the engine | Ours |
| --- | --- | --- |
| Letters, places, fonts, colours, lines | yes | - |
| Order of the letters in an Arabic line | broken for numbers and Latin words | `packages/reading` has it |
| Direction of a line | per letter only, through `walk` | ours, by its letters |
| Paragraphs | `paragraph-break` takes left to right for granted: the short last line of an Arabic paragraph becomes a list item | from places, by the direction of the line |
| Columns | `segment` parted the page of the made file only into top and bottom | our own finder |
| Tables | `table-hunt` finds ruled ones, but took two columns of text for a table, and gives Arabic columns from the left | ours; from tags where there are any |
| Headings, lists, tables with tags | `structured`, in the order of the file | joining them to the letters by place |

**A trap:** with `segment`, `structured` or `paragraph-break`, `walk` of the JavaScript binding passes over text without a word. Of 56,304 letters on the 25 pages it gives 4,984, 16,721 and 51,126. `asJSON` gives all of them, but without the look and direction of each letter. The prototype asks twice and joins the answers by place (`options.ts`).

**Tags** (`StructTreeRoot`) are in 42 of the 56 public files, 7 of the 9 Arabic ones among them. They were used on 125 of the 191 pages with text. Many files tag paragraphs but no headings, which then have to be found by size and weight.

## MuPDF's own writer

- It is not in the WebAssembly we ship. It was measured without building it, from the Windows package of PyMuPDF 2.1, which holds MuPDF 1.28.6 with the writer.
- **It cannot write right to left.** Its source (`docx.c` of the library `extract`) has none of `w:bidi`, `w:rtl` and `w:bidiVisual`, no lists and no heading styles. In the ten Arabic files its letters run from last to first, 839 of them in the made file as shapes instead of letters, and lines are held apart by line breaks inside few paragraphs.
- 39 of its 40 files break the schema of the format in at least one place, such as a line break inside a piece of text. Whether Word opens them all the same was not tried.
- With `analyse=yes` it writes 46,580 lines of debugging text for 20 files.

A build of our own would give us its faults, and the missing half would still be ours to write.

## The prototype

It wrote all 20 files; these three are meant for a look: `made-ar.docx`, `cb4474ar.docx` (a public report, two columns) and `gao.docx` (English, list and table). They are in `spike-files/word/out/ours-tags/` on the owner's computer.

| | Paragraphs, with those in cells | `w:bidi` | Runs with `w:rtl` | `w:bidiVisual` | Order against the PDF |
| --- | --- | --- | --- | --- | --- |
| `made-ar` | 33 | 33 | 37 | 1, its table | 18 of 18, and all words |
| `cb4474ar` | 7 | 8, one for the columns | 9 | no table | 6 of 6 |
| `gao` | 30 | 0 | 0 | 0 | 9 of 9 |

- All 40 files (tags first, and places alone) pass the schema of the format (ISO 29500, with a checking script that is on the owner's computer and not in this repository) and open in `python-docx` 1.2.0. They have 3 to 6 KB.
- Written: headings, paragraphs, lists with real numbering, tables, columns, bold, italic, colour, size. Not written: pictures, links, footnotes, headers and footers, fonts, merged cells.
- The writer is about as small as it sounds: XML and a ZIP by `fflate`, which we have. **No new dependency.**

## Not measured

- How a result looks: not in Word, LibreOffice, Google Docs or Pages.
- Browsers and phones: everything ran in Node 24.19, the times below too.
- Files over a few pages: paragraphs that go on across pages, and one set of headings for a whole book.
- Scans, Persian, Urdu and Hebrew, vertical text, and public Arabic tables.
- Other converters. Nothing was uploaded anywhere.
- The layout models inside PyMuPDF's package (7 to 8 MB each). Their licence was not checked.

Time and memory, first 50 pages of a file, from `node scripts/spikes/word/timing.ts`, alone on the computer, in three minutes. The lowest and the highest of four public files:

| Options | ms per page | Most memory, MB |
| --- | --- | --- |
| as `pdf-to-text` | 2.9 to 12.7 | 119 to 161 |
| `vectors` | 3.0 to 13.9 | 119 to 163 |
| `paragraph-break` | 3.2 to 13.2 | 118 to 164 |
| `segment` | 11.0 to 41.9 | 118 to 164 |
| `table-hunt` with both | 13.0 to 45.9 | 118 to 166 |
| `structured` | 2.9 to 13.0 | 118 to 162 |
| the whole prototype | 62 to 343 | 316 to 621 |

Memory is that of the whole process. The prototype was written to be thrown away, not to be fast: at its slowest, 100 pages would take 34 seconds, if the rest of a file is like its first 50 pages.

## Found on the way: a fault of `pdf-to-text`

The public tool mixes two columns when one of them begins with a short heading. On page 2 of the made files, 128 of 138 Arabic words and 166 of 187 English ones come in the right order; with the column finder of the prototype, all do (`order.ts`). The cause: `columnsFrom` in `packages/reading/src/lines.ts` takes the gap from the first line that has two parts. Worth correcting for itself, whatever is decided here.

## Proposal

**Build it, on our own code, Arabic and English from the first day.** No custom MuPDF build.

**A first version holds:**

1. S37's repair of Arabic fonts first, then the tags where they hold every letter, and places otherwise.
2. Headings, paragraphs, lists, one and two columns, bold, italic, colour and size, all marked right to left where they are.
3. Tables that have tags, or lines around every cell. Any other becomes lines of text with tabs, and the result says so.
4. Pictures at their place in the text, as pictures.

**It leaves out, and says so before the button is pressed:** scans (until text recognition exists), forms, and fonts that nobody can read. It promises text to edit, not the same look.

**It checks itself:** it opens the finished Word file again with code that shares nothing with the writer, and holds the letters and digits of every page against the PDF, with the numbers of its lists.

- A page with too few or too many is made again from places alone.
- If it still differs, that page is named in the result. **A tool that converts should not refuse the whole file for one letter,** unlike one that promises to remove something (D-181).
- The order inside a line cannot be checked like this. That stays with tests on made files.

**Sessions, an estimate:** four.

1. Columns and paragraphs into `packages/reading`, with both faults of `pdf-to-text` (here and in S37) corrected. This helps the public tool at once.
2. Tags and tables, joined to the letters, and the writer.
3. The tool, its check, pictures, texts and tests.
4. A trial on staging in Word with real files, and the corrections.

S37's repair is not in this count. Without it the tool works, but three of the nine Arabic pages stay below 85% of the words, and a fourth has none.

**Before the first session:**

- A person who reads Arabic opens the three files above in Word, and checks the paragraphs of S37.
- The owner decides: is a file that names the pages with differences right, or should there be no file?
- Five to ten public Arabic files with tables are added to the yardstick.

## The scripts

In `scripts/spikes/word/`, to run in this order. In a second worktree, `PDF_TOOLS_FILES` names the folder that has `public-files/`.

| Command | What it does |
| --- | --- |
| `node scripts/spikes/word/made.ts` | prints the two made files, with and without tags |
| `mupdf-docx.py` | MuPDF's writer, see its first lines |
| `node scripts/spikes/word/convert.ts [name]` | the prototype; with a name, prints the blocks |
| `node scripts/spikes/word/yardstick.ts --files` | the tables of the 20 files |
| `node scripts/spikes/word/unseen.ts --pages` | the pages not seen before, and the count of tags |
| `node scripts/spikes/word/order.ts` | the columns of `pdf-to-text`, and the text after S37's repair |
| `node scripts/spikes/word/options.ts`, `marks.ts` | letters per option, marks per Word file |
| `node scripts/spikes/word/timing.ts` | time and memory; `--tiny` only tries it |

Used for the study only, not in the product:

| What | Size | Licence | Address |
| --- | --- | --- | --- |
| PyMuPDF 2.1, Windows package | 63,020,050 bytes | AGPL-3.0 or commercial | https://pypi.org/project/pymupdf/2.1/ |
| Source of MuPDF 1.28.6, read | - | AGPL-3.0 or commercial | https://github.com/ArtifexSoftware/mupdf |
| Source of `extract`, commit `8750ac39`, read | - | not checked by itself | https://github.com/ArtifexSoftware/extract |
| `python-docx` 1.2.0, `lxml` 6.0.2, `defusedxml` 0.7.1 | not noted | MIT, BSD-3-Clause, PSF | https://pypi.org |

## S39: Reamkit, and Arabic tables

### Reamkit 1.40.1

Reamkit, tried in S38 for the other direction (`office-to-pdf.md`), also turns a PDF into a Word file. Over the same 20 files, with the same yardstick:

| Ten Arabic files | Beginnings, of 138 | Too many | Order, of 128 | Headings, of 30 | Items, of 36 | Marked right to left | Table, of 1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MuPDF's Word file | 27 | 175 | 47 | 0 | 0 | none | 1, and 1 false |
| Reamkit, places alone | 46 | 103 | 39 | 7, and 3 wrong | 0 | none | 1, and 7 false |
| Reamkit, tags first | 41 | 115 | 34 | 4, and 2 wrong | 0 | none | 1, and 2 false |
| **Prototype, tags first** | **135** | **9** | **120** | 22, and 1 wrong | 33 | 120 of 135 | 1 |

| Ten others | Beginnings, of 128 | Too many | Order, of 105 | Headings, of 33 | Items, of 9 | Tables, of 8 |
| --- | --- | --- | --- | --- | --- | --- |
| MuPDF's Word file | 27 | 35 | 101 | 0 | 0 | 3, 1 right |
| Reamkit, places alone | 114 | 63 | 102 | 8, and 2 wrong | 0 | 1, right, 16 false |
| Reamkit, tags first | 122 | 64 | 102 | 9 | 0 | 4, all right, 11 false |
| **Prototype, tags first** | 121 | 10 | 103 | 24, and 2 wrong | 9 | 8, 7 right, 1 false |

Words that come out right, in per cent, in brackets also in the right order, places alone: `made-ar` 35 (25), constitution 0, `ca9692ar` 62 (53), `cb4474ar` 73 (66), `M-618-a` 92 (23), WIPO 909 22 (12), `made-en` 100. The files are gone, so the four pages whose paragraphs changed in S40 could not be counted again and were taken out.

- **It is not usable for Arabic.** It writes no mark for right to left at all, neither here nor in four whole Arabic files, and most Arabic lines have their letters from last to first.
- For English text it is about as good as the prototype at beginnings, and worse at headings, lists and false tables. Items keep their number as text.
- Its licence would allow it: MIT, and so are its nine dependencies. It embeds the fonts of the PDF in the Word file where a flag in the font permits that. Whether a font's licence permits it too is another question, and we would not do it.
- Where it is given pages, they were cut out of the file with their tags pruned to match, since it only converts whole files.

`node scripts/spikes/word/reamkit.ts <folder with node_modules> <PDF_TOOLS_FILES>/spike-files/word/out`, then `yardstick.ts --files`. **So we go on with our own code.**

### Eight Arabic tables

Seven public files with Arabic tables, from the WHO, its office for the Eastern Mediterranean, the statistics offices of Jordan and Oman, and the UN Statistics Division. They have a list of their own, `scripts/spikes/word/tables/addresses.txt`, so that "the 56 public files" stay 56. Five of the eight tables are read from the right, three hold Arabic at the right and English at the left.

- **What is right** was read from pictures of the pages by the model that made this study: the edges of rows and columns and the cells that cover others, drawn over the pages and looked at. **Not yet checked by a person.** `truth.json` there holds places alone.
- A cell counts as right when its first word stands in its row and column.

| | Rows and columns right, of 8 | Cells right, of 1,404 |
| --- | --- | --- |
| Prototype, tags first | 4 | 1,288 (92%) |
| Prototype, places alone | 2 | 270 (19%) |
| Reamkit, tags first | 1 | 193 (14%) |
| Reamkit, places alone | 0 | 0 |

- Six of the seven files have tags. **With tags Arabic tables come out nearly right, without them hardly at all.** The seventh, WHO EB144/5, has lines around every cell and no tags: 2 of 55 cells.
- What is wrong with tags: rows too many, since some files tag the title, the source or an empty line as a row (3 tables), and heads whose cells cover others, which the prototype does not know.

`node scripts/spikes/word/tables/fetch.ts`, then `node scripts/spikes/word/tables/score.ts`. With a folder of .docx files, it scores those too.
