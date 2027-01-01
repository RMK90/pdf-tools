# Changing images that are already in a PDF

S46, 1 January 2027. Phase 5 of `docs/EDITOR_PLAN.md` is changing text and images of the file. Text is begun (`docs/tools/edit-pdf-line.md`). The questions here: how do pictures stand in real files, can one be moved, resized, replaced and removed, and is a removed one gone?

**Answer:** yes, and with fewer conditions than text, since no font is needed. In a trial on 165 pictures of 59 files nothing else on any page changed, whatever was done to them. Removing worked for all, and replacing for all but one, which lies under something else. **Moving went wrong for 7**: a limit of the page cut them off at the new place, 5 of them wholly. **But removing what the page shows does not remove the picture:** it was still in the file in all 165 cases until the lists of the page were cleaned as well. After that it was gone wherever no other page uses it, with one exception that only a look into the finished file found. So build it, with that look, and with a sentence that says where a picture still is.

All figures are from public files: the 56 public files and the 54 in five languages, 7,027 pages. The scripts are in `scripts/spikes/edit-images/`.

## How pictures stand in the files

`node scripts/spikes/edit-images/count.ts`, about half a minute. Our own reader goes through the content of each page, and the engine draws the same page: it painted a picture at each of the 3,886 places that our reader had found on pages and in forms.

| | Public (56) | Five languages (54) |
| --- | --- | --- |
| Files with any picture | 40 | 43 |
| Files with one to point at | 34 | 25 |
| Pages with one to point at | 323 of 4,294 | 176 of 2,733 |
| Such pictures, as drawn | 552 | 296 |
| The same, each counted once in its file | 404 | 182 |
| Pages that are one picture (scans, covers) | 155, in 8 files | 957, in 18 files |
| Pages with a drawing made of lines | 183, in 21 files | 87, in 16 files |

"To point at" is ours: at least 24 points wide and high, under 80% of the page. Strips that lie side by side count as one picture. Left out are 63 "pictures" of a single dot in two scans, with which a program fills boxes.

What they are like, each picture once:

| | Public (404) | Five languages (182) | What it means for changing |
| --- | --- | --- | --- |
| Alone between its own `q` and `Q` | all | all | Its instruction can be moved without touching anything else |
| An object of its own | all | all | In the content itself stood only the single dots |
| Drawn by a form | 13% | 13% | The form goes along if nothing else is in it. If not, the page gets its own copy |
| In several pieces | 11, up to 4 pieces | 13, up to 674 | Must be taken together, or a click takes one strip. Our rule finds strips alone, see the trial |
| Cut by a limit | 27%, in 10 files | 14%, in 5 | The limit has to go along, or the picture is cut off at its new place |
| A limit that is no rectangle | 26%, in 6 files | 9%, in 2 | The same. A new picture gets the old shape, or a new one |
| Soft edges or see-through parts (`SMask`) | 25% | 35% | Belongs to the picture and goes with it |
| A hard mask, or a colour that is left out | 0 | 0 | 17 hard masks were on smaller pictures |
| A mask set around it in the content | 6 | 2 | Goes along when it was set between the same `q` and `Q`. It was, in the trial |
| A stencil, which takes the colour of the text | 9 | 1 | No colours of its own |
| Turned / mirrored | 3% / 11% | 1% / 2% | A new picture must not be turned or mirrored with it |
| On several pages | 11 | 18 | Mostly logos, on up to 70 pages. "Here, or on all?" |
| Visible letters on it | 33%, in 12 files | 12%, in 8 | They stay when it goes |
| Unseen letters on it | 5 | 4 | The same, and nobody sees that they stay. The 4 are a scan whose picture is a little smaller than the page |
| Tagged as a figure, with a description | 14% | 15% | The description stays when it goes |
| Tagged as a figure, without one | 45% | 28% | |
| In a layer | 3 | 0 | |

**Kinds of data:** a third JPEG, four in ten packed without loss, a fifth JPEG 2000 (in 7 files), the rest fax and its successor. Nothing of this matters for moving, since the data stay as they are.

**Elsewhere:** 18 pictures in notes and fields of 3 files, 38 in masks that the content sets, 38 in patterns (one language file set), none in letters. A picture in a note is a stamp or a button and belongs to "Draw".

**Pages that are one picture.** Of the 1,112, 1,062 have unseen letters over the picture, from text recognition. On 67 another picture stands beside or on the scan.

**Drawings made of lines.** People call charts, maps and logos pictures as well. Counted are places where at least five slanted or round shapes lie close together, at least 60 points wide and high. Of 20 such places that were looked at, 19 were a chart, a map, a logo or a row of icons, and one was mostly text. Of 42 pages without one, two or three had a small chart or logo that the rule had missed. **144 of the 183 pages, and 74 of the 87, have no picture to point at.** A visitor who clicks on such a chart expects it to be an image, and the tool has to say something.

**Mixed ones.** In a chart of the IPCC the colours of each map are a picture and its outline is lines. Without the picture an empty oval stays.

**In the files besides:**

| | Public | Five languages |
| --- | --- | --- |
| Picture objects | 742 | 2,304 |
| Never drawn by any page | 5, in 2 files | 1 |
| The same bytes in a second object | 38, in 5 files | 83, in 4 files |
| With notes of a program (XMP) | 97, in 11 files | 45, in 5 files |
| JPEG with the notes of a camera (EXIF) | 7, in 6 files | 26, in 4 files |
| Other versions of a picture (`Alternates`) | 0 | 0 |
| Small pictures of whole pages (`Thumb`) | 117 pages, 4 files | 194 pages, 8 files |
| Files with earlier versions | 17 | 12 |
| Signed files | 5 | 2 |

## The trial

`node scripts/spikes/edit-images/try.ts`, one to two minutes: up to four pictures in each file, chosen by fixed numbers, a different one each time. Each is changed in five ways, each time in a fresh copy, which is saved, opened again and compared.

| | Move | Resize | Replace | Remove |
| --- | --- | --- | --- | --- |
| Pictures tried | 165 | 165 | 165 | 165 |
| No longer at the old place | 165 | 165 | 165 | 165 |
| Seen at the new place | 158 | 163 | 164 | |
| Cut by a limit at the new place | 7, in 5 files | 3, in 1 file | | |
| Changed pixels elsewhere on the page | 0 | 0 | 0 | 0 |
| The words of the page differ | 0 | 0 | 0 | 0 |
| Other pages looked at, and changed | 411, 0 | 411, 0 | 411, 0 | 411, 0 |

- **Pixels** are compared at 144 to the inch, outside of the old and the new place. **Other pages** are the ones before and after, the first one, and two that show the same picture.
- **Moved onto empty paper** is the only place where the moved picture can be held against what it was. That was so for 59, and 53 of them looked the same by at least 99 pixels in 100. Of the other six, one was cut off and one was half of a picture (both below), and one is a white logo that stood on a dark bar and is hardly seen on white paper. Three were alike by 92 to 96 in 100, which was not looked into.
- **Two cannot be seen** in the file as it is, since something lies over them. So nothing is seen of them afterwards either.
- The pictures of each page before and after were looked at by eye for 14 of them.

**What went wrong, with moving and resizing:**

- **The limit that others share.** A picture takes its own limits along. But if something else is painted under the same limit, it belongs to the page and stays. Then a part of the picture is missing at its new place, or all of it: the royal arms on a law of the United Kingdom were simply gone. The tool can see this before, from the places alone: the check in `try.ts` names all 5 that vanished and 2 that lost a part. It should take such a picture out of the limit and draw it with what was seen of it, which was not tried, or say that it cannot be moved.
- **What people call one picture.** On a page of the Robert Koch Institute the photo of two phones is made of several pictures, and only half a phone moved. The rule joins strips that touch and are equally long, and these are not. Several pictures must be choosable together, and the frame has to show what is chosen before anything moves.

### How it is done

1. **Moving and resizing.** The largest `q … Q` in which nothing else is painted gets one more instruction at its front, which moves everything in it: the limit, the masks, the picture, also a form around it. The data of the picture are not touched, so it loses nothing.
2. **Pieces.** All pieces of a picture get the same instruction.
3. **Forms and lists** can belong to several pages. The page gets its own copy, so that no other page changes. The same way as for lines (`lines/contents.ts`).
4. **Replacing.** The instruction that draws the old picture draws the new one, as large as fits into the old place, in its middle, upright for the reader. In the trial the limits of the old one stay.
5. **Order.** What lay on the picture still lies on it, and what lay under it is under it.

## What stays behind when one is "removed"

Looked for with code that shares nothing with what removed it (`look.ts`): the reader of `packages/pdf-core/src/look-again/`, and a plain search for the bytes of the picture in the whole file.

| | After taking out the instruction alone | After cleaning as well |
| --- | --- | --- |
| The picture is in the file | 165 of 165 | 21 of 165 |
| - of the 20 that other pages show too | 20 | 20 |
| - of the 145 on this page alone | 145 | 1, as a twin |
| Its description for screen readers, where it had one | 28 of 28 | 0 |
| The small picture of the page, where there was one | 20 of 20 | 0 |
| Visible letters that lay on it | 28 | 28 |
| Unseen letters that lay on it | 5 | 5 |

- **The object.** The page keeps a list of its pictures, and a picture on that list stays in the file when it is saved, seen or not. A program that lists the pictures of a file finds it and can take it out. This is what "remove" means in a tool that only changes what is seen. **Cleaning** takes the name from the list of the page and of the form.
- **Other pages.** In 20 cases another page shows the same picture, so it has to stay. This must be said, with the pages.
- **A twin.** In a file of the Portuguese tax office the logo is stored anew for nearly every page. By its object it was on one page alone, and the same bytes stood in 13 other objects. Only the search for the bytes found it. So pages have to be compared by what a picture is, not by its number.
- **The description for screen readers** (`Alt`) still says what was on the picture. It has to go with it.
- **The small picture of the page** (`Thumb`) still shows it. It has to go too, for moved and replaced ones as well, since it shows the page as it was.
- **Earlier versions.** In the 29 files with earlier versions the picture would stay in those. Saved anew, as we do, the file has one version.
- **Letters on it** stay, as they are no part of it. On a scan these are unseen, and a search still finds them.
- **What lies under it** comes into view. In 119 cases that was plain paper, in 28 the letters that lay on it, and in 18 a colour, lines or another picture. A picture can also cover words, and then they can be read again.
- **Not found by this:** the same picture at another size or packed in another way, a cut-out of it, the words of its caption, and what the title, the bookmarks or an attachment say.

**From what we have:** `lookAgain` and `readSaved` read the finished file. `walkPage` lists what each page draws, and so the pages that still show a picture. `inspect` finds thumbnails and earlier versions, but says itself that it does not look for pictures under something. `redact` is not the way: it whitens the dots under a box and takes the letters there along, which is right for a secret and wrong for a picture that should go or move. It is the right answer for a part of a picture, and for a scan.

## What others say

Read on 1 January 2027, public pages only. **Nothing was tried:** no file was uploaded and no account made. "Not said" means that the page does not say it.

| | Pictures that are in the file | Does a removed one leave the file? |
| --- | --- | --- |
| Acrobat [1] | "Add, replace, crop, resize, rotate, and arrange images directly within a PDF" | Not said there. Its help pages refuse automatic readers, so they were not read |
| Sejda [2] | "Delete existing image" in its menu. Moving and resizing are described for new ones | Not said |
| iLovePDF [3] | Not said. Images can be added | |
| Smallpdf [4] | "Easily edit text, images, and annotations". How is not said | |
| Xodo [5] | Not said. Images can be inserted | |
| PDF24 [6] | Not said. Images can be inserted | |
| Flipsnack [7], beta | Can replace one. "In flattened or scanned PDFs, the image is merged into the page, so you cannot swap it right away" | Not said |

**What it means:** most free tools only add pictures. None of these pages says whether a removed picture is still in the file. Saying it, and checking it, would be rare.

## The steps

Each could be public by itself.

| Step | What a visitor gets, in plain words | What it takes | What it risks |
| --- | --- | --- | --- |
| **1. Remove one** | "Click an image and delete it. It is gone from the file, or we say on which pages it still is." | The reader of this study in `packages/pdf-core`, a click on a picture, the cleaning, the look into the finished file | A promise that is checked, so the risk is a refusal. Words that were under or over it |
| **2. Move and resize** | "Drag it, or pull at a corner." | The same things as for an image that was added, with the picture of the page without it below. Limits and pieces as above | A picture over words: the text does not make room. A limit from outside that cuts it: say so before the save, not after |
| **3. Replace** | "Put another image in its place." | The file field and the reading of images that "Draw" has. Notes of the camera must go from the new one | The old shape, such as a round frame. Other sides than before: fit it in, do not stretch |
| **4. On all pages** | "This logo is on 70 pages. Change it on all?" | The same change on each page that draws the object, and its twins | 70 pages change that nobody looks at. Show some of them |
| **5. Drawings made of lines** | The same for a chart or a logo | Finding what belongs together. Our count misses some and would take parts of others | **Not now.** What is taken must be exactly what people mean |

Small things that fit in by the way: turn and mirror a picture (one more instruction each), bring it to the front, and save a picture as a file.

**A page that is one picture** is not for this tool. Taking the picture out would leave an empty page on which a search still finds every word. The click should say that the page is a scan, and name "Redact" for a part of it and deleting the page for all of it.

### In the editor

- **Where:** not a new tab. In "Draw" an image that was added can already be moved and resized, and people do not know which ones were there before. So with "Select" in "Draw", a picture of the file can be chosen as well, with "Replace" and "Delete" in the strip. So a visitor has one way for all images. What was added stays a stamp over the page, and what was there stays a part of it.
- **Order of the click:** what was added first, then fields, lines of text, then pictures. A picture often lies under letters, so a click on a letter must still mean the letter.
- **Shown** as soon as it is changed, drawn by the engine from the page as it will be saved, as for lines.
- **One step for undo** for each change. The list keeps the place, not the data.
- **In the order of saving** it stands beside the lines, before everything that is put on the pages, because both go by places in the content as it was opened. Both change the same content, so they have to be written in one go.
- **In the finished file** the check of D-181: not painted at its place, not in the bytes, or the pages where it still is. If it is found elsewhere without a reason, there is no file.
- **A signed file:** the sentence of the lines, before the change.

### Never promise

- "Edit any image", or "like in Word". Text does not flow around it.
- That it is gone, when another page still shows it, or when it is there a second time.
- That what it showed is gone: a caption, the words read from a scan, or the same picture at another size can stay.
- That a drawing made of lines is an image to this tool.
- That a signed file stays valid.
- That an image gets sharper when it gets larger.

## Recommendation

**Build steps 1 to 3 together**, on staging first, in "Draw". They share the click, the reader and the check. If it has to be smaller, step 1 alone is whole in itself, and none of the pages above explains what it does to the file. Publish it only with its check.

**Two things come before moving is offered:** a picture under a limit that others share is taken out of it, or refused before the visitor lets go; and several pictures that look like one can be chosen together.

Step 4 next: 29 pictures in 15 files are on several pages, and most of them are logos, which one would change everywhere or not at all. Leave step 5.

**Before any of it is public:** links that lie over a picture, as over a logo, stay where they are and should move or go with it (not counted here); somebody has to try it on letters, invoices and slides, which our files hardly cover; and the time and memory for a file of 200 MB have to be measured.

## Not checked

- No other program has opened the changed files. Both readers that did are ours or the engine.
- Time and memory were not measured, since other work ran on the computer.
- Files with a password, and files made to do harm.

## Sources

1. https://experienceleague.adobe.com/en/docs/document-cloud-learn/acrobat-learning/getting-started/edit-graphics
2. https://www.sejda.com/pdf-editor
3. https://www.ilovepdf.com/edit-pdf
4. https://smallpdf.com/edit-pdf
5. https://xodo.com/pdf-editor
6. https://tools.pdf24.org/en/edit-pdf
7. https://blog.flipsnack.com/replace-images-in-pdf/
