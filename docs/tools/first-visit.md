# The first visit: what each tool shows, and how little it takes

For criterion 11 of `SPECS.md` 11.2. Keep this table current in the same change as the tool. Proof:
`e2e/first-visit.spec.ts`, `e2e/first-window.spec.ts`, `e2e/phone-pages.spec.ts`, `e2e/id-photo.spec.ts`,
`e2e/inspect.spec.ts`, `e2e/pdf-to-word.spec.ts`, `e2e/pdf-to-excel.spec.ts`, `e2e/ocr.spec.ts`,
`e2e/scan-to-word.spec.ts`, `e2e/scan-to-excel.spec.ts`, `e2e/zip.spec.ts`, `e2e/unzip.spec.ts`, `e2e/edit-pdf.spec.ts`, `e2e/edit-pdf-sign-pages.spec.ts`,
`e2e/edit-pdf-form.spec.ts`, `e2e/edit-pdf-line.spec.ts`, `e2e/edit-pdf-own-font.spec.ts`, `e2e/edit-pdf-draw.spec.ts`, `e2e/edit-pdf-marks.spec.ts`, `e2e/edit-pdf-add-pages.spec.ts`, `e2e/edit-pdf-finish.spec.ts`.

Actions are counted after the file is chosen, down to and with the main button. Typing in one field is one action.
Downloading is one more, in every tool.

| Tool | Seen first, on a computer | Seen first on a phone, where it differs | Least actions |
| --- | --- | --- | --- |
| `merge` | The files in order, and the first page | | 1: Merge PDF |
| `split` | The pages, with places to cut between them | The way to split, then the pages | 2: a place to cut, Split PDF |
| `extract-pages` | "Click the pages you want." and the pages | The field for ranges, then the pages | 2: a page, Extract pages |
| `delete-pages` | "Click the pages to delete." and the pages | The field for ranges, then the pages | 2: a page, Delete pages |
| `reorder` | "Drag a page to move it." and the pages | "Press and hold a page, then drag." | 2: a move, Save changes |
| `rotate` | "Click the rotate button on a page, or rotate them all." and the pages | Rotate left and right, then the pages | 2: a turn, Save changes |
| `compress` | The first page and three levels | | 1: Compress PDF |
| `compress-to-size` | The first page and the size | | 1: Compress PDF, at the size that stands there |
| `images-to-pdf` | The first page as it will be | The page, the options, then the files | 1: Create PDF |
| `pdf-to-images` | The pages, format and resolution | Format and resolution. The pages are folded | 1: Convert to images |
| `resize-image` | The picture, width, height and maximum size | | 2: one number, Resize image |
| `crop-image` | "Drag the handles to the part you want to keep." on the picture | | 2: a drag, Crop image |
| `crop-image`, pages for ID photos | The country and its first document, with a choice of sizes only where offices differ, and "Move the frame until the head sits between the lines." | | 1: Crop image. The numbers of a form come first on the page for them |
| `convert-image` | The picture and the new format | The picture, the new format, then the files | 1: Convert images. The first format that no file has is chosen |
| `compress-image` | The picture and three levels | The picture, the levels, then the files | 1: Compress images |
| `protect` | The first page and two fields for the password | | 3: the password twice, Protect PDF |
| `unlock` | The field for the password, and nothing else | | 2: the password, Unlock PDF or Enter. 1 for a file that opens without one |
| `sign` | The page, and the pad beside it | The pad, then the page | 3: draw, add the signature, Sign PDF |
| `add-text` | "Click where you want to type." on the page | | 3: a place, the text, Save changes |
| `edit-pdf` | "Click where you want to type." above the page, and the pages before it | The page. The options and the pages open from below | 2: a move, a turn, a deleted page or a field, Save changes. 3 for a text or another word in a line. 3 for a drawing. 3 to highlight words: select, Highlight, save. 4 for a signature: its tab, draw, add it |
| `fill-form` | "Click a field and type." on the page | | 2: a field, Save changes |
| `flatten` | The first page | | 1: Flatten PDF |
| `watermark` | The page, and "Draft", "Confidential", "Copy" | | 2: one of the words, Add watermark |
| `page-numbers` | The page with its number, and the places to choose | | 1: Add page numbers |
| `bates` | The page with its number, the options, the files | The page, the options, then the files | 1: Add Bates numbers |
| `header-footer` | The page with six places to write | | 2: a template or a text, Add header and footer |
| `crop` | "Drag the handles to the part you want to keep." on the page | | 2: a drag, Crop PDF |
| `metadata` | The first page and four fields | | 2: a field, Save changes |
| `repair` | The file, and the page if it can be read | | 1: Repair PDF |
| `pdf-to-text` | The first page | | 1: Extract text |
| `ocr` | The language of the scan with its size, a second language, and the file field | | 0: reading starts by itself |
| `compare` | "Older version" and "Newer version", with both first pages | | 1: Compare PDFs. Choosing the files one by one is one choice more |
| `redact` | "Drag over what you want removed." on the page | | 2: a drag, Redact PDF |
| `inspect` | The report, by itself: the number of things, and each with a tick, beside the page | The report. The page opens below the words that are tapped | 1: Save a clean copy |
| `repair-arabic` | The report, by itself: how many letters can be repaired, and a few words before and after, beside the page | The report. The page opens below the words that are tapped | 1: Repair text |
| `pdf-to-excel` | What to convert, with "Tables" chosen, on which pages tables were found, and what will not be in the file, beside the page | The same. The page opens below the words that are tapped | 1: Convert to Excel |
| `pdf-to-excel`, page for scans | The language of the scan with its size, a second language, and the file field. Then what to convert, with "Tables" chosen, and which pages will be read | | 1: Convert to Excel |
| `pdf-to-word`, page for scans | The language of the scan with its size, a second language, and the file field. Then which pages will be read | | 1: Convert to Word |
| `pdf-to-word` | What the Word file is to keep, with "Keep the layout" chosen, and what this file has that Word cannot take, with its pages, beside the page. | The same. The page opens below the words that are tapped | 1: Convert to Word |
| `zip` | The files, and one choice: a password or none, with what opens it. With one, a tick that hides the names | The choice, then the files | 1: Create ZIP |
| `unzip` | The names and sizes of what is in it, all ticked, and which of them can start a program | | 1: Extract files. 2 with a password |

## The rules behind it

- One line names the first action and goes after that action (`first-step.tsx`). Above a grid of pages it has a line
  of its own. Over one large page it floats at the upper edge, so that no empty strip is left. It says "Tap" to a finger, and "Press and hold" in `reorder`.
- Nothing comes from nothing: where the result would be the file as it was, the main button waits and says what
  is missing (`unchanged.ts`).
- On a phone, what has to be decided comes before lists and second looks.
- What acts on a chosen thing appears once something is chosen. Its room is kept, so nothing moves.
- With its defaults, no panel scrolls at 1280x900 in `pdf-to-images`, `add-text`, `page-numbers`, `watermark`, `bates` and `edit-pdf`.
- "Continue with" names the tool (`name` in its content), never its main button.
