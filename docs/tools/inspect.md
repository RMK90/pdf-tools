# What the pages of a PDF do not show

How `inspect` works (S35, D-182). On staging only. The study before it: `docs/studies/hidden-data.md`. Code: `packages/pdf-core/src/inspect/`, `packages/ui/src/inspect-report.ts` and `inspect-tool.tsx`, `#inspect` in `apps/tool-frame/src/workspace.ts`. Proof: `inspect.test.ts`, the `inspect-*` golden cases, `e2e/inspect.spec.ts`.

## What it looks for

| Thing | How | From the start |
| --- | --- | --- |
| Text that does not show | The page is drawn with and without its text. A letter whose place looks the same is not seen | Removed |
| Text layer of a scan | The same, on a page that one picture covers by 85% | Stays |
| Comments, with author and text | Entries of the pages, all but links and fields | Removed. A line says that the pages then look different |
| Properties | The list of the file and its XML parts | Removed |
| Attachments, also as comments | Entries | Removed |
| Earlier versions | Counted by the ends of the file | Always go: saving writes one version |
| Hidden layers, also inside drawings that pages reuse, and by rules | Entries, and marks in the drawing instructions | Removed |
| Scripts, launch, submit and import | Actions, wherever they stand. The XML form (XFA) goes with the scripts, the fields stay | Removed |
| Web links | Actions | Stay |
| Thumbnails, private notes of programs | Entries | Removed |
| Answers in a form | Entries. Everyone sees them, so they do not count in the first line | Stay |
| Very pale text (a change under 20 of 255), very small text (under 2.5 points) | As hidden text. The limits are ours, so they stand apart under "Hard to see" | Stay |

- The first line counts kinds of things, not places. Layers that are shown are listed and never removed.
- Words count as hidden only when more than half of their letters are, three letters at least. A second copy exactly under visible letters tells nothing new and is left out. So are letters that run over the edge of the page from a visible word.
- A signature is always taken out, because the copy is no longer the signed file. The report says so before, and the result after.
- Pages are looked at in slices of a quarter of a second, so that results appear as pages are done. The button waits for the last page.

## The copy

1. Text goes through the redaction of the engine, with a small place on each letter. The place avoids letters that stay, and the spaces between them.
2. Entries go, then everything that nothing uses. The file is saved twice: packed at once, the engine keeps what nothing uses.
3. The saved file is opened again. Every page is drawn and compared with before. Only the places of comments, fields and pale text that went may differ, and letters may move by a share of a dot (`mayMove` in `compare/pictures.ts`). Pages that had hidden text are looked at again.
4. Then a second reader searches it: `look-again.md`.

If a step fails there is no file, only the reason and the page.

## What it cannot find

The page says the first five in its first answer or in the report.

- Words or data in pictures, and pictures under a rectangle.
- What is inside an attachment.
- Words covered only in part or by other words: a letter counts as seen when anything in its place changes.
- Text exactly under the same text.
- Whether a script or a link does harm, or whether something was hidden on purpose.
- Bookmarks, tags and labels for copying stay. They can repeat words of the pages.
- Entries that only one program knows, unless they hold a file.
- What an earlier version said. It is counted.

## Real files

56 public PDFs, 4,294 pages, fetched by `scripts/public-files/fetch.ts` from the addresses in `scripts/public-files/addresses.txt`: forms, instructions, laws, reports and papers of public bodies, 8 of them in Arabic. The files are never committed.

| Found | Files of 56 |
| --- | --- |
| Properties | 56 |
| Web links | 33 |
| Earlier versions | 17 |
| Hidden text | 16 |
| Private notes | 12 |
| Scripts | 11, all of them forms |
| Attachments | 6 |
| Thumbnails | 4 |
| Text layer of a scan | 4 |
| Hidden layers | 2 |
| Launch | 1 |
| Hard to see: very pale, very small | 4 and 5 |

The first line says 1 to 5 things, 3 in the middle. 54 files get a copy with the defaults, and the second reader finds nothing left in any. In the middle it takes 47 ms a page to look and 45 ms a page for the copy, in Node.

- **Hidden text in 16 files.** I looked at places in each file, and every one was text that a page does not show: lines of the print shop beyond the edge or in white, old labels under a chart or a legend, words cut off by a frame, a white placeholder. The limits were set until no ordinary word was left among them.
- Nearly every file says who made it and with what, so "properties" is in all of them. That is no alarm but the purpose of the tool.
- Fast web view: about 30 of the files have it, and none counts as two versions for it.
- Also tried: files from many programs, signed files, passwords, Arabic, layers in reused drawings.

### Files that get no copy with the defaults

The engine changes the spacing of letters in a few lines when it writes a page anew, in files that set the spacing apart. Both are Arabic reports of the FAO. The comparison sees it and there is no file. Without the tick at hidden text they get their copy. `redact` refuses such files for the same reason.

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
