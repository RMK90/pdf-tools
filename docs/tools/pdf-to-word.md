# PDF to Word

How `pdf-to-word` works, for whoever changes it. On staging only (S40), in seven languages. The view is `packages/ui/src/word-tool.tsx`, the work `packages/pdf-core/src/docx/from-pdf.ts`. What it is made of has documents of its own: the reader (`docs/tools/pdf-to-blocks.md`), the writer and its check (`docs/tools/docx.md`). The study: `docs/studies/pdf-to-word.md`.

It gives text to edit, and it says so before the button, always. It never promises the look of the PDF.

## Before the button

`lookForWord` (`docx/look.ts`) goes through the pages by itself, a quarter of a second at a time, so that the page in view is drawn in between. It draws no picture and changes nothing. It says what this file has, each with its pages, and a click shows the first of them; another click the next.

| Row | A page has it when | The way out |
| --- | --- | --- |
| Text inside images | it has an image and no letter, or images over half of it and fewer than 100 signs. So a cover counts too, and the words are true for it | the tool `ocr`, once a site has it. It opens without the file: it loads a language first, and nothing is loaded while a file is open |
| Form fields, and what was typed into them | it has any field. The engine gives the text of the page without its fields | `flatten`, which makes the answers part of the page |
| Letters that the PDF does not name | one sign is "unknown", or over 2 per cent are private ones. The reader notes the same | none |

- **Arabic is asked twice.** The work begins with the repair of Arabic fonts, in memory. So pages with unknown signs are looked at again after that repair (`stillUnreadable`), and only then are they named.
- **The button does not wait for the look.** Work that begins earlier goes first, and the look goes on when somebody comes back.
- The button is blocked only when no page has text to edit: a file of scans, or an empty one. A number of up to 20 signs on a scan is not text to edit.

`before` in the registry names the tools that a file may need first. They get the file as it was chosen, in the memory of the frame, as "Continue with" does. The page around the frame hears only which tool it is.

## The work

One call of the engine, `toWord`, in the worker `worker-text`. Nothing of the document but the finished file comes back.

1. `documentBlocks` reads the pages. Each picture is put aside in a `Blob` as soon as it is drawn (`putAside`), so no two pictures are in memory at once.
2. `writeDocxFile` writes the ZIP around these pictures, without another copy of them (`write/zip.ts`).
3. `checkDocxFile` opens the finished file, reads its text without its pictures, and holds it against the letters of each page as the engine gave them. A letter that is drawn twice to look bold counts once.

The bar moves with the pages. "Cancel" stops the worker, as in every tool.

## The result

The pages that differ, the pages whose tables became lines with tabs (`table-as-text`), and the rows from before, with the pages of the PDF beside them to compare. The tool never refuses a file because of a difference: it names the page (decision of the owner, `docs/tools/docx.md`).

A file without text to edit gives no Word file, only the reason and the way to `ocr`.

## Limits

- What the reader and the writer cannot do is in their documents. The page names what people meet most: headers, footers and page numbers, links, comments, charts drawn with lines.
- A Word file has no password, also when the PDF needed one to open. The page says so.
- The check does not see a wrong order. The page says that too.
- **The check misses some doubled text.** When the second drawing of a word lies more than a tenth of its size beside the first, both count as letters of the PDF, and Word gets "ppeerrggaalloonn" without a word about it. Found on three pages of the public files: EIA outlook 19, USGS fact sheet 1, IPCC summary 28. The cure belongs in the reader (`packages/reading`).
- An image with 21 to 99 letters over it is left out by the reader as the paper of the text. The page counts as a scan, so it is named, but the image is not in the Word file.

## Words

A test holds what the texts never say, in every language: the same look, identical, exact, perfect, without errors, 100% (`packages/i18n/src/content/pdf-to-word.test.ts`). "Word" names the format. No text speaks of its maker.

## What was tried

All 56 public files, 4,294 pages (S40): 55 became a Word file, and one, which is only scans, gave none. What was said before the work was what the work found, page by page, in all of them. The check named 35 pages in six files. In four of them the cause is text that the PDF draws twice, which stays twice in Word: «ففيي» for «في» in a heading, a page number in the text, the labels of charts. In the other two, 11 pages, we did not find it: IRS Publication 17, and an old scan with a text layer (NTRS). On 606 pages a table became text. `python-docx` opens all 55.

`cb4474ar` (240 pages) and `pub-450` went through the tool in a browser, and `python-docx` opens both. **No file has been opened in Word yet.**

Tests: `packages/pdf-core/src/docx/from-pdf.test.ts`, the golden cases `word-*`, `e2e/pdf-to-word.spec.ts`. The file for all of them: `fixtures/word.ts`, with one page for each thing that a Word file cannot take. Timing: `pnpm bench:tools pdf-to-word`.
