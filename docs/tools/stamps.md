# Watermarks, page numbers, headers and footers

Code: `apps/tool-frame/src/stamp-plan.ts` (where things go), `apps/tool-frame/src/stamping.ts` (from
options to a plan), `packages/ui/src/stamp-preview.tsx`, and `packages/pdf-core/src/stamp/`. How text is
written: `docs/spikes/S10-text.md`. Proof: the tests beside the code, the `stamp-*` golden cases, and
`e2e/stamps.spec.ts`.

## One plan

The options become a plan: contents, and places for them on pages. The preview draws the plan over a
picture of the page, and the work writes the same plan into the document, so the two agree. Text that
is the same on many pages is in the file once.

Places count from the edges of the page as it is seen, turned pages included. Left is left in every
language; start and end follow the direction of the document, which is an option.

## Watermark

- Text, or a picture with its paper taken out if asked. Nine places, or from corner to corner, where the
  angle follows the shape of each page.
- Size is a share of the width of the page. It gets smaller where it would leave the page, turned or not.
- Under the page, it is hidden by whatever covers the page, such as a scan. The page says so. The preview
  shows it blended with the page, which is close to the result but not the same for scans.
- Chosen pages, or all while none is chosen.

## Page numbers

- "1", "1 / N", "Page 1 of N" and "صفحة 1 من N", with Western or Arabic-Indic digits.
- N is the last number used, not the number of pages. A cover that is left out does not count, and no
  page says "7 / 5".

## One sequence over several files (`bates`)

Code: `packages/ui/src/bates.ts` counts, for the list, the preview and the work alike. Proof: `bates.test.ts` and
`e2e/bates.spec.ts`.

- Text before and after the number, up to 40 characters each, a first number, and 1 to 12 digits with zeros in
  front. A longer number is never cut.
- The order of the list decides. The list shows the first and last number of each file as soon as the pages of
  the files before it are known. The preview shows the first file.
- Only the number is written in Arabic-Indic digits if asked, not the digits in the text around it. The line runs
  in the direction of that text.
- Every file is changed and saved by itself, one after another, and keeps its password (D-043). Several come as
  a ZIP and one by one, one file as a PDF.

## Header and footer

- Six places. `{page}`, `{pages}` and `{date}` are filled in; anything else in braces stays.
- The date is written out in Arabic for documents from right to left and in English otherwise.
- Text stays on one line. Long texts can touch, which the preview shows.

## Bold

- One switch for each tool, off at first (D-109). In `header-footer` it is for all six places, and a picture as
  watermark has none. There is no italic.
- The letters come from Vazirmatn Bold and Noto Sans Bold, as in `docs/tools/add-text.md`, never thickened.
- A watermark is measured in the letters it is written with. Its width stays the share of the page that was
  chosen, so a bold one is a little lower, not wider.
- The bold fonts are loaded with the engine, before a file is ready (`offersBold` in the registry), so the
  switch asks for nothing while a file is open.

What it added to each of the three, measured on 2026-12-25 on the owner's computer:

| | Before | With bold |
| --- | --- | --- |
| Loaded by the tool, engine included, compressed | 5.10 MB | 5.46 MB |
| First visit on slow 4G, phone 4 times slower: the tool can take a file | 2.8 s | 2.8 s |
| The same visit: a file chosen at once is open | 28.7 s | 30.8 s |
| Largest Contentful Paint, English | 1,164 to 1,168 ms | 1,160 to 1,168 ms |
| Largest Contentful Paint, Arabic | 1,252 ms | 1,252 to 1,256 ms |

## Limits

Letters without a font are refused, in the preview and in the work. The page around the tool is not
told. Old numbers and headers are part of the page and stay.

## Speed of `bates`

`pnpm bench:tools bates`, a file of the size named together with one of 10 MB, on the development computer: 100 MB in 1.4 to 1.6 s, 2,000 pages in 1.5 to 1.6 s. The longest stall is 17 ms in Chromium, 13 ms in Firefox and 44 ms in WebKit. The engine needs 528 MB for 200 MB.

## Writing on the page (`header-footer`)

Code: `packages/ui/src/header-slots.tsx`.

- Six places lie on the picture of the page, where the text will print. They mirror with the direction of the
  document, which begins with that of the page's language. Selecting one opens a field next to it, never over it.
- Buttons write the page number, "Page X of Y" in the language of the document, and the date. They write the same
  words in braces as before, so the plan and the results are the same.
- A quick start fills only the places it names. What is written elsewhere stays.
- Direction, digits, distance, size and bold are under "More options".

## The order of a line

Text that runs both ways is put in order by the rules of Unicode (UAX #9), as every browser does it: what people see
while they type is what stands in the file. `packages/pdf-core/src/text/bidi.ts` decides, and the layout engine only draws
each piece. All tools that write text use it: `add-text`, `watermark`, `header-footer`, `page-numbers`, `bates`,
`fill-form`, `sign` and the editor.

- **After an Arabic word a dash parts a number.** "2026-17" is then seen as "17-2026", since Arabic is read from the
  right: first 2026, then 17. That is the rule of Unicode, and the same in every browser and in this box. At the very
  beginning of a text, and after a Latin word, it stands as "2026-17". "12/05/2026" and "10.5" are never parted.
- **Until S46 the file differed where a line broke.** The order was made for each line alone, so a number that began a
  line stood the other way round than in the box. Now it is made for the whole paragraph. Lines that are not broken are
  the same as before, to 0.01 points.
- Proof: all 91,707 cases that Unicode publishes (`node scripts/bidi/conformance.ts <file>`, which is not in the
  repository), and 134 samples held against three browsers, `e2e/mixed-lines.spec.ts`.
- Signs that force letters the other way (U+202D, U+202E) move the piece, but do not turn the letters in it.

## Read by other programs (S38, S39)

What copying gives from the Arabic that our tools write, for `add-text`, `sign`, `header-footer`, `page-numbers`,
`watermark` and `fill-form`. Until S39 each line with Arabic carried a label for copying, `ActualText`. PDFium, the engine of
Chrome, takes the label as if it were in the order in which it is seen, and turned most words around: «الطلب» became
«بلطلا». Xpdf does so with numbers and Latin words. PDFium 126, 143, 159 and 161 all do it, and so does the viewer of
Chromium 161. So the 12 of 14 lines for PDFium in `docs/spikes/S10-text.md` could not be repeated.

**Now (D-085, changed in S39):** no label, pairs as one sign (rule 3 of `docs/studies/arabic-text.md`), and numbers and
Latin words as one piece each. The pages look the same to the pixel. Words that come out right:

| File | PDFium before | Now | Xpdf before | Now | `pdf-to-text`, both |
| --- | --- | --- | --- | --- | --- |
| `add-text`, seven lines, regular or bold | 6 of 29 | 27 | 18 | 19 | 29 |
| `sign`, typed text | 0 of 4 | 4 | 2 | 2 | 4 |
| `header-footer` | 1 of 10 | 10 | 6 | 7 | 10 |
| `page-numbers` | 8 of 8 | 8 | 7 | 7 | 8 |
| `watermark`, turned | 0 of 4 | 0 | 2 | 1 | 4 |
| `fill-form`, made part of the page | 0 of 8 | 8 | 8 | 8 | 8 |

- What is still wrong in PDFium: words with vowel marks, brackets in Arabic lines, the order of two Latin words in
  Arabic, and turned lines.
- Firefox (pdf.js 6.5) loses the spaces between Arabic words, before and now, so that no word of a line stands by itself.
  Of the ways tried, only text written in the order in which it is seen cured that, and MuPDF then read half of the words
  wrong. The page of `add-text` says both.
- Fields that are not made part of the page are not in the text that PDFium gives for a page, whatever they hold.
- **Acrobat and Safari were not measured.**

`scripts/spikes/own-files/read.ts` makes the files and counts. It needs pdf.js and PDFium, which are installed only for it.
