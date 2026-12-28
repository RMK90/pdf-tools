# What the pages of a PDF do not show

How `inspect` works (S35, D-182). Public since S37 (D-185). The study before it: `docs/studies/hidden-data.md`. Code: `packages/pdf-core/src/inspect/`, `packages/ui/src/inspect-report.ts` and `inspect-tool.tsx`, `#inspect` in `apps/tool-frame/src/workspace.ts`. Proof: `inspect.test.ts`, the `inspect-*` golden cases, `e2e/inspect.spec.ts`.

## What it looks for

| Thing | How | From the start |
| --- | --- | --- |
| Text under a box or image | A letter in a colour of its own, with something painted on it later, of which at most a fifth is still seen (S36) | Removed |
| Hidden text: white, beyond the edge, without ink, cut off by a frame | The page is drawn with and without its text. A letter whose place looks the same is not seen | Removed |
| Text layer of a scan | The same, on a page that one picture covers by 85% | Stays |
| Comments, with author and text | Entries of the pages, all but links and fields | Removed. A line says that the pages then look different |
| Properties | The list of the file and its XML parts | Removed |
| Attachments, also as comments | Entries | Removed |
| Earlier versions | Counted by the ends of the file | Always go: saving writes one version |
| Hidden layers, also inside drawings that pages reuse, and by rules | Entries, and marks in the drawing instructions | Removed |
| Scripts, launch, submit and import | Actions, wherever they stand. The XML form (XFA) goes with the scripts, the fields stay | Removed |
| Web links | Actions | Stay |
| Thumbnails, data left by programs (`private-notes`) | Entries | Removed |
| Answers in a form | Entries. Everyone sees them, so they do not count in the first line | Stay |
| Very pale text (a change under 20 of 255), very small text (under 2.5 points) | As hidden text. The limits are ours, so they stand apart under "Hard to see" | Stay |

- The first line counts kinds of things, not places. Layers that are shown are listed and never removed.
- **Whole words** (S36). A word of which more than half the letters are hidden is named whole, and goes whole. Only a letter of it that shows more than three quarters of its ink stays. Three letters at least. A fringe of a letter at the edge of a box, up to a fifth of its ink, makes it neither seen nor pale.
- "Very pale" is only text whose own colour is close to what lies behind it.
- A word that is seen again whole, at most its own size away, is left out: older charts often lie under new ones, and the engine cannot take the one without the other. It then stays in the file, and says only what the page shows.
- Text under something is named apart, with the line that it can still be copied. Nothing says that somebody hid it. A second copy exactly under visible letters tells nothing new and is left out. So are letters that run over the edge of the page from a visible word.
- A signature is always taken out, because the copy is no longer the signed file. The report says so before, and the result after.
- The first row names every kind with its number, and leads to it. What programs note for one another, such as "Trapped: False", `xmp:MetadataDate` or `xmpMM:DocumentID`, is shown only with "Show all" (S37). A path or an address among it stays in view: one public file names a folder of a person. The other names have a word of ours, or stand without the prefix of the file.
- Pages are looked at in slices of a quarter of a second, so that results appear as pages are done. The button waits for the last page.

## The copy

1. Text goes through the redaction of the engine, with a small place on each letter. The place avoids letters that stay, and the spaces between them. `redact` finds its places the same way since S36 (`redact/spots.ts`).
2. Entries go, then everything that nothing uses. The file is saved twice: packed at once, the engine keeps what nothing uses.
3. The saved file is opened again. Every page is drawn and compared with before. Only the places of comments, fields and pale text that went may differ, and letters may move by a share of a dot (`mayMove` in `compare/pictures.ts`). Pages that had hidden text are looked at again.
4. Then a second reader searches it: `look-again.md`.

If a step fails there is no file, only the reason, the page and the kind that was taken out of it. One button makes the copy that keeps this kind, if anything else is left to remove. The result says what was removed, what is still in the file, with numbers, and what the tool cannot find.

## What it cannot find

The page says the first five in its first answer or in the report.

- Words or data in pictures, and pictures under a rectangle.
- What is inside an attachment.
- Words of which half the letters or fewer are covered.
- Text exactly under the same text.
- Whether a script or a link does harm, or whether something was hidden on purpose.
- Bookmarks, tags and labels for copying stay. They can repeat words of the pages.
- Entries that only one program knows, unless they hold a file.
- What an earlier version said. It is counted.

## Real files

56 public PDFs, 4,294 pages, fetched by `scripts/public-files/fetch.ts` from the addresses in `scripts/public-files/addresses.txt`: forms, instructions, laws, reports and papers of public bodies, 9 of them in Arabic. The files are never committed.

| Found | Files of 56 |
| --- | --- |
| Properties | 56 |
| Web links | 33 |
| Earlier versions | 17 |
| Hidden text | 14 |
| Private notes | 12 |
| Scripts, all of them in forms | 11 |
| Text under a box or image | 6 |
| Attachments | 6 |
| Very small text | 5 |
| Text layer of a scan | 4 |
| Thumbnails | 4 |
| Hidden layers | 2 |
| Very pale text | 2 |
| Launch | 1 |

Counted again on 29 December 2026 with the same result. Hidden text, or text under a box or image, is in 16 files. No file has comments. Not in the table, because everyone sees them: layers that are shown (5) and answers in a form (3). The first guide shows this table, and a test compares the two (`docs/GUIDES.md`).

The first line says 1 to 5 things, 3 in the middle. 54 files get a copy with the defaults, and the second reader finds nothing left in any. In the middle it takes 47 ms a page to look and 45 ms a page for the copy, in Node.

- **Hidden text.** In S35 it was in 16 files. I looked at places in each file, and every one was text that a page does not show: lines of the print shop beyond the edge or in white, old labels under a chart or a legend, words cut off by a frame, a white placeholder. The limits were set until no ordinary word was left among them.
- Nearly every file says who made it and with what, so "properties" is in all of them. That is no alarm but the purpose of the tool.
- Fast web view: about 30 of the files have it, and none counts as two versions for it.
- Also tried: files from many programs, signed files, passwords, Arabic, layers in reused drawings.

### Files that get no copy with the defaults

Two Arabic reports of the FAO, for one reason. The comparison sees it.

**Two lines that lie on each other.** In `cb4474ar` a hidden running title lies 10 points from a visible one of 12 points. In `ca9692ar` an old English label lies exactly under an Arabic one on a map. The engine takes every letter whose line is touched, and no spot is free. Each file has such a place among its hidden text and another among its text under a box, so the button that keeps a kind must be pressed twice. Then both give a copy. `crossingPdf` in `fixtures/hidden.ts` does the same in a few lines. Correcting it means taking the letters out of the drawing instructions ourselves: one to two sessions, and delicate.

### What was lost when a page was written anew

The first two were corrected in S37, for `inspect` and `redact` alike. Neither comes from Arabic letters.

1. **Settings that a reused part begins with** (`redact/parts.ts`). A page sets the spacing of letters, then sets it back just before it draws a reused part, such as a footer. The engine takes every part for one that begins with the usual settings and leaves the setting back out, in the page and in the part. The same holds for the space between words and lines, the width, height and way of painting of text, and the width of lines, also for parts inside parts. Now each part says before the work with which settings it begins, and after it each part sets back what the page leaves behind. Not covered: a part that begins with the font of the page, which no file here does.
2. **The width of a letter** (`redact/strings.ts`). When one letter goes from the middle of a string, the engine forgets how wide it was, and the rest of the line moves up. The commonest case is the space beside a word. In narrow or spaced text it counts wrongly even when nothing goes. Now each letter is an instruction of its own during the work, and strings are joined again after it.

3. **Widths that two fonts share** (`redact/fonts.ts`), for `redact` alone, and our own fault. A font keeps only the letters that the file still shows. Two fonts can share one list of widths, and it was cut once for each, so letters of both lost their width. Text then stood wrong, also on pages without a box, where the check compares only words. Now the letters of all fonts that share a list count.

`node scripts/public-files/copies.ts` counts, in a few minutes: a copy from `inspect` at the first press, and from `redact` with the middle word marked on up to twelve pages of each file. 55 of the files have words to mark.

| | Before S37 | After |
| --- | --- | --- |
| `inspect` gives a copy | 54 of 56 | 54 of 56 |
| `redact` gives a file | 43 of 55 | 48 of 55 |
| of these, nothing beside the marks looks different | 17 | 39 |

## Speed

Through the interface, on the development computer, from choosing the file until the whole report, and from the button to the result:

| | 46 pages, 27 ms a page | 31 pages, 60 ms a page | 18 pages, Arabic |
| --- | --- | --- | --- |
| Chromium | 1.7 s, 1.9 s | 2.2 s, 5.5 s | 0.4 s, 0.3 s |
| Firefox | 1.7 s, 3.0 s | 2.7 s, 6.6 s | 0.4 s, 0.3 s |
| WebKit | 1.7 s, 2.4 s | 2.2 s, 6.1 s | 0.4 s, 0.4 s |
| Phone profile | 1.7 s, 2.0 s | 2.2 s, 5.6 s | 0.5 s, 0.3 s |

So 25 to 85 ms a page to look, and 15 to 210 ms a page for the copy. The phone profile slows the page down four times and not the worker, so a real phone may take up to four times as long. The slowest file, a map sheet, takes 2.6 s a page.

`pnpm bench:tools inspect`, the copy alone: 100 MB in 2.3 to 3.8 s, 2,000 pages in 4.5 s (Chromium), 9.0 s (Firefox) and 17.7 s (WebKit). Longest stall 90 ms, 398 MB for a file of 200 MB. All within `SPECS.md` 5.3.
