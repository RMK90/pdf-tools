# Marks and comments in "Edit PDF"

Marks along selected words, the marks that a file has already, and the list "Comments". A part of `edit-pdf.md`, on staging.
Code: `packages/ui/src/editor/marks/`, `packages/pdf-core/src/annotate/` with `in-file/`, `packages/pdf-core/src/look-again/marks.ts` and
`apps/tool-frame/src/editor/marks.ts`. Proof: the tests beside them, `apps/tool-frame/src/editor/save-marks.test.ts`, the golden cases
`mark-words-*` and `change-marks`, `e2e/edit-pdf-marks.spec.ts`, and `scripts/public-files/marks.ts` with the public files below.

## Marks along words

- Select words with "Select" and a small bar offers to highlight, underline or strike them through, to put a note on them, or to copy them.
- **With "Highlight" as the tool, pulling over words marks them at once**, in the colour and the way that were used last, and no bar appears. Nothing is chosen
  afterwards, so the next words can follow. The strip of the tool changes the way and the colour. A double click marks one word.
- On a phone one finger that begins on a word, or within 22 pixels of one, marks. Further away it scrolls, and two fingers always scroll and zoom (`selecting.ts`).
- **One thing at a time.** What is chosen is a thing on the page or words, never both: there is one bar, and Delete is for what is seen chosen. Selecting words lets go of the thing (`work.tsx`), and choosing a thing of the words.
- At 390 pixels the strip has room for four kinds, three colours and "Done", in every language. The present colour is always one of the three, and the bar of a mark has all four. Where the word "Done" has no room it is a tick (`phone.tsx`).
- A chosen mark has the bar of everything on a page (`signing.md`, "Handling"): its colours, a note, and "Delete". It is never moved.
- **The bar lies above or below the words, never over them.** With a finger it stands at the lower edge of the view, or at the upper one when the words
  are down there, and leaves 32 pixels for the handles and the menu of the phone.
- **Without a mouse:** Shift and the arrows select by words and by lines, from the last place that was searched or the first word in view.
  Tab goes to the bar, the arrows go along it, Escape goes back to the words.
- One selection is one step for undo, over lines, columns and pages alike. Each page has a mark of its own, and they are coloured and removed together.
- A note on words is a highlight with a text, as other programs write it. It is not a yellow sign beside them.
- **Nothing of it hides a word.** A highlight is multiplied with the page, in the light colours of `HIGHLIGHTS`. A line through words
  is thin: 6 in 100 of the height of the words, and 2 points at most. So nobody can take it for `redact`.
- A mark is not moved, since it belongs to its words, and a click goes through it: the first one chooses it, the next one
  opens the line below (`edit-pdf-line.md`).
- At most 500 of them, and a note holds 1,000 characters.

Saved as `Highlight`, `Underline` and `StrikeOut`, with four corners for each piece of a line (`QuadPoints`) in the order that Acrobat writes and
reads, which is not the one of the standard. They have a picture of their own, and no name and no date (D-261).

## Marks that a file has

They are read from the list of each page (`Annots`), not from the engine: it makes copies of entries that stand in the list itself, and changes the box of some when a page
opens. Links and fields are no marks. Neither are sounds, films, 3D and what printers add: those are not shown as marks and stay as they are.

| Mark | Moved | Recoloured | New words | Removed |
| --- | --- | --- | --- | --- |
| Highlight, underline, line through words | no, they belong to their words | yes | yes | yes |
| Drawing, line, arrow, box, oval | yes | yes | yes | yes |
| Note | yes | yes | yes | yes |
| Stamp | yes | no | if it has words already | yes |
| Two that belong together, such as an insertion mark and a line through words | no | no | no | yes, both |
| Text box, polygon, wavy line, insertion mark, file, all others | no | no | no | yes |

- **Colour is changed inside the picture that the mark has**, and only where its old colour is found there. Dashes, cloudy edges, fills and how it
  mixes with the page stay. Where the old colour is not found the tool offers none, and says nothing of it: a mark that looked otherwise afterwards would be a surprise.
- **One that mixes with the page in a way of its own** (any blend but the plain one and the one of a highlighter) keeps its place and its colour. Alone it would look
  like something else: a yellow mark that is blue on white paper is yellow then.
- **None can be made larger.** That would need a new picture, which could not show everything that the old one has.
- Words that are drawn in the picture itself (the caption of a line) cannot be changed, since the picture would still say the old ones.

### What hangs on a mark

| | When it moves | When its words change | When it is removed |
| --- | --- | --- | --- |
| Window of it (`Popup`) | moves too | loses its copy of the words | goes |
| Replies (`IRT`), and replies to those | move too | stay, with their names | go |
| The other half of a pair (`RT /Group`) | | | goes |
| Words with layout (`RC`, `DS`) | stay | go, so that they say nothing else than `Contents` | go |
| Name and dates | the name stays, the date of the change goes | **both go** | go |
| The copy of the whole mark that Preview adds for itself | goes | goes | goes |
| An older copy of it that no page shows any more | goes | goes | goes |
| A picture that another mark uses as well | each has its own afterwards | stays | stays for the other one |
| A mark that stands on two pages | moves on its own page alone | | stays on the other one |
| Its layer (`OC`) | stays | stays | the layer stays, which others can use |
| What it says to those who have pages read to them | stays | stays | goes |
| The small picture of the page that the file holds (`Thumb`) | goes | goes | goes |

**The name goes with the words.** A new text below the name of somebody else would say that they wrote it. The box of the note says so as soon as it is being typed in, before anything is lost. The
tool writes no other name and no date in its place.

A mark that its author locked can be changed and removed. The lock is a wish to programs, as the permissions of a file are, and `edit-pdf` does not keep it.

### Seen once

The picture of a page holds all its marks. When one is chosen or changed, the page is drawn again without it, and the mark is shown by itself, from
its own picture. It appears there only when the new picture of the page is there, so nobody sees it twice, or in its old place.

While one is chosen it lies over the others, and so does a changed one until the file is saved. In the file each stays where it was among them.

A click finds a mark by its shape: by the areas of a mark along words, by the line of a drawing or an empty box, 5 points to each side.

## Gone from the file

What is removed has to be gone (D-181). The engine writes only what is still used. Then `look-again/marks.ts`, which shares no code with it, opens the finished file and goes through every object, also through
those that nothing leads to. It looks for a mark of the same kind in the same place, for its words in `Contents` and `RC`, for what the file said of it to people who have pages read to them, and for a picture of a
mark that no mark has. Replies and windows are looked for too. If any of it is there, there is no file, and the tool says so.

Another mark can look just like it or say the same. So the tool counts those that stay, and as many may be found.

It does not look for the words on the page itself, which stay, or for the same words elsewhere, such as in an attached file. `inspect` is the tool for those.

## Comments

The list of all marks and notes by page, with their words, their replies, and the name and the date that the file gives. At the end of a wide window, and on a phone all of it, from "More" (`edit-pdf-pages.md`). A click goes there and
chooses it. Marks that the page does not show, because the file says so, are in the list, with a remark, and can be removed only after they
were chosen there.

- Pages are read in steps of 40 ms, from the first one on, when the list opens.
- It shows 2,000 entries at most, and says so.
- Names and dates are what the file says. Nobody has checked them, and the tool does not say that they are right.

## Public files

`scripts/public-files/marks.txt` names them, from the tests of pdf.js, pypdf, PyMuPDF and PDFBox, with the licence of each repository. `marks-fetch.ts` gets them into `public-files/marks/`, which git
ignores. `marks.ts` lays each mark that can be moved or recoloured over its page without it, as the editor does, and compares that with the page as it was. Then it removes all and changes all, and looks at both files.

On 2027-01-01, 106 files with 597 marks. All of them open. Every removal and every change was found right in the saved file.

| Written by | Files | Marks | Right | Not to be seen | Not right |
| --- | --- | --- | --- | --- | --- |
| Acrobat | 36 | 155 | 154 | 1 | 0 |
| Firefox (pdf.js) | 32 | 83 | 81 | 2 | 0 |
| Okular | 11 | 16 | 16 | 0 | 0 |
| Preview | 4 | 8 | 8 | 0 | 0 |
| Foxit | 2 | 2 | 2 | 0 | 0 |
| Qoppa, RadPdf, PyMuPDF | 3 | 169 | 84 | 84 | 1 |
| Not said by the file | 40 | 164 | 137 | 26 | 1 |

The program is the one that left its own traces in a mark, never a guess by the looks. Marks of several programs can be in one file. **Preview and Foxit are few, and none was found that says it is from Chrome.** No file has a reply, so those are
proved with made files alone.

- **Not to be seen** on the page: 113. 84 of them are in one file that PyMuPDF made, where they lie outside of the cropped page. The others are empty text boxes, drawings without a line, marks wholly seen through, two that the file hides, and three that lie off the
  page.
  The last one, a note in `issue14438.pdf`, has a picture that names a layer which the file does not have. Our engine draws nothing of it, on the page as well, and another viewer may. All of them are in the list "Comments".
- **Not right**: two. A large box of `issue13003.pdf` lies below form fields, and above them as soon as it is chosen. A note in a page that is turned and scaled differs in 19 points of its edge.
- **What can be done with them:** 208 can be moved, 260 recoloured, 286 given other words, and 293 only removed. Most of those are text boxes (162), polygons (80) and files (40).

## In Acrobat

Looked at in Acrobat Pro on 2027-01-01, by a script that opened copies read-only, asked what it found, and saved nothing. Files: one with marks of the editor, `fixtures/marks.ts` before and
after changes, and `issue13447.pdf` of pdf.js before and after all its 18 marks were changed.

- Every mark of the editor is a comment there, of its own kind, with its words and its colour: highlight, underline, line through words, arrow, box and note, also on turned words. Its words can be changed there.
- What was moved, recoloured and given other words in the editor is so in Acrobat, at the same place, and has no name any more.
- It finds the same marks in those files as the editor does. It lists replies as comments of their own, and the editor shows them with their mark.
