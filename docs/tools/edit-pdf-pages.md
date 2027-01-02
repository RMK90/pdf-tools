# Pages in the editor: "Organise pages" and the panels

On staging. The frame around them is in `edit-pdf.md`, pages from elsewhere in `edit-pdf-add-pages.md`, and how cropping is saved in `edit-pdf-finish.md`.

Three components, with the props of `packages/ui/src/editor/contract.ts`:

| Component | Where | What |
| --- | --- | --- |
| `OrganisePages` | `editor/organise/` | All pages as a grid, in place of the one page |
| `SidePanel` | `editor/panels/` | 168 px at the start of a wide window: small pages, contents, comments |
| `CommentsPanel` | `editor/panels/` | 320 px at its end, and all of a phone: every mark and note |

## The grid

`organise/tiles.tsx` draws it, for the large view and for the small pages of the side panel alike.

- **Only pages in view exist.** Where a page lies is worked out (`tile-layout.ts`) and never measured, so 2,000 pages cost what 40 do. The page with the focus stays as well, or the keyboard would lose its place while people scroll.
- The box scrolls, not the window. So nothing around it learns how many pages there are.
- All pages have room for the highest one, as they are turned now, up to 1.45 times the width.
- **Carrying** (`use-tile-drag.ts`): a mouse carries once it has moved 6 px, a finger once it has rested for 0.4 s, since a finger that moves at once scrolls. A green line stands in the gap where the pages would land, and the two pages beside it part. Nothing else moves, so a long file does not jump. Near the top and the bottom the grid scrolls, faster the closer the pointer is. Escape puts the pages back.
- The phone's own menu does not open for a held finger. The right mouse button opens the menu with the actions.
- Files can be dropped into a gap too. Dropped anywhere else, they go to the end.

## Choosing

`chosen-pages.ts` keeps the chosen pages by their numbers, so a page stays chosen wherever it goes. A click chooses one, Ctrl adds or takes away, Shift takes all up to there, and Ctrl with Shift adds them. A finger adds or takes away with each tap. The count in the bar opens a field to type pages in, "All" and "Clear".

With nothing chosen, the actions are off and stay in view. The keys then act on the page that has the focus.

| Keys | |
| --- | --- |
| Arrows, Home, End, Page Up, Page Down | go from page to page |
| Space; Shift with an arrow | choose one; choose several |
| Ctrl+A; Escape | all; none |
| Alt with an arrow | move the pages, by one place or one row |
| R, Shift+R; Ctrl+D; Delete | turn; duplicate; delete |
| Enter, or two clicks | open the page |

What moved where is said by the notice of the pages ("Page 3 is now 1 of 6"). Pages are called by the places where they stand, because that is the number below them.

## A copy of a page

A copy gets the next number, as an added page does, and `PagesState.copies` says whose copy it is. Copies stand together after the last chosen page and are chosen then.

- **On the screen** a copy has the pictures, words, lines and marks of its page: nothing is drawn or read twice.
- **What lies on it is copied as it stands now** (`organise/copies.ts`): text, signatures, drawings, marks, changed marks of the file, changed lines, cropping, and answers in fields. From then on the two are independent.
- **One undo.** The copied things are no step of their own part. Undo takes the page away with all that is on it, and redo brings both back.
- **At the save** the engine opens the file with the copies at its end (`openWithCopies`, `page-copies.ts` in `packages/pdf-core`). So every later step, and every check of the result, works with one document in which each page is one page.

In the saved file:

| | |
| --- | --- |
| Letters, images, content | shared with the page, so the file hardly grows |
| Marks and notes | copied, with their replies and authors |
| Fields | fields of their own, named `name_2` and so on. Two with one name would share one answer. A field that stands on several copied pages becomes one for each of them |
| Signatures in fields | the field is copied, and the signature is not: it would not be valid |
| Links and bookmarks | those on the page are copied; others still lead to the first page |

## Cropping

"Crop" shows the first chosen page large, with a box. The box counts for all chosen pages at once and is one step for undo per pull. "Use on all pages" gives it to the rest, and "Show the whole page" takes it off.

## Comments

Cards by page and down each page: what it is, the page, the words, and the author and date as the file gives them. Ours have no author (D-261). The one that is chosen on the page is framed and scrolled into view. At most 2,000 are listed. They are listed once: while this panel is open, the side panel shows its pages, and its own list of comments closes this one.

## Tests

`e2e/edit-pdf-organise.spec.ts`, `e2e/edit-pdf-add-pages.spec.ts` and `e2e/edit-pdf-panels.spec.ts`, with the helpers in `e2e/organise-ui.ts`. Saving copies: `apps/tool-frame/src/editor/save-copies.test.ts`.
