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

Not kept: fonts (Calibri, and Arial for Arabic), margins, lines and shades of tables, places on the page, headers and footers. The blocks do not hold them, or leave them out. Light letters are written black, because the ground they stood on is gone.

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

## The check

It counts the letters and digits of each page in the file, and holds them against the text of the page less what was left out. The numbers of lists are no text in Word, so it computes them as Word does. For each page that differs it says how many are missing, how many are too many, and how many items would get a wrong number. Never which: nothing of the document goes into a message. By the decision of the owner it never refuses a file; the tool names the page.

It raises no alarm for these, and a test holds each: numbers and signs of lists, headers, footers and text in the margin, ی and ي, ک and ك, Persian digits, letters stored as shapes, joined letters, vowel marks, stretched words, hyphens at the end of a line, and ١ ٢ ٣ that Word counts as 1 2 3.

It does not see text in a wrong order, a wrong direction, or a table with its cells in the wrong places.

## What was tried

`node scripts/spikes/word/checked.ts [folder]` writes 239 pages of 84 samples with what the prototype of S38 found on them, and checks them (S39):

- Against the blocks that went in, no page differed.
- Against the PDF, 27 pages did. In 14 files we looked at a page or more, and each time the words did differ: headers that the prototype drops without saying so, a table taken twice, mixed columns.
- The eight Arabic tables of the study lose nothing in writing: 1,288 of 1,404 cells right, as in the blocks that went in.
- All files kept the schema of ISO 29500 and opened in `python-docx` and LibreOffice. In Word too, since S41: `docs/tools/pdf-to-word.md`, "In Word".

`node scripts/spikes/word/write.ts <folder>` writes three documents made by hand (`made.ts`), with every kind of block. `node scripts/spikes/word/time-docx.ts` measures writer and check; run it alone.
