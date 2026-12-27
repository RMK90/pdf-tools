# Splitting a PDF

Code: `packages/ui/src/split-parts.ts` (the plan), `split-ways.tsx` (how to split), `split-files.tsx` (the files),
`parts-panel.tsx` (picking pages for each file), `page-grid.tsx` (the pages and the places to cut).
Proof: `split-parts.test.ts`, `e2e/split-first.spec.ts`, `e2e/split.spec.ts`, `e2e/one-scrollbar.spec.ts`.

## What a person sees first

`SPECS.md` 11.2, criterion 11, for this tool. With a file of ten pages in it, the first window holds:

| | At 1280 x 900 | At 390 x 844 |
| --- | --- | --- |
| The question | "How do you want to split?" and every way side by side | The same question, the ways in one list |
| The instruction | "Click between two pages to cut there." above the pages | "Tap the scissors between two pages to cut there." |
| The pages | All ten, five in a row, with a dashed line between two | Eight or nine, three in a row, with scissors on every line |
| The main button | At the end of the panel, with "Cut the PDF in at least one place." | At the bottom of the window, with the same line |

## The least number of actions

After the file is in the tool, up to the start of the work, the click on "Split PDF" included.

| Job | Actions |
| --- | --- |
| Cut a file in two | 2: the place to cut, Split PDF |
| One file per page | 2: "One file per page", Split PDF |
| Every so many pages | 3: "Every few pages", the number, Split PDF. With the number 2 that stands there, 2 |
| Files of at most a size | 3: "By file size", the size, Split PDF. With the 10 MB that stand there, 2 |
| One part out of the middle | 5: two cuts, "Leave out" twice, Split PDF. On a phone 6, as the list has to be opened |

On a phone the ways are a list of the system, so choosing one takes one tap more. For one part only,
`extract-pages` is shorter, and it is linked from the page.

## Cuts

- In every way except "Pick pages for each file", the plan is a row of stretches with cuts between them. The ways
  only place cuts; people add and remove them afterwards. "Where I choose" keeps the cuts that are there.
- Each place to cut is a button with a name that stays, "Cut after page 3", and says whether it is pressed. The tip of a
  cut that is set says that it removes it.
- A cut after the last page of a row has a place to hit of the same size as the others. The grid leaves a strip free
  beside the last column for it.
- On a wide screen a click on a page itself does nothing in these ways, and the button on it enlarges it. On a phone a tap on
  the page enlarges it, and there is no button, which would crowd the scissors.
- A stretch that is left out is grey and makes no file. The others are numbered as the files will be.
- While nothing is cut there are no colours and no files.
- "At bookmarks" is offered only when a bookmark of the top level leads past the first page.
- By file size: see `pages.md`. A cut by hand afterwards can make a file larger than the limit.

## Picking pages for each file

For pages that are apart, files in another order, or typed ranges. Coming from cuts, the files are taken along. Going
back, they become cuts when every file is one run of pages and the files follow one another in the order of the
document. Otherwise the tool asks before it drops them, and Undo brings them back.

## Keys

| Key | Where the pages are cut | Where pages are picked |
| --- | --- | --- |
| Arrows, Home, End, Page Up, Page Down | From one place to cut to another | From page to page |
| Space, Enter | Cut, or remove the cut | Put the page in the file, or take it out |
| P | Enlarge the page before the place | Enlarge the page |
| Ctrl+Z, Ctrl+Y | Undo, redo | Undo, redo |

The arrows follow the direction of the page, so in Arabic the left one goes on.

## Scrolling

Beside the page the list of files scrolls, and the pages in their own box. On a narrow screen the page scrolls and
nothing in it does, the button stays at the bottom, and the files open over the page. Places to cut are drawn with
their rows, so a file of 4,000 pages has no more of them on the page than a short one.
