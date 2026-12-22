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

Runs from right to left are written in the order they are seen, which is what readers of PDF text
expect. `ActualText` was tried and made copied text worse in two of three readers, so it is not used.

## Fonts

Vazirmatn Regular for Arabic (124 KB) and Noto Sans Regular for Latin, Greek and Cyrillic (629 KB). The
Noto Arabic fonts draw the dots of letters as separate glyphs: 38 of 173 glyphs of a sample stood for no
letter, which spoils copied text. Vazirmatn, Amiri, Cairo, Almarai and IBM Plex Sans Arabic have one
glyph for each letter. Vazirmatn is the smallest with no reserved font name. Licences are in
`docs/THIRD_PARTY.md`.

## Checked

- Pictures of the result against MuPDF's own drawing of the same text, in the tests.
- Text read back with MuPDF, Poppler (`pdftotext`) and pdf.js: every Arabic word is right in all three.

## Limits

- The order of words in a line that mixes both directions depends on the reader that copies it.
- MuPDF does not follow the rule for brackets around text of the other direction (UAX #9, N0).
  `brackets.ts` adds invisible marks that give the right result.
- One regular style. No Hebrew, Chinese, Japanese, Korean, Indic or emoji: such text is refused with a
  message, never drawn as boxes.
- MuPDF keeps fonts by name for as long as its worker lives, so they are given to it once.
