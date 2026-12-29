# S10: writing Arabic and Latin text into a PDF in the browser

Question: can the browser write Arabic text into a page so that it looks right in common viewers and
can be selected, with fonts and code whose licences are allowed? Answer: yes, with MuPDF alone and
two fonts. Used for signatures and forms, and meant for watermarks, page numbers, headers and footers.

## What was compared

| Way | Letters joined | Text copied from the result | Added to the site |
| --- | --- | --- | --- |
| MuPDF's HTML layout, saved by its own PDF writer | Right | Wrong: its table from codes to letters does not fit shaped Arabic | Fonts |
| **MuPDF's HTML layout, glyphs written by our own code** | Right | Right | Fonts, about 400 lines |
| HarfBuzz as WebAssembly, glyphs placed by hand | Right | Right, with the same writing code | Fonts and a second shaper |
| Letters as outlines | Right | None | Fonts |
| Picture drawn by the browser | Right | None, blurred when enlarged | Nothing |

MuPDF contains HarfBuzz and a bidirectional algorithm. A second shaper would do the same work again.

## How it works

1. `packages/pdf-core/src/text/shape.ts` lays the text out with MuPDF and reads back which glyph goes
   where, and which letters it stands for.
2. `font-sheet.ts` writes them. Each pair of glyph and letters gets a code of its own, so that a
   ligature such as lam-alef still reads as two letters. Only the glyphs used are embedded: 12 to 16 KB
   for both fonts.
3. `wrap.ts` breaks lines for form fields.

Since S15 text is written in the order it is read, one block per line, and lines with Arabic also carry
`ActualText` (D-085). Until then, runs from right to left were written in the order they are seen, and
the order of mixed lines was wrong in most readers. Fourteen lines (Arabic, Latin, mixed, marks,
both kinds of digits, brackets) were read back with four readers. **S38 could not repeat the numbers for PDFium:**
see `docs/tools/stamps.md`, "Read by other programs". Lines that came back exactly as typed:

| Reader | Before | Now |
| --- | --- | --- |
| MuPDF | 3 | 4 |
| Xpdf (`pdftotext` 4.06) | 5 | 6 |
| pdf.js (Firefox) | 3 | 4 |
| PDFium (Chrome) | 3 | 12 |

Bold was added to `add-text` in S17. The same fourteen lines were read back in bold and in regular on 2026-12-24:
MuPDF 4, Xpdf 6, pdf.js 4 and PDFium 12 in both, and each line gave the same letters in both. Four more:

| Line, the same in bold and in regular | MuPDF | Xpdf | pdf.js | PDFium |
| --- | --- | --- | --- | --- |
| Arabic: الاسم الكامل محمد بن علي | as typed | as typed | not as typed | as typed |
| Latin: Full name: Zoe Unal | as typed | as typed | as typed | as typed |
| Mixed: افتح ملف PDF باستخدام Chrome الآن | not as typed | not as typed | not as typed | as typed |
| Four lines on a page, two of them bold | 4 of 4 | 0 of 4: it joins lines | 2 of 4 | 4 of 4 |

Each reader guesses the order anew, so none gives all lines back. The file itself does:
`fixtures/written-text.ts` reads the letters in the order of the file, and the tests compare that with what was typed.

## Fonts

Vazirmatn Regular for Arabic (124 KB) and Noto Sans Regular for Latin, Greek and Cyrillic (629 KB). The
Noto Arabic fonts draw the dots of letters as separate glyphs: 38 of 173 glyphs of a sample stood for no
letter, which spoils copied text. Vazirmatn, Amiri, Cairo, Almarai and IBM Plex Sans Arabic have one
glyph for each letter. Vazirmatn is the smallest with no reserved font name. Licences are in
`docs/THIRD_PARTY.md`.

Bold has the same families (S17): Vazirmatn Bold (127 KB) and Noto Sans Bold (631 KB), of the versions of the regular
files. Each has exactly the characters of its regular file, 811 and 3,094. For 301 samples (43 Arabic letters,
alone, joined, with marks and after lam) Vazirmatn Bold gave as many glyphs as Regular, 731, and none without a letter.

## Checked

- Pictures of the result against MuPDF's own drawing of the same text, in the tests.
- Text read back with MuPDF, Poppler (`pdftotext`) and pdf.js: every Arabic word is right in all three.

## Limits

- The order of words in a line that mixes both directions depends on the reader that copies it. PDFium turns
  brackets around in Arabic lines, pdf.js drops spaces between Arabic words, and MuPDF reverses
  Arabic-Indic digits and breaks lines where the direction changes.
- MuPDF does not follow the rule for brackets around text of the other direction (UAX #9, N0).
  `brackets.ts` adds invisible marks that give the right result.
- Regular, and bold in `add-text` and, since S20, in `watermark`, `page-numbers` and `header-footer`. No italic. No Hebrew, Chinese, Japanese, Korean, Indic or emoji: such text is refused with a
  message, never drawn as boxes.
- MuPDF keeps fonts by name for as long as its worker lives, so they are given to it once.
- It also remembers the one font it found by itself for Arabic, whatever the weight. So `shape.ts` names the font for
  Arabic letters. Never ask its layout for bold (`<b>`, `font-weight`): it thickens the regular font from then on.
