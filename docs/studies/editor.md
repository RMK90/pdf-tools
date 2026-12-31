# One page for editing a PDF

S43, 30 December 2026. People have to open the same file in five tools to move a page, add a line of text, sign, fill in a form and black something out. The question: can one page do all of it, with one undo and one save, and in which steps?

**Answer:** yes, for everything but redacting. Four of the five work on the same two views that we have. What is new is one list of steps for undo, one order of work when saving, and the room on a phone. `redact` stays a tool of its own, at the end.

## What the tools share already

| | Shared | Different in each tool |
| --- | --- | --- |
| Layout | `Workspace`: page, options beside it, main button | Nothing |
| The large page | `PageStage`, in every tool that shows one page to work on | What lies on it |
| Things on a page | `PlacedItems`, in `sign` and `add-text`: move, size, remove, keys | `redact` has boxes, forms have fields |
| The grid of pages | `PageGrid`, in eight tools | What a click means |
| Pictures of pages | One service, drawn once, small and then sharp | Nothing |
| Undo | One bar and one set of keys | **Each tool has its own list of steps** |
| Writing into the file | `engine.stamp` for text, marks and signatures | `fillForm`, `assemble` and `redact` are work of their own |

## What one page needs

1. **One undo.** Pages, text and fields each keep their own steps today. They can stay as they are, with one short list above them that says whose turn it was. "Undo" asks that list and then the part. No part has to be rewritten. The limit is 100 steps.
2. **Things that belong to a page, not to a position.** They do already: a text knows the number of its page in the file. So it moves with its page, and there is nothing to correct.
3. **One order of work when saving.** Fields first, then what lies on the pages, then the order of the pages. In this order every place is still where it was drawn, and only one copy is changed.
4. **No change where nothing was done.** Putting pages in a new order makes a new file from the pages. That loses attachments, scripts, the tags for screen readers and the properties, as in `reorder` today. Writing on a page loses nothing. So the page order is only touched when somebody moved a page.

## What must stay separate

- **Redacting (D-181).** It takes bookmarks, tags, hidden text and earlier versions out of the whole file and then opens the result again to search it. Its promise is about a finished file. Anything done after it, or together with it, is not covered by that check. An undo over it would keep the removed words in memory, and one save for "black this out" and "add this line" hides which of the two failed. So: the editor hands its result to `redact` with one click, as "Continue with" does today.
- **A black box in the editor.** We should never have one. A shape that only covers, like the "whiteout" of Sejda [1], is easily taken for deletion, and the words stay in the file.
- **A password for the result, compressing, properties.** They are about the whole file and follow the save.

## Undo, saving and large files

- Undo keeps lists of places, not copies of the file. A step is a list of at most 500 things. The file itself is read once and never changed until the save.
- The save works on a second copy in the engine. With a new page order there is a third, the new document. The budget is 1.2 GB of engine memory for a file of 200 MB (`SPECS.md` 5.3). The case `edit-pdf` of `bench:tools` measures it.
- A file with a password keeps it, as in every tool (D-043). A digital signature inside the file no longer holds after any change. `add-text` and `reorder` have the same limit.
- What a visitor loads: 12.33 MB for text on a page, 5.46 MB compressed (`docs/tools/add-text.md`). The editor needs nothing on top but its own small script, because pages, text, signatures and forms all run in the smallest of the three worker files (69 KB compressed). `redact` needs the next one (104 KB). That is one more reason to leave it out.

## What a phone can carry

- **Memory:** the same as today. A phone is warned above 60 MB, a computer above 200 MB.
- **Room:** at 390 px there is room for one page or for a list of pages, not for both. So the page comes first, and the pages are folded below it. Moving a page with a finger works there as in `reorder`.
- **The options are the limit.** Text alone fills the room below the page. Text, signature, form and pages together need tabs, "Text", "Sign", "Pages", with one of them open. That is work for step 2, not a detail.

## What others do

Read on 30 December 2026, public pages only. No file was uploaded and no account made, so nothing here is tried. "Not said" means that the page does not say it.

| | In one editor | Elsewhere, or paid | Undo | Where the file goes |
| --- | --- | --- | --- | --- |
| Sejda [1] | Changes text that is there, adds text, signs, fills in forms, whiteout | Order of pages is another tool [2] | Yes. Redo not said | Uploaded, deleted after 2 hours. Free: 3 tasks an hour, 50 MB or 200 pages |
| Smallpdf [3] | Adds text, images, highlights, signature. Its "Organize mode" arranges pages | Changing text that is there is paid. Redacting is another tool | Not said | Uploaded, deleted after one hour, says [4] |
| iLovePDF [5] | "Select text to edit, move, or delete the existing content". Adds text, images, shapes | Not said whether pages, forms and signature are in it | Not said | Uploaded |
| PDF24 [6] | Text, shapes, signature, forms, "rearrange pages", "black out content" | Text that is there cannot be changed | Not said | A server makes the PDF, deleted within one hour |
| Adobe, online [7] | Text boxes, notes, fill in and sign | Order of pages is another tool. Text that is there and redacting are paid. An account to download | Not said | On their servers |
| Xodo [8] | Text, comments, forms, signature, redacting | Better text editing is paid, pages are another tool. One PDF a day | Not said | Not clearly said |
| BentoPDF [9], open source | Comments, highlights, redacting, shapes | Pages, forms and signature are three other tools | Not listed | Stays in the browser |
| Stirling PDF, open source | Not seen: the page we had [10] only leads on | | | |

**What it means:** two of the seven, Smallpdf and PDF24, say that pages and text are in one editor, and both upload the file. The only one that works in the browser has them apart. One page with pages, text, signature and form, where the file stays on the device, is something none of these pages offers.

**What they have and we do not:** changing text that is in the file. Five of the seven name it, three of them for money. It is probably the first thing that people expect of "edit PDF". Our page has to say no in its first answer.

## The steps

Each could be public by itself.

| Step | What a visitor gets | What it takes | What it risks |
| --- | --- | --- | --- |
| **1. Text and page order** (built in S43, on staging) | One file, text and marks on the pages, pages in a new order, one undo, one save | One list of steps above two that exist, a column of pages beside the page, one new operation. No new code in the engine | The name promises more than it does. Attachments and tags go when a page is moved |
| **2. Signature, turning and deleting pages** | The usual form by email, done on one page | Tabs for the options. The signature pad in the editor. Room on the phone | The signature must stay out of the stored state, as in `sign`. Turned pages need text that turns with them |
| **3. Forms** | Fields filled in and text beside them | Fields on the same page as text, and a rule for a click on both. "Flatten" as an option | Arabic in fields, and fields on pages that were deleted |
| **4. Keep everything when pages move** | Attachments, tags and properties stay | Moving pages inside the file instead of making a new one, in the engine, for `reorder` too | New code for bookmarks, labels and links, which are right today. Needs its own golden files |
| **5. Images, highlights, lines** | What others call "annotate" | More kinds of things on the page | A shape that covers looks like redacting |

Changing text that is already in the file is not a step. It needs the fonts of the file, and most files hold only the letters they use. That deserves a study of its own.

**Before step 1 is public:** decide the name. "Edit PDF" is what people search for, and many of them will want to change words that are there. If the first answer is not enough, "Add text and move pages" is the honest name, and "Edit PDF" waits for step 3.

**What to do next:** step 2. It turns the page from two tools in one into what people come for, and it needs nothing new in the engine.

## Times

Placing a mark, moving a page and saving takes under a second for 100 MB and for 2,000 pages, in every browser. The engine takes 729 MB for a file of 200 MB. A step that opens one more document at once has to lower that first. All figures: `docs/tools/edit-pdf.md`, "Speed".

## Sources

1. https://www.sejda.com/pdf-editor (its page also names 20 pages per document as a limit, beside the 200)
2. https://www.sejda.com/organize-pdf
3. https://smallpdf.com/edit-pdf
4. https://smallpdf.com/organize-pdf
5. https://www.ilovepdf.com/edit-pdf and https://www.ilovepdf.com/help/documentation
6. https://tools.pdf24.org/en/edit-pdf
7. https://www.adobe.com/acrobat/online/pdf-editor.html
8. https://xodo.com/pdf-editor
9. https://github.com/alam00000/bentopdf
10. https://docs.stirlingpdf.com/Migration/New-Features/
