# The workspace: one layout for every tool

Code: `packages/ui/src/workspace.tsx`, `workspace.css` and `page-stage.tsx`; `apps/web/src/scripts/tool-frame.ts`
for the page around the tool. Proof: `e2e/first-window.spec.ts` for every tool and `e2e/workspace.spec.ts` for
those that show a page to work on, at 1280x900 and 390x844, in all three engines.

## What it does

- Before a file is chosen, the tool is a drop zone in the page. On narrow screens the introduction above it shows
  two lines and a button for the rest, so that the tool comes sooner. The whole text is in the page.
- Once a file is chosen, the tool fills the window, and the page moves so that the tool begins at its top. The
  drop zone becomes one line with the name of the file and "Change file".
- From 48 rem of width, the page to work on stands on one side and the options beside it. The options scroll, the
  page and the main button stay.
- On narrower screens the page comes first, then the options, except where something has to be decided before the page
  helps: `first-visit.md`. The main button stays at the bottom of the window.
- The whole page fits at first. Minus and plus go from half to four times that size.
- Beside the main button a few words say what it will do, such as "3 files will be made" (`will.ts`).
- How the keys work is behind the "?" button. The keys work whether it is open or not.
- In tools that show a page to work on, the grid of pages is folded under "Pages: all", and says how many are chosen. Options named in `moreOptions` of
  the registry are folded under "More options". What is folded is made when it is opened the first time.

## Rules

- A tool fills the window as soon as it has a file, in every state, also while it works and with its result. That
  never depends on what is in the file. The frame sends `fill`, without a value; the page around it takes the height from the window.
- Without scripts the place of the tool says in one line that it needs them (`tool.needsScripts`, `<noscript>` in `ToolPage.astro`, the only
  component that has the frame). The line "The tool didn't load" stays away then (`global.css`). Proof: `e2e/recovery.spec.ts`.
- Every part of a tool stands in `Workspace`, as `stage` or as `side`. Both share one root, so that a tool finds
  its parts in either.
- Messages of the tool and problems stand in one place (`.says`), which does not move the page.
- Without a file, the sentence that one was skipped or is too large stands inside the drop zone, in the place of the words below
  the button (`data-empty` in `components.css`). The frame keeps the height of the empty tool and sends nothing.
  `e2e/skipped-file.spec.ts` goes through every tool at 1280 and 390 px, and through every language on a phone.
- A tool for several files (`bates`) shows their list beside the page. On a phone lists come after the options.
- Buttons, ticks, fields and sheets are the parts of `packages/ui/src/parts`. One button of a view is `primary`. What can't be
  used yet is `isOff`, and keeps the focus. A link that saves a file and a field for files are no buttons, so they
  have the class `button`, which looks the same. Passwords stand in the same box, without `Field`, since nothing may hold them.
- Choices of two or three short values are one `SegmentedChoice`, with the hint of the chosen one only (`chips.tsx`). Nine shapes
  of a picture, or the sizes of a photo, stay a row of `choice-row`, which takes more lines. Places on
  a page are chosen on a small picture of a page (`PlacePicker`); their names are there for screen readers.
- A single file that needs a password shows the field and the main button, and no empty page. In `unlock` the main button takes
  the password. The state never holds it: the button asks the field.
- `compare` has two named places instead of a list (`compare-files.tsx`). The order of the files is the order of the places.
- `compare` takes the same layout once it has an answer: the pages on one side, the differences beside them. It does
  so for files that are the same, too, so the page around the tool learns nothing.

## What can be pressed

Proof: `e2e/first-window.spec.ts` measures every tool with its file and its result, `e2e/one-scrollbar.spec.ts` with long
lists, and `e2e/tool-targets.spec.ts` the states between, all with `e2e/measure-step.js`.

- Whatever can be pressed is 44 pixels high and wide, with a mouse too. Beside a large page a row of a file has the
  name above and the buttons below, and links that save one file are as high as a button.
- No text is under 12 pixels, and nothing reaches over the edge of the window or of the part it stands in. What does not fit in one row
  of choices goes into the next one: a row that scrolls sideways hides what is in it.
- `node scripts/design/tool-steps/steps.ts --out=<folder>` takes a picture of every step of every tool, with each thing
  unfolded, and `tool-steps/sheets.ts` puts them beside one another. With `--measure` it measures the same steps, and
  `tool-steps/table.ts` lists the faults. Run it after a change that many tools share.

## One scrollbar

Proof: `e2e/one-scrollbar.spec.ts`, for every tool.

- Beside the page, one thing scrolls at most: the panel (`.workspace-side`), or one list in it, never both.
- A list that draws only its rows in view does not scroll by itself there. `scroll-box.ts` finds what scrolls it, so
  the styles decide. Name a new list in the rule in `workspace.css`, and use `useSeen`, `seenOf` and `showIn`.
- `split` is the exception: its list of files takes the room that is left and scrolls, at any height, and the panel
  does not.
- `compare` gives its list what is left, too.
- `edit-pdf` has all of the window, and a frame of its own (`edit-pdf.md`). Its pages scroll, and so does each panel beside them by itself
  (`edit-pdf-pages.md`).
- On a narrow screen the page of every tool with a grid of pages scrolls, and nothing in it. The files of `split` open over the
  page. What is scrolled into view is measured from above the main button and below the bar, which stay in place (`coveredIn`).

## What stands on the stage

| Tools | Stage |
| --- | --- |
| `split`, `extract-pages`, `delete-pages`, `reorder`, `rotate`, `pdf-to-images` | The grid of pages. About five in a row on a wide screen and three on a phone, two in `rotate`, with a button each for larger and smaller. Its box is as high as its pages, up to the room there is |
| Those with `run.stage` | One page, large, to work on. In `inspect` the report comes first on a phone, and the page opens below the words that are tapped |
| `zip`, `unzip` | The list of the files, or of what is in the ZIP (`packages/ui/src/archive/`) |
| All others | `FileView`: the first page, or the picture, with the others one step away. `images-to-pdf` shows the page as it will be made. Picture tools say the size now and the size to come |

- Every page in view is drawn small first and then sharp (`thumbnail-service.ts`): nearly all of the time goes into the JPEG.
- `pdf-to-images` also shows one page with the pixels it will get (`sample-page.tsx`), counted as the engine does.
- `convert-image` and `compress-image` say what the first result will weigh by making it, 0.3 seconds after the last
  change, apart from any job. They do so only where that does not hold the page (`tryOut`).
- In `split`, each way applies as soon as it is chosen, and again as its field changes: `split.md`.
- What the tool says about clicking says "Tap" where a finger is the pointer. A message with "click" has a twin with
  the ending `.tap`, in both languages; a test finds the ones without. The pages around the tool keep "Click".
- In `header-footer`, a place with text also says it at a size that can be read, beside the place. The page itself
  stays true to the result.

## The closer look

Code: `viewer.tsx` and `viewer-zoom.ts`. Proof: `e2e/viewer.spec.ts` and `viewer-zoom.test.ts`.

One viewer for every thumbnail, page and result: `useViewer()` opens it with the number of things, their names and
how to draw one. Fit to page, fit to width, larger, smaller, previous and next, by button, key or wheel, and by two
fingers. Escape closes it, the focus stays inside and goes back to where it came from.

## Results

Code: `made.tsx` and `job.tsx`. Proof: `e2e/results.spec.ts`.

- What was made stands on one side, what is said about it and the download on the other. On a phone the download
  stays at the bottom of the window.
- A PDF shows its first 12 pages, and the viewer has all of them. Several files show one thumbnail each. Pictures
  show themselves. Compressing and the picture tools show before and after.
- A thumbnail is drawn when it comes into view, from the file that was made, never from the one that was chosen.
  `Workspace` keeps one result open at a time. A result with a new password is opened with it. The password is
  kept with the result, never in the state, and is forgotten with it.

## Boxes

Code: `box-drag.ts` (where a box goes when it is pulled) and `box-frame.tsx` (the pointer, the parts to pull, the
keys). Used by `crop`, `crop-image` and `redact`. Proof: `box-drag.test.ts` and `e2e/box.spec.ts`: every corner and
edge, and a move, three times in a row, each within 2 pixels of the pointer, by mouse in three engines and by
finger in Chromium, the only one that Playwright can tell to drag with a finger.

- The layer over the page holds the pointer from the press to the release. It is never replaced meanwhile, and what
  a drag needs is kept outside the state. The browser's own dragging of pictures and choosing of text is off there:
  it took the pointer away, so that only the first movements of a later drag counted.
- A drag on a corner or an edge moves that part, inside the box moves it, and outside draws a new one. A box over
  everything cannot move, so a drag in it draws.
- The parts to pull are 44 pixels to hit, and stand out over the edge of the page. Into a small box they reach by a
  quarter, so that it can still be moved.
- When a page is enlarged, one finger outside the box moves the page. `redact` has a button for that instead.
- In `redact`, the parts to pull of the chosen box lie over the lines next to it. A mouse more than 8 pixels away
  from the box means what lies there: another box, or a new one. A finger gets all 44 pixels.

## Going on with another tool

A result offers the tools in `next` of the registry entry, as far as they take what was made: `apps/tool-frame/src/next.ts`. Several files go only to a tool that takes several. A click

1. takes the files of the result out of the `Workspace`, which then ends, with its engine and its passwords,
2. shows the other tool in the same frame and adds the files to it, as if they had been chosen,
3. tells the page `{ type: 'open', tool }`. `apps/web/src/scripts/show-page.ts` fetches the page of that tool and replaces every `data-part`, the head and the address. The frame and the places for ads stay as they are.

A result with a password is locked in the next tool, which asks for it. Without a network the tool goes on, and the page hides the texts of the tool before. "Back" loads the page before, with an empty tool.

A new part of the tool page that depends on the tool needs a `data-part`, or it stays as it was.
