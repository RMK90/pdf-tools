# What our engine finds in a PDF, and can take out (S34)

Built in S35 as `inspect`, with what was not tried here: `docs/tools/inspect.md`.

Question: what can MuPDF, in the browser and without a network, reliably find in a PDF and remove?

**Answer:** all 15 things of the prompt are found and can be taken out, each also in a compressed file. 12 of them are a fact: the file has an entry that says so. For the 3 kinds of hidden text there is a measurement: the page looks the same without it. What stays a guess is text that is *almost* invisible. A tool is possible with what we have. It needs no new dependency.

All files are synthetic. The private test library is not on this computer, so nothing here says how often a real file raises a false alarm. That has to be measured before the tool goes public.

## How it was tested

- `fixtures/hidden.ts` makes the files. Each hides one word in one place. A second copy has its objects in a compressed object stream, with a compressed table of places.
- `scripts/spikes/hidden-data/` holds the prototype. Nothing shipped imports it. `node scripts/spikes/hidden-data/evidence.ts` prints everything below, in five seconds.
- Each clean copy was read by two readers that share no code with the engine: ours (`packages/pdf-core/test/second-reader.ts`), which unpacks every object and looks for the word in every spelling, and `pdftotext` of Xpdf 4.06. Both also read the file before: the first found the word in all 30, so "gone" means something.
- The page was drawn before and after, and compared pixel by pixel.

## Results

"Fact" is an entry in the file. "Measured" is a comparison of two pictures of the page.

| Hidden | Found | How surely | Gone from the clean copy | Page looks |
| --- | --- | --- | --- | --- |
| Document properties | yes | fact | yes, after a fix (see below) | the same |
| XMP | yes | fact | yes | the same |
| Comment | yes | fact | yes | different: its sign goes |
| Hidden layer | yes | fact: the layer is off. Not what is on it | yes, words and shapes | the same |
| Text under a black rectangle | yes | measured | yes, the rectangle stays | the same |
| White text | yes | measured | yes | the same |
| Text outside the page | yes | measured | yes | the same |
| Attachment | yes | fact, with its name | yes | the same |
| JavaScript on open | yes | fact. Not what it does | yes | the same |
| Launch action | yes | fact | yes | the same |
| Submit action | yes | fact | yes | the same |
| Link to a web address | yes | fact, with the address | yes. Words that show an address stay | the same |
| Filled form field | yes | fact, with its name | yes, the field is empty | different: the answer goes |
| Embedded thumbnail | yes | fact | yes | the same |
| Earlier version | yes | fact: how many. Not what was in them | yes | the same |
| **All 15 in a compressed object stream** | yes | as above | yes | as above |

The earlier version is the one case where the word itself cannot stand in an object stream, because the content of a page never does. There the update after it has one.

### Harder places

| Hidden | Found | Gone | Remark |
| --- | --- | --- | --- |
| Text under a black **comment** | yes, measured | yes | Taking out only the comment would show the text. So look first, then remove |
| Text under a picture | yes, measured | yes | |
| Invisible text | yes, measured | yes | The same thing as the text layer of a scan, see below |
| Text in a cropped part of the page | yes, measured | yes | |
| Attachment as a comment | yes, fact | yes | |
| Private notes of a program | yes, fact | yes | |
| Almost white text (3% grey) | **guess** | no | Found only by a limit that we choose |
| Tiny text (half a point) | **guess** | no | The same |
| White text with black text exactly over it | **no** | **no** | One letter cannot be told from the other by comparing pictures |
| Picture that its frame cuts off | **no** | **no** | The part outside the frame stays in the file |
| Label that replaces words when copying | **no** | **no** | `redact` takes these out already |
| Note inside the drawing instructions | **no** | **no** | Can be taken out by writing the instructions again |
| Entry that nobody knows | **no** | **no** | `redact` does it with a list of entries that may stay |
| Object that nothing uses, bytes after the end | **no** | yes | Saving writes only what the document uses |

### Nothing hidden, but alike

White words on a dark bar, words on a coloured box, light grey print, words printed twice to look bold, and a layer that is shown raised no alarm. Two did:

- **A scan with a text layer.** Its text is invisible, and is what makes the scan searchable. To the engine it is the same as hidden text.
- **Words that run over the edge of the page.** The letters outside are reported, correctly but without any harm in them.

## What cannot be found, or would be a guess

- **Whether something was meant to be hidden.** We see that text does not show, not why.
- **Whether a script or a link is harmful.** We see that it is there.
- **What is in a picture:** words in its pixels, data hidden in them, or what the camera wrote inside the picture file. None was tried.
- **What is inside an attachment.** We can name it and remove it.
- **Almost invisible text.** Any limit is ours. Too low misses it, too high reports light print.
- **Words that are covered in part, or by other words.** A letter counts as seen when anything in its place changes.
- **What an earlier version said.** The engine counts them. Showing them was not tried.
- **Anything no one has thought of.** So the tool may only list what it looked for.

Not tried, and needed before a tool is public: files from other programs, files saved for fast web view (they have two tables and might count as two versions), layers inside of drawings that a page reuses, pictures under a rectangle, signed files, Arabic text, passwords, phones.

## Speed

Everything but the hidden text takes no time worth naming. For hidden text each page is drawn twice: 17 ms a page of full text in Node, so 3.3 s for 200 pages and about 34 s for 2,000. That needs progress and results as they come, or a lower resolution. It was not measured in browsers.

## Found on the way: `metadata` left the properties in some files

"Remove everything" did **not** remove the author, title and other properties from files with a compressed table of places, which many programs write today. In the same files a new title was lost if the file had none before. MuPDF loses the first change of the list at the end of such a file and says nothing.

- `redact` was not affected: it changes other things first, and it checks its result. `compress` was not affected either.
- Fixed in S34 in `properties.ts` (`trailerToChange`), with tests that failed before (D-180).
- Lesson for the new tool: like `redact`, it must open its result again and look, before it hands it over. `metadata` does not do that yet.

## Proposal

One file in, a report, one button. Working title: "See what a PDF hides". The planning chat names it.

### What the report shows first

1. One line with a number: "4 things in this file that the pages do not show". With none: "We looked for 14 things and found none of them", with the list. Never more than that.
2. What can tell something about people, with its content, so that everyone can judge: hidden text (the words, and a click shows the place), comments, properties, attachments, earlier versions.
3. What can do something: scripts, programs to launch, forms that send, and web links with their addresses.
4. Folded away: thumbnails, private notes, layers that are shown, and the list of all that was looked for.
5. Guesses stand apart, under "Hard to see", in words such as "very light" and "very small".

### What "save a clean copy" removes

| On from the start | Off from the start, one tick each |
| --- | --- |
| Properties, XMP, private notes, thumbnails | Web links |
| Earlier versions, and what nothing uses | Answers in form fields |
| Attachments | Text that does not show, on pages that are one large picture: it makes a scan searchable |
| Scripts, launch, submit and import actions | Almost invisible and tiny text |
| Comments. A line says that the page then looks different | |
| Hidden layers, and text that does not show | |

It keeps bookmarks, tags for screen readers and page numbers. It says so, because they can repeat words of the page. The result is opened again and searched, and compared with the pages before. If a page without a comment or field looks different, there is no file, only the reason.

### What it must never say

- That a file is safe, clean, harmless or free of viruses, or that nothing is hidden in it. The name of the button is about the copy; the report never uses "clean" as a verdict.
- Antivirus, scan for malware, threat, or any word of that kind.
- That something was hidden on purpose, or by whom.
- That it replaces `redact`: words that people can see stay.

### Overlap with the tools that exist

| | `metadata` | `redact` | New tool |
| --- | --- | --- | --- |
| Purpose | Change or remove what a file says about itself | Take out what people **see** | Show and take out what they do **not** see |
| Properties, XMP, private notes | yes | yes | yes, the same code (`writeProperties`) |
| Attachments, scripts, thumbnails, versions | versions only | yes, always and all | yes, by choice |
| Comments, fields, links | no | only under a box | yes, by choice |
| Bookmarks, tags, labels for copying | no | removes all | keeps and names them |
| Hidden text | no | only under a box | yes, new |

- **Reuse:** `writeProperties`; from `redact` the lists of entries and actions (`hidden.ts`), finding and removing letters (`letters.ts`, the text step of `redactPdf`) and the way the result is checked (`check.ts`).
- **New:** comparing pictures for hidden text, cutting hidden layers, the report. The interface is a list with ticks and places on pages, close to the list of places in `redact`.
- `metadata` stays, for changing a title. Its page should point here for more, and the other way round.
- **Effort:** two sessions. One for the engine with golden cases and a run over the private library, one for the interface and the texts.

### To decide by the planning chat

1. Are comments removed from the start? I recommend yes, since people send files out with them by mistake.
2. Is text that does not show removed from the start? I recommend yes, except on pages that are one large picture.
3. Does the first version show almost invisible text? I recommend yes in the report, and off in the copy.
