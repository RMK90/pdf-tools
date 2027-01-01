# The plan of the editor

From the owner, 2027-01-01 (D-263). Follow it when a choice of structure comes up. The goal is D-252: every feature that Acrobat sells, on the device, in as many sessions as it takes.

## Phases

| Phase | What | Where it stands after S45, all on staging |
| --- | --- | --- |
| 1 | Fill, sign, pages | Done |
| 2 | A reader | Built in S45: `docs/tools/edit-pdf-reader.md`. Missing: printing, and web links that open |
| 3 | Marks and notes | Begun in S45: `docs/tools/edit-pdf-draw.md`. Missing: marks along words |
| 4 | Pages and file complete, with password, compressing and hidden data at the save | Begun in S45 with pages of other files: `docs/tools/edit-pdf-add-pages.md` |
| 5 | Changing text and images of the file | Begun in S45 with one line at a time: `docs/tools/edit-pdf-line.md` |
| 6 | Building forms | |
| 7 | Certificate signatures, search-and-redact, compare | |
| 8 | Office to PDF, PDF to PowerPoint, PDF/A | |
| 9 | Accessibility | |
| 10 | The installed app | |
| 11 | The document builder | A study: `docs/studies/builder.md` |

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
