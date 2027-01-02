# Add text to a PDF

Code: `text-tool.tsx`, `text-items.ts` and `placed-items.tsx` in `packages/ui/src/`, `packages/pdf-core/src/stamp/`
and `packages/pdf-core/src/text/` (see `docs/spikes/S10-text.md`), and `apps/tool-frame/src/page-fonts.ts`. Proof: the
tests beside the code, the `add-text-*` golden cases with `packages/golden/test/add-text.test.ts`, and
`e2e/add-text.spec.ts`.

## What it does

- Text, a tick, a cross, a dot, or today's date, where the page is clicked. With the keyboard, Enter on the page puts it in the free
  place nearest to the middle of what is in view. Things are moved, resized, duplicated and removed as `signing.md`, "Handling", says.
- The size, the colour, bold and the white background of a chosen text are in the bar beside it, and the alignment too, on a phone behind "More".
  The same choices beside the page are for the next text.
- A corner makes the letters larger. A handle at the side changes the width alone, and the lines break anew.
- Text is typed on the page itself. Escape or a click elsewhere finishes it. Enter, or a click on the
  chosen text, opens it again. An empty box is not kept.
- The date is ordinary text. Marks are lines, not letters, so they are not found as text.
- Every paragraph takes its direction from its first word. Arabic grows to the left of the place that
  was clicked, Latin to the right. Lines break at the edge of the page. Numbers in Arabic stand as the browser shows
  them: `stamps.md`, "The order of a line".
- Size 6 to 72 points, four colours that can be read on white, three alignments.
- Bold is for a whole box, not for single words, and also for the date. The button "Bold", or Ctrl+B or Cmd+B while
  typing. A new box takes the last choice, as with size and colour. Marks have no bold. There is no italic.
  The letters come from Vazirmatn Bold and Noto Sans Bold, never thickened by the browser or the engine.
- The last 100 actions can be undone, with buttons or keys. One drag, or typing in one box, is one action.
- At most 500 things in a file and 1,000 characters in a box. The tool says so when a limit is reached.

## What it does not do

- It cannot change or remove what is in the file. The page says so in its introduction and in its first
  question, and the tool above the controls.
- **The white background covers and does not delete.** What is under it stays in the file. The tool says so
  beside the option, and the page in a question.
- A file with form fields can be used. The tool then names the tool "Fill in a PDF form". It is no link,
  since the sandbox of the frame does not let it lead the page elsewhere.

## In the file

- Real text with embedded fonts, on top of the page, in the order it was typed. Page contents, fields,
  links, bookmarks and metadata stay as they were. Places follow the page as it is seen, so turned and
  cropped pages work.
- Each font is in the file once, with only the letters that are used: at most four, two regular and two bold.
- D-043 applies: a file that needed a password to open needs the same one afterwards.

## Privacy

- The tool fills the window (`workspace.md`), and both notes about form fields take the same room, so the height of the
  frame says nothing about the file.
- All four fonts are loaded with the engine, before a file is ready. Only the tools that offer bold load the
  bold ones: this one and those of `docs/tools/stamps.md`.
- The fonts of the box people type in are the files that the engine has already loaded. Fonts named in a
  style sheet would be asked for with the first letter, while a document is open.

## Speed

`pnpm bench:pages --text` types on a page and saves 100 texts on 200 pages, within the budgets of SPECS 5.3.
Every other box is bold. A key comes every 10 ms (D-126). Measured on 2026-12-24 on the owner's computer, the slower of two runs:

| Browser | Typing and placing: longest stall | Saving | Saving: longest stall |
| --- | --- | --- | --- |
| Chromium | 91 ms | 188 ms | 9 ms |
| Firefox | 15 ms | 200 ms | 2 ms |
| WebKit | 16 ms | 180 ms | 15 ms |

What bold added to the tool, on the same day:

| | Before | With bold |
| --- | --- | --- |
| Loaded, engine included | 11.57 MB, 5.10 MB compressed | 12.33 MB, 5.46 MB compressed |
| First visit on slow 4G, phone 4 times slower: the tool can take a file | 2,302 ms | 2,289 ms |
| The same visit: a file chosen at once is open | 28.6 s | 30.2 s |
| Largest Contentful Paint, English and Arabic | 1,168 and 1,268 ms | 1,172 and 1,252 ms |

`pnpm bench:mobile` measures the visits, `pnpm bench:pages --paint` the paint of other pages in the same way.
