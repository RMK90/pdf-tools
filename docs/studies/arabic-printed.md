# Arabic PDFs that a browser printed (S39)

Question: why does the Arabic of a page that a browser printed copy wrong, and can `repair-arabic` cure it without guessing?

**Answer:** because of labels. Chrome and Firefox print with the same library, Skia, and it puts a label for copying (`ActualText`) around most Arabic letters. Chrome's own viewer turns a word round when its leftmost sign has one. Where a label only repeats what the table of the font says, it can go: a page in Cairo rises from 53 to all 148 words in Chrome, and from 11 to 132 in pdf.js, with every page the same to the pixel. This is rule 5 of `repair-arabic` now. A font that draws dots by themselves, such as Noto Naskh Arabic, is only helped a little (19 to 37). Curing it takes a page that is drawn anew, which we do not propose.

**A fault of our own was found and corrected:** the tool counted letters as unreadable that a label names.

## How it was measured

- One page of ten paragraphs written for this, 148 words with numbers, a date and one Latin word (`scripts/spikes/arabic-printed/text.ts`). The text is known, so no count rests on a reading of a picture. A word counts as in `docs/studies/arabic-text.md`.
- Three fonts, all OFL-1.1: Amiri, Cairo and Noto Naskh Arabic, regular. "Parts" is the font as Google Fonts serves it, Arabic and Latin in files of their own.
- **Chromium 161**, `--print-to-pdf`. **Firefox 162**, the one of Playwright: Playwright itself prints with Chromium alone, so Firefox was asked by WebDriver BiDi, `browsingContext.print`. **LibreOffice 26.8**, from a document that holds the font itself, so nothing was installed.
- Readers: the viewer of Chromium 161 ("select all", as in `scripts/spikes/arabic-text/readers.ts`); PDFium 161 (`pypdfium2` 5.16.1); pdf.js 6.5.438; `pdftotext` of **Xpdf** 4.06, not Poppler; our `pdf-to-text`.
- **The viewer and PDFium gave the same count for every file.** So asking the engine alone is enough here, and the tables below have one column for both.

## What the readers make of it

Right words of 148, before and after `repair-arabic` with rule 5. One number: no change. `pages.ts` makes the files, `read.ts` counts.

| Printed by | Font | Chrome | pdf.js | Xpdf | `pdf-to-text` | Letters repaired |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium | Amiri | 146 | 148 | 140 | 146 | none |
| Chromium | Amiri, parts | 148 | 148 | 142 | 148 | none |
| Chromium | Cairo | 53 to 148 | 11 to 132 | 142 | 148 | 491 of 802 |
| Chromium | Cairo, parts | 53 to 148 | 14 to 132 | 142 | 148 | 491 of 802 |
| Chromium | Noto Naskh | 19 to 37 | 7 to 17 | 107 | 24 | 263 of 1,101 |
| Chromium | Noto Naskh, parts | 19 to 37 | 9 to 19 | 107 | 24 | 263 of 1,101 |
| Firefox | Amiri, whole or parts | 148 | 2 | 142 | 148 | none |
| Firefox | Cairo, whole or parts | 53 to 148 | 2 | 142 | 148 | 491 of 802 |
| Firefox | Noto Naskh, whole or parts | 19 to 36 | 11 | 30 | 24 | 263 of 1,101 |
| LibreOffice | Amiri | 148 | 136 | 140 | 146 | none |
| LibreOffice | Cairo | 111 to 148 | 97 to 117 | 142 | 148 | 40 of 802 |
| LibreOffice | Noto Naskh | 35 | 7 | 107 | 27 | none |

- No count fell. The row "LibreOffice, Cairo" is rule 3, pairs as one sign, which the tool had before.
- The nine public files are as they were, in every reader (`node scripts/public-files/arabic.ts`): none of them has an Arabic label that repeats its table.
- Amiri has a letter in its table for each sign, and gets no labels at all. That is why it copies right.

## Why words turn round

One thing changed at a time in "Chromium, Cairo", with `cause.ts`. Every one of these pages looks the same to the pixel.

| Change | Chrome | pdf.js |
| --- | --- | --- |
| None | 53 | 11 |
| No labels | **148** | **132** |
| No `/ReversedChars` | 53 | 11 |
| A label on every letter | 7 | 9 |
| No label on the leftmost sign of a word | 140 | 9 |
| A label on the leftmost sign alone | 22 | 19 |
| One label for each word, in reading order | 7 | 132 |

So it is not the order of drawing, not widths or matrices, and not several fonts ("parts" is no worse). There is no Type 3 font in these files.

- **Skia writes a label where the letter that was typed is not the one in the table.** The table takes its letters from the list of the font, and there the sign of a joined ة is the shape U+FE94, not ة. The two mean the same.
- **PDFium takes a run of Arabic that begins with a label as already in reading order**, and does not turn it. One run is one word, and it begins on the left, with the last letter. With one label for each letter that is wrong. Read in its source, `CPDF_TextPage::CloseTempLine`.
- **This is new.** The rule is in the branches 8100, 8154 (Chrome 159) and 8216 (161) and in the main branch today, and not in 7900. PDFium 144, measured, has 111 words of the same page, and misses only words with a pair such as لا. It too has 148 after the repair, and no file fell there either.
- **pdf.js ends a piece of text at each label**, and so loses the spaces between words.
- **Firefox draws a line from right to left, sign by sign.** pdf.js, its own reader, then joins the words: 2 of 148, with labels or without.

## Noto Naskh Arabic

The font draws ب as a shape without dots and a dot below, two signs. The shape also serves for ت, ث, ن and ي. Skia cannot say in a table what it is, writes U+0000, and puts a label around both.

**Why the tool called 384 letters unreadable:** it looked at the tables alone. They have entries, but the entries say nothing, and the labels say it all. Corrected, in a commit of its own: a sign inside a label that names letters is not counted. In the public files this changes one number, `cb4474ar` from 119 to 110. The tool now says of the file from LibreOffice that there is nothing to repair.

**What breaks the text:** the dots stand above or below the line, and Chrome begins a new line at each of them. No table cures that. Two changes together do, tried in `cause.ts`: each shape gets a number of its own for each letter that it stands for, and the dots are drawn after their line, with an entry that nobody sees.

| Noto Naskh | Chrome | pdf.js | Xpdf | `pdf-to-text` |
| --- | --- | --- | --- | --- |
| Chromium, as it is | 19 | 7 | 107 | 24 |
| No labels at all | 21 | 23 | **20** | 24 |
| A number for each letter | 64 | 145 | **48** | 145 |
| Dots after the line | 19 | 18 | **20** | **19** |
| Both of these | 144 | 145 | **48** | 145 |
| Firefox, as it is | 19 | 11 | 30 | 24 |
| Both of these | 148 | 136 | 47 | 148 |

**Not built,** for three reasons:

1. In Xpdf the count falls from 107 to 48.
2. The page is not the same to the pixel. Letters that touch are painted in another order: at 72 dpi 39 pixels of the page from Chromium differ, by up to 65 of 255, and 266 of the one from Firefox, by 1.
3. It writes the text of a page anew, and entries that no source gives, for the dots.

## The rule

A label goes when it stands around one sign and says what the table says of it. The table is its source, so nothing is guessed. The sign gets the plain letter as its entry, in case a program that was not measured copies shapes as they are.

**Its risk, plainly:** until now the tool changed tables only. This rule changes the content of pages. The operators `BDC` and `EMC` of these labels go, and nothing between them. So the check has more to do: the new content must be the old one without these labels, letter by letter, each label must have said what the new table says, and the pages must be the same to the pixel. All else stays: `docs/tools/repair-arabic.md`, "Labels for copying".

## Not measured

- Acrobat, Safari and programs that read aloud. Poppler was measured in S40, below.
- Real pages from the web. These have several fonts, tables and columns.
- Edge and Chrome on a phone. They print with Skia too, but no file of theirs was looked at. Safari does not.
- Bold and variable fonts, and text with vowel marks.
- How often such files are met. None of the nine public ones was printed by a browser.
- How long the rule takes in a long file: `node scripts/spikes/arabic-printed/time.ts`.

## Proposal

1. **Correction of the count: publish.** It stands by itself.
2. **Rule 5: to staging, then try it by hand** with a page printed from Chrome, in Chrome and if possible in Acrobat, which was not measured.
3. **`pdf-to-text` should read these labels where the table says nothing.** Our own tool gives 24 of 148 words of a page in Noto Naskh, with signs for "unknown". It leaves all labels aside, for good reasons (`ignore-actualtext`). Where every sign inside a label is unknown or without its dots, the label is the only source. With the letters in place our reader finds 145 of 148, see "A number for each letter". About a session, with the public files as the test.
   **Built in S40, more strictly:** a label counts only where no sign that needs it has an entry. That gives 75 of 148 words. With shapes that a table names without their dots it would be 144, see `docs/tools/pdf-to-text.md`, "Labels for copying".
4. **Do not draw pages anew** for Noto Naskh Arabic.
5. The fault in PDFium could be reported to its makers, with a made file. That is the owner's decision, since it would be done in public.

## Tried by the planning chat, and Poppler (S40)

Rule 5 was tried on pages printed by headless Chromium, and is public since S40. Right words of about 150, before and after:

| Page | PDFium | Poppler |
| --- | --- | --- |
| Cairo, by the planning chat | 47 to 151 of 152 | 101 to 122 |
| Noto Naskh, by the planning chat | 21 to 41 | 37, both times |
| Cairo on A4, here, Poppler 26.09 | 54 to 149 of 149 | 104 to 141 |
| Noto Naskh on A4, here | 20 to 38 | 45, both times |

Poppler drew some lines of the repaired A4 pages a pixel off. The cause was not the rule: saving wrote the box of the page anew. Cured, see `docs/tools/repair-arabic.md`, "The bytes of the file".
