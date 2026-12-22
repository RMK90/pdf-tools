# Crop pages, and what a file says about itself

Code: `packages/pdf-core/src/crop.ts` and `properties.ts`, `apps/tool-frame/src/cropping.ts`, and
`crop.ts`, `crop-stage.tsx` and `properties-form.tsx` in `packages/ui/src/`. Proof: the tests beside the
code, the `crop-*` and `properties-*` golden cases, and `e2e/edit.spec.ts`.

## Crop

- Sets the box that a page shows (`CropBox`), by what people see: turned pages and pages that were
  cropped before included. Never opens up what is hidden already.
- Hides, and does not delete. The first paragraph, the first question and the result say so, since people
  crop to hide private things.
- A box drawn on the page and the four margins are the same values. So the keyboard can do all of it.
- The same margins come off the edges of every chosen page. A page with nothing left keeps the tool from
  starting.
- Trimming draws each page at 900 pixels and takes the box around everything darker than 240 of 255, with
  the chosen space around it. Empty pages stay. Grey edges of scans count as content, which the page says.

## Properties

- Shows and changes title, author, subject and keywords. They are read from the short list of the file
  (`Info`), or from its XML part (XMP) where the list has none.
- Saving removes the XML part: it would still say the old things, and many programs believe it first. A
  file loses its PDF/A mark with it, which the page says.
- "Remove everything" takes out the list, every XML part (of the file, pages and pictures) and the private
  notes of programs (`PieceInfo`). Nothing on the pages is touched, and the page says what that means.

## Nothing left behind

A PDF can hold parts that nothing uses. Whatever a tool takes out is therefore dropped when the file is
saved, not only unlinked. The tests look for it in the bytes. This holds for every tool that saves a
changed copy: also for the notes of a flattened file and the old values of a form.
