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
- A ready start fills only the places it names. What is written elsewhere stays.
- Direction, digits, distance, size and bold are under "More options".
