# Before saving, and cropping

In `edit-pdf`, on staging with it. Code: `packages/ui/src/editor/finish.tsx`, `finish-state.ts`, `finish-report.tsx`, `crop-panel.tsx` and
`crop-state.ts`, `apps/tool-frame/src/editor/finish.ts` and `save.ts`. Proof: `finish.test.ts`, `save-crop.test.ts`, `finish-state.test.ts` and
`crop-state.test.ts` beside the code, and `e2e/edit-pdf-finish.spec.ts`.

## Before saving

The arrow beside "Save" opens these choices over the page, and on a phone "Save" itself does, in a sheet. Whoever wants none of them presses "Save" and has the file.

| Option | The same as | What it does |
| --- | --- | --- |
| Set a password | `protect` | AES-256. One field, which can be shown. Nothing else is forbidden |
| File size: Smaller | `compress`, "Balanced" | Never larger |
| File size: Fit in an email | `compress-to-size`, with the sizes of `zip` | The room in an email of that size. Without it the smallest file, which says so |
| Remove hidden data | `inspect`, with what is ticked there | What stays is named in the result |

- **They hold for the next save too**, also of some pages, until another file is chosen. A number on the button says how many are on. They are no steps for undo, which is about the pages.
- **The password is kept until the file is closed**, in one place in memory and never in a state, since "Save" has to work with one press the next time too. If it is missing, the
  choices open by themselves and the field has the focus.
- One option is enough to save a file in which nothing else was changed. The engine then works on the file as it was chosen.
- **Comments and drawings:** removing hidden data takes out comments, and so would take out what somebody has just drawn. So "Keep comments and drawings" is ticked as soon as something was drawn or marked, and a line says that comments from before stay too. Without the tick, a line in the colour of a problem says that the drawings go.
- If something cannot be taken out without a change of the page, there is no file, and the same offer as in `inspect`: a copy that keeps it.
- The result lists what was done, and nothing else. The size is that before and after.

## The order

1. The work in the editor, `edit-pdf.md`, "Saving".
2. Hidden data. It has to see the file as it was edited, since an edit can hide something: a box over words, or a cropped page.
3. The size. After that nothing is added or taken out that would change it.
4. The password, written **together with** the size. Made afterwards it would add bytes to a file that just fits an email, and a locked file can't be made smaller.

Each of them opens the file that the one before has written, and closes it again. So the engine never holds two states of the file besides the opened one.

**At the very end** the file that is handed over is opened with its password, and everything is looked for in it (D-181):

- It does not open without the password.
- None of what was taken out is in it: entries by `checked` (`look-again.md`), and words by the text of each page that lost some, which must be as it was right after.
- Marks of the file that were removed or changed are not back (`edit-pdf-marks.md`).
- Changed lines still stand there. They were looked at with pictures before, and now by their letters, because pictures may have become smaller. Letters that were taken out as hidden may be missing, and none may be new.

## Cropping

"Crop" under "Organise pages" (`edit-pdf-pages.md`) puts the box of `crop` with its eight handles over the open page.

- It counts for the open page, at once. "Use on all pages" and "Use on these pages" give the same box to others, as a share of each page as it is seen now. Each pull, each
  press of a key and each of these buttons is one step for undo.
- **Hidden, not deleted.** The line above the page says so. With "Remove hidden data", text beyond the edge goes, and pictures there stay. That is said beside the option.
- While "Crop" is open, what goes is darkened. Otherwise every page, large or small, is shown as it will be: what lies beyond the edge is covered, and cannot be
  pressed. The page keeps its place and size on the screen, so that nothing moves. The search still finds words there, as they are still in the file.
- What lies on a page keeps its place. It is written first, and the page is cropped after that, before it is turned. So a crop is kept as a share of the page **as it is in its file**, and turns with it.
- What is added to a cropped page without a place of its own goes to the part that stays (`seen-part.ts`).
- A page that was cropped before can be cropped further, and not opened up, as in `crop`.
- A finger on the page scrolls. Only the handles and the box itself can be pulled by one.

## What it weighs

All of it runs in the worker that the editor loads anyway (D-199). `worker-lines` with gzip: 96,994 bytes before, 108,431 with this. With the marks of files as well (`edit-pdf-marks.md`) it is 116,173. Nothing is loaded once a file is open.

## Speed and memory

`pnpm bench:tools edit-pdf-finish edit-pdf-finish-locked edit-pdf-finish-smaller edit-pdf-finish-email edit-pdf-finish-hidden`

Memory of the engine for a file of 200 MB with 400 pictures, where 760 MB is the limit of the whole editor. Each case crops a page as well.
`node scripts/bench/tool-memory.ts <case> <empty folder>`:

| Option | Case | Memory |
| --- | --- | --- |
| Set a password | `edit-pdf-finish-locked` | 526 MB |
| Remove hidden data | `edit-pdf-finish-hidden` | 526 MB |
| Make it smaller | `edit-pdf-finish-smaller` | 526 MB |
| Fit in one email | `edit-pdf-finish-email` | 631 MB |
| Password, hidden data and one email | `edit-pdf-finish` | 631 MB |

So nothing is refused for its size. That took a change of the engine of `compress`, which had needed 1,175 MB and had run out of memory for the email:
`compress.md`, "Memory".

In Chromium a file that is in memory, as the edited one is, could be read for 2 GB in one piece of work and no further, so that
"Fit in one email" failed for 100 MB. `packages/pdf-core/src/blob-source.ts` says why, and keeps its pieces. The same ended "Compress" for a
merged file of 380 MB that went on to it without a download. Files that a visitor chooses are on disk and have no such limit.
