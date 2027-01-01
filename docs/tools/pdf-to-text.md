# Text out of a PDF, in the order in which it is read

How `pdf-to-text` works, and the package that `compare` and later tools share. Code: `packages/reading` (the rules, which know nothing of PDF files), `packages/pdf-core/src/text/letters.ts` (letters and their places, from the engine) and `read-text.ts`. Tests: `packages/reading/test/`.

## The way of a page

1. **Letters** with their place, size and direction. Text turned by any angle is turned back. Up to two degrees count as straight, for scans.
2. **Clusters:** marks go to their letter, both letters of one shape (lam-alef) stay together, and shapes (U+FB50 to U+FEFE) become letters.
3. **Large first letters** go to the first of the lines beside them, see below.
4. **Lines** by the height of the baseline, and parts of a line where the gap is wide. Letters more than six times as large as others are never in one line with them, see "Large letters behind the text".
5. **Columns**, where an upright strip without letters has text on both sides, see "Columns". Otherwise wide gaps are cells of a table, with tabs.
6. **Direction** of each line: that of the page, unless its own letters clearly say otherwise.
7. **Order:** what the bidirectional algorithm (UAX #9) did for the eye is undone, for words, numbers, dates, amounts, addresses, percent signs and brackets.
8. **Language:** fonts such as Arial, Tahoma and Times have one shape for ي and ی, ه and ھ, ك and ک, and most digits. A file then names the wrong one. Letters that only Persian or Urdu use speak for those, ة, إ, أ and the article for Arabic: line by line, and for the whole file where a line says too little.

## How right it is

Wrong letters and words in per cent, all from synthetic text. `evidence.test.ts` fails when a number gets worse.

| Set | Letters | Words | S21 |
| --- | --- | --- | --- |
| Files of our own tools, 14 documents | 0.8 | 1.4 | 0.8 / 1.4 |
| Printed by Chromium, the same | 0.9 | 1.8 | 0.9 / 1.8 |
| As old software writes | 1.0 | 5.9 | 1.0 / 5.9 |
| Unseen, the texts of S21 in four fonts | 0.3 | 1.4 | 1.6 / 8.0 |
| **Unseen, new texts of S22 in four fonts, first run** | **0.1** | **0.7** | |
| **Unseen, new texts of S39 in four fonts** | **0** | **0.1** | |
| Persian and Urdu | 1.8 | 8.5 | |

- The new texts were written before the rules were. One rule was corrected after their first run (a line that starts with one Arabic letter before Latin words), and they now have no errors. So they are no longer unseen: the next change of the rules needs new ones.
- The texts of S39 have two columns with short headings, a table with columns below it, and slanted text. They were written before the rule for columns was. The reader before it had 17.8 and 24.1 per cent wrong. The one word that is still wrong is a telephone number that the browser parted at the end of a line. The limits of the rule were chosen on the public files, and this set was looked at while they were: so its number is no first run.
- `fixtures/reading/capture.ts` prints the texts with Chromium and the fonts of Windows, and writes down only letters and places. CI needs neither.
- **Of real files, only the public ones were read** (`scripts/public-files/`). The test library is empty. That criterion of `SPECS.md` 11.2 stays open.

## Large letters behind the text

WIPO 450 has letters of up to 372 points behind its text, as decoration. Letters counted as one line when they were apart by up to a third of the size of the larger one, so the large letters pulled several lines into one unreadable line. Now letters more than six times as large as others are never in one line with them. Letters under a point are left out of this: forms of the IRS have words for an index of a hundredth of a point, whose size says nothing.

Six was counted, on all 4,294 pages of the 56 public files:

| Rule | Pages that read differently | Of them outside WIPO 450 |
| --- | --- | --- |
| Distance up to three times the smaller size, as the study proposed | 11 | 2. Seven pages of WIPO 450 still mix lines |
| Distance up to the smaller size | 36 | 25. Raised numbers and large brackets leave their line |
| Never above 8 times | 16 | 2. One page of WIPO 450 still mixes lines |
| **Never above 6 times** | **19** | **5** |
| Never above 5 times | 23 | 9. Two forms read better, one line of `M-618` worse |

- Of the 19 pages, 14 are in WIPO 450. Their lines can be read again, and the numbers of pages stand apart from the decoration. On page 3 two columns that came one after the other now come as cells of a row.
- Outside of it a mixed line of PLOS Medicine can be read. In the report of the USGS the dot of a legend stands above its word. Three pages of the NASA scan hold signs without a meaning, before and after.
- The paragraph of the study on page 7: 29 of 49 words before, 49 of 49 after, and 73 of 73 with the paragraph as it was written anew in S40. On the other eight Arabic pages the correction changed no count.
- `node scripts/public-files/texts.ts --save=<folder>` keeps the text of all these pages before a change, and `--against=<folder>` shows after it which lines came and went. Each takes well under a minute.

## A last letter off its line

The statistics of Jordan draw "في" as one shape, with its dots by themselves. The font names the dots under it "ي", gives them no width and sets them a third of the size below the line. No letter on that line was near, so "في" came as "ف", "التي" as "الت". Now a letter without a width goes to the shape that it stands under or over, up to 0.4 of the size off the line (`giveToShapeAround` in `packages/reading/src/clusters.ts`). Under a "ى" it makes a "ي".

- Two pages of the 4,764 read differently, both better: 23 words of page 2 of the population estimates, and two of the bulletin of Oman (page 34). Both were looked at beside their pictures.
- **What that font still gets wrong:** other dots are named by the word they were first used in. The dot of "ف" is called "ن" and the three of "ث" "ر". They stand half of the size off the line, and are left out, or "في" would be "فني" and "أكثر" would be "أكبر". So "أكثر" is still "أكب", and "النسبي" comes as "النستر".

## Text that is drawn twice

Some files draw a text twice, a little apart, to make it bold or give it a shadow. It was read as "ddoollllaarrss". Now the second drawing goes before the rules see the letters, by the rule that the reader for Word has had since S40, in one place for both: `packages/pdf-core/src/text/drawn-twice.ts`, explained in `docs/tools/pdf-to-blocks.md`.

Two things were added to it, for both readers:

- **A second drawing that is a little wider** moves away from the first letter by letter. The report of the EIA has it 0.35 of a letter apart after a few words, and the rest of the line stayed doubled. A run that is known goes on as long as its steps grow little by little.
- **A letter without a width that comes before its shape**, as in "في" drawn from the left, goes with that shape and not with the one before.

18 of the 4,764 pages read differently: 12 of the EIA, 2 of the IPCC, 3 of the FAO and 1 of the USGS. All lines that changed were read, and five pages looked at beside their pictures. All are better. What is still doubled: short texts such as "--22..33", since fewer than three letters, or the same one again, stand over each other by chance too, and half of one line of the EIA (page 24).

`compare`, `redact` and `inspect` still read every drawing (`lettersOf`): what is taken out must be what is in the file.

## Large first letters

A letter of three lines stands on the last of them, and its size let it draw the line above into its own. Now it is read at the beginning of the first line beside it (`packages/reading/src/initials.ts`). It counts as one if

- it is two to six times as large as most letters of the page, and no other of its size stands beside it;
- two lines or more begin beside it: on its right for Latin letters, on its left for Arabic ones, on either side for a sign. A line that also runs over it or under it is not one of them;
- it is no bracket. The large brackets of forms stand between lines and belong to none.

The gap behind it is a space only after a letter that can be a word: "A boat", but "There". The reader for Word has a rule of its own for this (`withInitials` in `packages/reading/src/layout/page.ts`), which was left as it is.

6 of the 4,294 pages read differently, and each was looked at beside its picture: **5 better, 1 of the same worth, none worse.** Better are PLOS Medicine, page 1, the Data Protection Act, page 15 ("BE IT ENACTED"), and the signs for "Caution" in `f8822`, `f4506t` and `fw4`. Of the same worth is a scan of the NASA, page 27, where a stroke that was taken for a letter goes to the line above. The rule of the reader for Word, tried first, changed 13 pages, and the brackets of `fw4`, `fw7` and `f1040` came on the wrong line.

## Raised signs

What stands within 0.35 of the size of its letters is on one line. TeX raises the signs after a name by a little more, so they were a line of their own above the names, and their room a space: "∗+ ∗" and then
"Andreas Gal , Brendan Eich ,". Now it is "Andreas Gal∗+, Brendan Eich∗," (`packages/reading/src/raised.ts`, S46). A group of signs goes to the line of the letter beside it if

- it is smaller than 0.85 of that letter, stands up to 0.6 of its size above its line, and right beside it: after a Latin letter or a sign, at the left of an Arabic one;
- it fits between that letter and the next one, and no longer sign below the line would be parted by it, as in a formula;
- it is no word. A label in small letters above what was filled in stays above it.

**A raised number after a number is parted from it by a space,** whatever its height: "made 400 5" and no longer "made 4005", "59 1/2" and no longer "591/2", "11 3,310" in the tables of the USGS and no longer "113,310".

335 pages of the 56 public files read differently (`texts.ts`, S46), and no letter of any was lost. Every change that did more than put signs at their word was looked at, and a sample of the others. The signs of notes in tables (USGS, BLS, FAO) and in text (ECB, NIST, PLOS) now stand at their word, and most lines that held nothing but such signs are gone. 8 pages are not better: five of the scan of the NASA, whose letters are noise, two with formulas (PLOS, page 7, and FIPS 197, page 21), where other signs are out of place than before, and `fw4`, page 7, where one dot of a row of dots stands alone.

- In a poor scan every letter has a size of its own. Numbers with more than two sizes are left as they are.
- Where the first sign of two on one height has found its word, the other can stay alone: "خ	3" on page 80 of the FAO is now the sign at its word and "3" alone.

## Spaces

Words are parted by the room between them. In a line that is set narrow no room may be wide enough. There a space that the file writes counts too, if there is more room at it than between the letters around it (`packages/reading/src/layout/spaces.ts`, since S42 also for this tool).

- **Between two letters, a space with less than a quarter of the usual room of its line parts no word**, in every script: there a letter is only set a little apart, as in "maj ority". In the 56 public files, wrong ones have up to 0.24 of that room and right ones 0.26 and more. In the files of five languages the two overlap: the limit makes words such as "pro dutos" and "be re" whole, and costs four right spaces with 0.22 to 0.25 ("bail rural"), which no reader of ours had before S42 either. A letter that stands alone is a word and stays one, as in "ج ص ع", the name of a resolution. A small Latin consonant is none in our languages: beside one alone, less than 0.6 of the usual room parts no word (S43). "carrying ou t" in the UN Charter is "carrying out" again. Six lines of 7,497 pages changed: five have a word more ("fonction-", "nuova"), one is noise in a poor scan. A line with fewer than four spaces has no usual room.
- A space that takes no room, with a Latin letter over it, parts no word. Typesetting programs write such spaces where a word could be parted: "gleich zeitiger" is "gleichzeitiger" on the page. In Arabic lines such a space is often right, and stays.
- Some programs turn letters into shapes and write the text over them unseen, in a font with one width for all. There the room between letters says nothing, and only the spaces of the file part words (`even-widths.ts`). "Gewichtung" came as "G e wi c ht u n g".
- A soft hyphen that the page shows is a hyphen. The room of a tab without a name is a space, no unknown sign.
- Tried and left out: a rule that no small gap within a Latin word is a space when the file writes all others. It mended three words in the public files and lost 107 right spaces.

Counts: `docs/studies/five-languages.md`.

## Slanted text

Some programs slant a font by the matrix of the page. The box around such a letter then reaches over the one beside it, and the space between two words was gone. Now the sides of a letter are measured on its baseline (`uprightLetter`). In turned text, a first letter without a width of its own, such as the first half of لا, now has the turn of the letter after it. It was lost before.

All 4,294 pages were read before and after, and each of the 222 that differ was looked at: **198 better, 24 of the same worth, none worse.** Of the 24, 18 are pages of the constitution of the WHO that nobody can read before or after, four have the slanted sigma of FIPS 180-4, two are covers.

## Columns

The reader looked for the second column beside the first lines alone. Where one column began with a short heading, it took the room beside the heading for the place of the next column, and mixed the two.

Now every place across the page is tried (`packages/reading/src/columns.ts`). A strip of four points that no letter crosses, over three lines or more, parts two columns if:

- each side is wider than 85 points, has three lines or more, and its lines fill 45 per cent of its width. The cells of a table are shorter;
- most lines of a side are not only figures, and at most a third of them are parted again, unless they are columns themselves;
- **the lines go on.** Where nearly every line has another beside it, these could be the cells of a table. Then on both sides a quarter of the lines must end only because the first word of the next line had no room.

Of several strips, the one with the most text beside it counts. The number of a page and what stands above or below all pages is left out of this.

**What it changes.** 586 of the 4,294 pages read differently. As a measure that knows nothing of the rule, `scripts/public-files/order.ts` counts how often the reading goes back in the file, since most programs write a page in the order in which it is read:

| | Pages | |
| --- | --- | --- |
| Better | 508 | It goes back less often. 246 were looked at one by one and are better or, where only a header moved, no worse. Of the others the first lines that changed were looked at |
| Same | 55 | All looked at: headers, page numbers, legends of pictures |
| Worse | 23 | All looked at, see below |

It goes back 25,835 times instead of 34,627. By hand, the worse ones are:

- 9 small tables with a word or two in each cell, whose columns now come one after the other: three "Tariff" tables of the USGS, one of PLOS, two pages of the Data Protection Act, the title page of SP 800-63, the glossary of FIPS 197, the index of boxes of the ECB.
- 5 forms (I-130, I-9, W-4), which have no order of their own, and one scan of the NASA.
- 5 pages with pictures and their legends, in the reports of the Federal Reserve and the FAO.
- 3 pages where one line of one column stands beside the wrong part of the other: WIPO 450, WHA76 and one of the USGS.
- 1 that is better in truth: signatures that are now read one after the other.

A rule that keeps those nine tables whole was tried: sides with fewer than five lines must go on, too. It mixes 28 other pages again, and 8.6 per cent of the letters of the unseen set. So it was left out.

**Notes in the margin** come before the text beside them, all at once, as in the report of the ECB. The number of a heading then stands with the notes if the page has it above them ("9.1", then the notes, then "Jurisdiction of the Court"). Before, every note was mixed into the lines beside it.

The limits were counted on the same pages. Each row changes one of them:

| Rule | Better | Same | Worse | Goes back |
| --- | --- | --- | --- | --- |
| **As it is** | **508** | **55** | **23** | **25,835** |
| Lines fill 35 per cent | 523 | 66 | 29 | 24,972 |
| 55 per cent | 476 | 50 | 19 | 27,392 |
| 65 per cent | 379 | 48 | 61 | 32,871 |
| 15 per cent of the lines go on | 509 | 55 | 23 | 25,763 |
| 40 per cent | 500 | 53 | 26 | 26,092 |
| Up to half of the lines parted again | 516 | 54 | 37 | 25,732 |
| Up to a fifth | 495 | 48 | 21 | 26,290 |

## Numbers

**A comma with a wrong name.** Fonts of the World Health Organization draw the comma of a number and name it a low quotation mark (‚, U+201A). The page shows ٢٤,٤, and the text said «٤‚٢٤»: to the rules for the direction that mark is no part of a number. Now a low mark between two digits, with no room beside it, is a comma (`nameCommas` in `packages/reading/src/clusters.ts`).

- Why the comma and not the Arabic one, ٫: the comma is what the page shows, and Word files get it too (`asOneNumber` in `docx/write/runs.ts`). In Unicode it is part of a number, so the text also shows right in other programs. Elsewhere the low mark stays what it is, a quotation mark in German.
- 1,347 numbers on 55 pages of 3 files: `A76/4` and two of the files with Arabic tables. Nothing else changed on these pages. That was checked for every line by a program, and four pages were looked at beside their pictures.

**A space between the thousands.** In an Arabic line, "4 968,4" was read as two numbers from the right: "968,4 4". Now groups of three digits stay with the one to three digits before them (`withThousands` in `packages/reading/src/order.ts`), in sentences and in tables, and the writer of Word files gets them so too.

- No groups are: the parts of a telephone number (a number of one or two digits beside them, or a plus), digits of another size, which lead to a note, and digits with more room between them than 0.55 of their size. Of 446 groups in the public files, 444 have at most 0.50; the other two, at 0.90 and more, were two cells of a table.
- The space is one that breaks no line (U+00A0). With a common one, programs that show the text would turn the number round again. For `compare` and `redact` the groups are still words by themselves.
- 105 of the 4,764 pages read differently, all of them for this: 443 numbers. On the 93 whose words are the same but for their order, and on the other 12, where a sign went to its number, every sentence was read, and the numbers alone in a cell were counted. None is worse.

## Brackets

Some files store the bracket that is seen in an Arabic line, others the one that is meant. That was decided line by line: a bracket that closes first was seen. A line that begins with the second half of a pair got it turned round, "كوفيد−19(" instead of "كوفيد−19)". Now a line whose brackets make pairs one way only decides for itself, and one with half of a pair goes with the other Arabic lines of the page (`withBracketsMeant`).

1,015 lines on 403 of the 4,294 pages changed. Counted by brackets that find the other half on their page: 395 pages better, 4 the same, 4 worse. The 8 were looked at, and about every tenth line of the others. In the lists of sources of the FAO, some lines mix both kinds, and there a square bracket can still be the wrong one.

## Labels for copying

A program can put a label (`ActualText`) around signs, with the letters they stand for. Labels are often wrong or repeat a whole word, so the tables of the fonts decide, and a label counts only where they say nothing (`packages/pdf-core/src/text/labels.ts`):

- What the label and the tables both say is taken off at either end, and vowel marks that a table names stay on the page as they are. **All signs that are left must have no entry**, or one that says nothing. Then the rest of the label is their letters, in the room of these signs.
- **A label may add dots** (the owner's decision in S41): where one of these signs has an entry, and the label names a letter of the same shape with dots or a hamza, the label decides. So ح becomes ج or خ, ٮ becomes ب, ت, ث, ن or ي, and ه becomes ة. The groups are `WITH_DOTS` in `labels.ts`. The dots themselves must be drawn beside the shape, as signs without an entry or as a hamza.
- If the label names another shape, or takes dots away, it is left aside. A label never overrules a table in that.
- The signs and the labels are counted in the content of the page, and the engine says where each sign stands. Where both counts differ, as on a page with a hidden layer, no label counts.
- Nothing of this runs on a page whose letters are all known. What it costs on the others: `node scripts/public-files/labels-time.ts`.

Right words of 148, pages of `scripts/spikes/arabic-printed/` printed by Chromium:

| Font | Without labels | S40 | Now |
| --- | --- | --- | --- |
| Noto Naskh Arabic, whole and parts | 24 | 75 | 148, 148 |
| Amiri, whole and parts | 146, 148 | the same | the same |
| Cairo, whole or parts | 148 | the same | the same |

A page with vowel marks, written for this, keeps all 157 of them in Noto Naskh. The first try, in S40, lost some: it took the marks for a part of the letter.

**Not changed:** a table that names a letter of another language, as ك for the Persian ک. The label is right there, but the two are not one letter with other dots.

**In the public files** two pages of 4,294 read differently (`cb4474ar`, 197 and 203), both better: labels name spaces that had come as signs for "unknown". The dots changed no page of the 4,764: none of these files was printed in such a font. Shadda with a vowel, which Chromium writes as one sign without an entry, is read by its label too.

**Who else reads labels: nobody.** `lettersOf` leaves them aside as before, and `namedLettersOf` is for this tool alone.

- `redact` finds words, looks for them elsewhere and compares the other pages before and after with `wordsOf`. A redacted file has no labels any more, so with labels every such page would seem changed. It finds and checks what it did. A test in `words.test.ts` holds this.
- `compare` uses the same words. Letters without an entry stay "unknown" to it on both sides, so a word that changed only in them shows in the pictures of the pages, not in the words.
- `inspect` has its own reading, of what the pages do not show, and is as it was.
- The reader for Word has its own walk and does not ask labels yet.

## Limits

The page of the tool names the first four.

- Scans have no text. Pages without text are named, and a file without any gives no file.
- Vowel marks: in files that draw a line from the left with its marks first, the engine finds the first mark at the end of the line above.
- A heading that is half in each language can come in the wrong order: the page does not say which half is first.
- A small table without lines, with two columns of words, can be read one column after the other. See "Columns".
- A large word beside several lines can still draw two of them into one, with their letters mixed. A single large letter does not any more, see "Large first letters".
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
| 10 MB, 50 pages | 180 | 153 | 172 |
| 100 MB, 200 pages | 609 | 701 | 725 |
| 2,000 pages | 2,637 | 4,781 | 2,612 |

Measured in S43. In S42 2,000 pages took 5.8, 8.6 and 6.8 seconds, in S38 3.0 to 3.8.

**Where the time went** (S43, profile in Node): a third was the search for text that is drawn twice. For every letter it looked into nine cells of the page, by a name put together from text each time. Now it looks only at the same letters, in the one to four cells that a second drawing can reach. Another tenth was the turning of letters that stand upright already, and more went into asking what kind of letter an "a" is. In Node the reader takes about half the time, measured beside other work. Every letter of 7,497 pages is the same as before, with its place. What is left is mostly the engine, which makes an object for the font of every letter it hands out.

The longest stall was 51 ms. The engine took 23 MB for a file of 200 MB, since it reads no pictures.
