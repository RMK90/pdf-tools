# Take out what is under a box

How `redact` works. Code: `packages/pdf-core/src/redact/`, `packages/ui/src/redact-tool.tsx`, `packages/ui/src/redact-report.tsx`. Public since the owner tried it on staging with files from other programs and found nothing left under the boxes (D-114, D-123).

## What goes

1. **Letters.** A letter goes as a whole when its own ink is under a box. Its place in the line is not used for that: places are as high as the line and reach into the lines above and below, so whole words beside a box would go unseen. Text without ink, as in the text layer of a scan, goes by the core of its place. Vowel marks go with their letter. The engine takes every letter whose place is touched, so each letter is touched where no other one lies (`spots.ts`, S36). Before, a large word just below a box could lose letters. What stays in the line stays where it was, also when the space beside a word goes (S37, `inspect.md`, "What the engine forgets"). Before, the rest of the line moved up by the space, and the next letter could come under the box and go too. This holds for text that is white, invisible, on a hidden layer, in a form, in a pattern or in a font of drawings.
2. **Pictures.** The pixels under a box become white, also in masks. What was a JPEG becomes a JPEG again, no coarser than it came and never under 92. A picture that the engine cannot read goes as a whole. On other pages, and in other places of the same page, a shared picture stays whole, and the result names those pages.
3. **Shapes.** Upright rectangles and straight lines are cut. Any other shape that a box touches goes as a whole, and so does one that is filled with a pattern.
4. **Notes, links and form fields** that a box touches go as a whole, with the answers to them. A field goes with its value, on every page that shows it.
5. **From the whole file, always (D-113):** bookmarks, tags, `ActualText` and other labels, attachments, properties, XMP, scripts, named places, thumbnails, earlier versions, signatures, names of layers. Only entries on a list of known ones stay (`hidden.ts`), so a new kind of entry goes too.
6. **Fonts** keep only what the file still shows: their programs, their lists of letters, widths and names.

Only the box that was drawn is painted. So nothing is ever hidden without being taken out.

## The check of the result

The result is saved, opened again and searched before it is handed over (`check.ts`):

- no earlier version, and none of the entries above;
- no letter, note, shape or picture part under a box, seen or not;
- every box has only its colour;
- the words of all pages without a box are the same as before, except where a field was taken out.

If anything is found there is no file, only the reason and the advice to make pictures of the pages first.

## The same words elsewhere

Words that lost a letter are looked for in the whole result: first as they stood together, then one by one. Words under four letters (three in Arabic) count only as part of more, and numbers from two digits. Rare words come first. The person can look at each place and mark all places of a word at once. At most 1,000 places are listed, and the notes say so.

## Limits

The page of the tool names those that people have to know.

- The size of a box, and the gap beside it, show how long a word was.
- Words in pictures are not searched. Neither are other spellings.
- Of a turned picture the engine clears the upright rectangle in the picture itself, which is more than the box.
- The file gets harder to use with a screen reader, since the tags go.
- Gradients made of triangles can hold a picture and cannot be cut. Such a file is refused.
- A person can still mark the wrong place. That is why the finished pages are shown.

## Files that are refused

11 of 55 public files in S37, each with the middle word marked on up to twelve pages (`scripts/public-files/copies.ts`). Nothing was handed over that should not be. Causes, as far as looked at:

- **The words of another page read differently** in 6, 3 of them Arabic. The lists of letters and widths of a font are cut to what is still shown. Readers then take other letters for one word or lose a space, although the page looks the same.
- **Something is still under the box** in 5: a shape that is not cut, or a box that is not evenly black over a gradient. 2 of them are Arabic.

## Evidence

- One secret in about 20 places of a file (`fixtures/redact.ts`), read again by a reader that shares no code with the engine (`packages/pdf-core/test/second-reader.ts`): nothing left.
- 1,320 boxes at random places in 56 documents, most of them Arabic, black and white. With the box taken away again no ink was below in any of 1,200 looks (the rest are files with a password). Xpdf found text in 478 of 1,152 places before and in none after. No file was refused. A small version of this is a test.
- Formats of pictures: JPEG, fax, JBIG2, tables of colours, inks, stencils, a turned picture, and JPEG 2000. The last one was tested with one plain grey picture only, as nothing here can encode the format.
- The first rule for letters took parts of the next line when lines are close. No reader of text notices that, as nothing is left. It was found with a test for the lines beside a box.

## Speed and memory

`pnpm bench:tools redact`, on the development computer.

| | 100 MB | 2,000 pages | Longest stall |
| --- | --- | --- | --- |
| Chromium | 2.1 s | 6.9 s | 20 ms |
| Firefox | 2.5 s | 10.8 s | 9 ms |
| WebKit | 2.4 s | 7.0 s | 61 ms |

The engine needs 533 MB for a file of 200 MB. All within `SPECS.md` 5.3.

## Trying to break it

What a second person should try, best with files from other programs:

1. Copy everything from the result, and search it for the word in two other programs.
2. Open the result in a text editor and in a program that shows the objects of a PDF.
3. Boxes that only touch a word, on turned and cropped pages, and very small ones.
4. Scans with a text layer from other programs, and scans in unusual formats.
5. Filled forms, comments with answers, signed files, layers, files with a password.
6. A name that a line break or a hyphen divides, or that is spelled in two ways.
7. Whether anything beside the boxes is missing or looks different.
