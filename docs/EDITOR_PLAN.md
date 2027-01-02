# The plan of the editor

From the owner, 2027-01-01 (D-263). Follow it when a choice of structure comes up. The goal is D-252: every feature that Acrobat sells, on the device, in as many sessions as it takes.

## Phases

| Phase | What | Where it stands after S47, all on staging |
| --- | --- | --- |
| 1 | Fill, sign, pages | Done |
| 2 | A reader | Built in S45: `docs/tools/edit-pdf-reader.md`. Printing waits (`docs/studies/printing.md`), and web links do not open (D-265) |
| 3 | Marks and notes | Drawing: `docs/tools/edit-pdf-draw.md`. Marks along words, marks that a file has, and the list "Comments": `docs/tools/edit-pdf-marks.md` |
| 4 | Pages and file complete, with password, compressing and hidden data at the save | Pages of other files: `docs/tools/edit-pdf-add-pages.md`. Password, size, hidden data and cropping: `docs/tools/edit-pdf-finish.md` |
| 5 | Changing text and images of the file | One line at a time, in a font of ours where a letter is missing: `docs/tools/edit-pdf-line.md`. Images: a study, `docs/studies/edit-images.md` |
| 6 | Building forms | A study: `docs/studies/forms.md` |
| 7 | Certificate signatures, search-and-redact, compare | |
| 8 | Office to PDF, PDF to PowerPoint, PDF/A | |
| 9 | Accessibility | |
| 10 | The installed app | |
| 11 | The document builder | A study: `docs/studies/builder.md` |

**Since S47 the editor has the look and the handling of the owner's design pack:** it fills the window, has tools and no tabs, sheets on a phone, and everything on a page is moved and resized with the fingers (`docs/tools/edit-pdf.md`, D-283 to D-287, D-291). No function came and none went. It becomes public together with the new home page (D-289).

**Next, by the owner's answers of S47:** the first step of phase 6, without a tool named "Form"; removing images, of phase 5. Printing waits.

## Not planned

Anything that needs a server to hold a file, AI, print-shop tools, sound and video.

## Built once and shared

1. The builder is the editor started from a layout, not a second tool.
2. One engine sets text on a page.
3. One way keeps editable data in a PDF.
4. One kit file carries a person's logo, signature, stamps and paragraphs.

The tools stay as pages of their own.

## What to keep in mind with it

Chosen or found in S45, not from the owner:

- **Editable data in a PDF** go to whoever gets the file. `docs/studies/builder.md` measured where they can stand, and names four conditions: `inspect` must find and remove them, they hold only what the pages show, no signature is in them, and a fingerprint says when the pages have changed since. The study itself advised a file beside the PDF.
- **A kit with a signature in it** is enough to write in another's name. The study advises to leave it out until the person adds it, and to offer a password then.
- **The engine that sets text** is asked for by the builder, by changing text and by Office to PDF. What exists is `shapeText` in `packages/pdf-core/src/text/`.
