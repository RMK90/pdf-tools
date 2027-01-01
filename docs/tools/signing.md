# Sign, fill in and flatten

Code: `packages/pdf-core/src/stamp/`, `packages/pdf-core/src/forms/`, `packages/pdf-core/src/text/`
(see `docs/spikes/S10-text.md`), and `sign-tool.tsx`, `form-fill.tsx`, `page-stage.tsx` and
`placed-items.tsx` in `packages/ui/src/`. Proof: the tests beside the code, the `stamp-*`, `fill-*` and
`flatten-*` golden cases, `e2e/signing.spec.ts` and `e2e/signature-file.spec.ts`.

## Putting things on a page

- `PageStage` shows one page, large, with buttons for the page and the size. `PlacedItems` lies on top:
  things are dragged by mouse or finger, resized at the corner, and moved with the arrow keys (Shift for
  larger steps), plus, minus and Delete. The buttons below the page do the same.
- A new signature or date goes to the free place nearest to the middle of what is in view, and beside the last one on a full page (`placement.ts`).
- Places are in points from the top left corner of the page as it is seen, turned pages included. The
  stage does not mirror in Arabic, because a place on paper is the same in every language.
- The tool fills the window as `workspace.md` says, so the page around it learns nothing about the file.
- What is on the stage is drawn by the engine from the same content that goes into the file.

## Sign

- Three ways: drawing (smoothed with curves, saved as lines, not as a picture), typing, or a picture.
  The paper of a picture can be taken out: what counts as paper is measured, since photographed paper is
  rarely white. Then the picture is cut to the ink.
- The date is ordinary text that people can change. It starts with today, in the language of the page.
- `useSigning` in `sign-tool.tsx` is all of it but the layout, and the tab "Sign" of `edit-pdf` runs the same (`edit-pdf.md`).
- Signatures live in the memory of the frame. "Start again" keeps them, closing the page does not.
- **A drawn signature can be saved as a file** and added again as an image. The site keeps nothing of it, in no storage of the browser
  either, and a line beside the button says so. Only for a drawn one: a typed one is typed again, and an image is a file already.
  - The engine draws it from the same curves (`stampPicture`) and writes a PNG with 8 bits and opacity. No canvas is asked: `toBlob` can wait
    for seconds (D-077), and some browsers change the pixels of a canvas on purpose.
  - It is cut to the ink. Each unit of the pad, 600 by 200, is one pixel, or as many as the screen showed of it if that is more: about 365
    pixels for a signature over 60 % of the pad on a computer. On a page it is about 7 cm wide at first, so that is 130 dpi.
  - Its name is one word in the language of the page. The browser gives it to the person, and the page around the tool learns nothing.
  - Added again, "Remove the white background" is on as always. Ink that has no paper keeps its colours, its soft edge and what is see-through
    (`withoutWhite` in `apps/tool-frame/src/pictures/background.ts`). In the document it is lossless.
  - Proof: `e2e/signature-file.spec.ts`.
- It is a visual signature. The page says so in its first paragraph and in the first question.

## Fill in a form

- Text, several lines, passwords, boxes, buttons of a group, lists and lists of many. Each is a control
  of the browser at the place of the field, in the order of the document. A field shown in several
  places is one value.
- Fields that may not be changed, hidden ones, buttons and signature fields are not offered.
- Letters of the form's own font are used where it has them. Otherwise the text is drawn with our fonts.
- Forms of the XFA kind only are refused with an explanation. Forms of both kinds lose their XFA part,
  since other programs would show the old values from it.
- Each field keeps the place it has on the page, also when its answer is Arabic: the place is a box of its own, and only the field
  in it takes the direction of the text.
- `useFormFields` gives the fields to `fill-form` and to the tab "Form" of `edit-pdf`, see `edit-pdf.md`.
- The tool takes the same height with fields, without them and on every page (`workspace.md`).
- Scripts never run: MuJS is not in the engine. Calculated fields keep their value, which the page says.

## Flatten

Fields, comments or both are drawn into the page. Links stay. What the file hides is removed, not drawn. The
text of a closed note is lost, which the page says.

## Passwords

The rule of D-043: a file that needed a password to open still needs the same one.
