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

### A field for a password

What is typed there is never written into a file: not as the value, not in the drawing, and not with "Make answers permanent".

- **Why:** ISO 32000-1:2008, 12.7.4.3, Table 228, bit 14: "To protect password confidentiality, readers should never store the value of the
  text field in the PDF file if this flag is set." We read it in the public copy of that edition. ISO 32000-2, 12.7.5.3, is said to be
  stricter; we have seen that only quoted by others.
- **A password that the file has already goes too**, at every save that fills in, and with "Flatten". Otherwise the sentence at the field
  would be untrue, and files of our own from before S47 hold one in plain letters. `forget` takes out `V`, `DV` and `RV`, also of the
  fields above it, and draws the empty field with its frame. No stars: they tell how long it was. The chosen file is not changed.
- **It does not reach the worker.** `withoutSecrets` (`form-state.ts`) makes the answer empty before the save starts, and asks
  for the save of the form when the file has a password and nothing else of the form was touched.
- **Said at the field:** `form.secret`, tied to it with `aria-describedby`. It is seen while the field has the focus, and as long as the
  password of the file itself stands there. All of it has to fit on the page: cut off at one end, the Arabic sentence said the opposite.
- Proof: `forms.test.ts` searches the bytes, every stream unpacked, as plain letters and as UTF-16. `e2e/signing.spec.ts` does it
  with a saved file, in `fill-form` and in `edit-pdf`.

### How an answer is drawn

- **What the engine draws, and what we draw.** `byEngine` lets the engine draw letters that the form's own font has. It draws only
  after a change, and leaves the old drawing if there is none, so the old one goes first. For a list it would show the value that is stored
  and not the entry that people read, so the entry stands there while it draws. All else is drawn by `writeAppearance`.
- **Frame and background** are always ours (`frame.ts`), from `MK`, `BS` and, in older files, `Border`: solid, dashed, raised, sunken and
  underlined (ISO 32000-1, 12.5.4, Table 166), turned with `R`, with the cells of a field that has one cell for each letter. The engine knows only
  plain frames, so `putFrame` puts ours in the place of its own.
- **Held against Chrome** (S47, version 159): `fixtures/form-looks.ts` has each of them. We took the drawings out of a filled copy, so that Chrome
  had to make its own, and laid pictures of both side by side. Frames, slopes, backgrounds, turned fields and cells stand alike. Ours
  has longer dashes and the text a point further in. Arabic stands on the right and joined with us, and on the left and in the wrong order in Chrome.
  Arabic letters in cells begin on the right, where Chrome begins on the left.
- **Not done:** a list that is always open shows only what was chosen, where Chrome shows all entries with those marked. A drop-down that
  also takes typing takes none here, and shows what the file has.

### Real forms

`node scripts/public-files/forms.ts` fills in every public form in Latin and in Arabic, and counts what is seen in the result. `--code=<folder of
another copy>` does the same with the code of that copy. Run it after a change of `packages/pdf-core/src/forms`.

29 of the public forms have fields for text or lists (S47):

| Seen in the saved file | Before S47 | Since S47 |
| --- | --- | --- |
| The chosen entry of a list | 38 of 70 | 70 of 70 |
| The frame and the background of a field that says it has them | 218 of 294 | 294 of 294 |
| Every letter of a typed answer | 6,725 of 6,864 | 6,729 of 6,864 |

None of these forms has a field for a password. What is missing of the words we looked at in four of the forms: the fields are narrower than the word
that we put in, 8 to 30 points wide. Three were another matter, and are mended: a field for several lines, but only as high as one,
had its Arabic answer drawn below its edge.

## Flatten

Fields, comments or both are drawn into the page. Links stay. What the file hides is removed, not drawn. The
text of a closed note is lost, which the page says.

## Passwords

The rule of D-043: a file that needed a password to open still needs the same one.
