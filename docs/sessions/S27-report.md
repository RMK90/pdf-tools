# Session report: S27 split, obvious on the first visit

- Date: 2026-12-26 to 2026-12-27
- Branch: s27-split-cuts, s27-report
- PR: https://github.com/RMK90/pdf-tools/pull/84 (merged), and a last one for this text
- Commit range: 5d4e185..91f15bd, and the closing pull request

## Summary for owner
- Split now asks "How do you want to split?" and lets people click between two pages to cut there. One click and "Split PDF" make two files.
- Every other way applies as soon as it is chosen, and again while its number is typed. Cuts can be added and removed afterwards.
- The new files are listed with "Leave out". Picking pages for each file works as before, as the last way in the list.
- On a phone three pages stand in a row, the scissors are always visible, and the page scrolls with nothing scrolling in it.
- The tools say "Tap" on a phone. The About page has your sentence for when ads are on.
- All of this is on the public site since 2026-12-27, 02:00 UTC, with ads off.
- For you to do: try it once on a real phone, and answer the question below.

## Completed
| Task | Evidence |
| --- | --- |
| 1. The ways to split, without "Apply" or "Quick start" | `packages/ui/src/split-ways.tsx`, `e2e/split.spec.ts`. "At bookmarks" only when one leads past the first page |
| 2. Cuts between pages | `packages/ui/src/page-grid.tsx`. A test compares the place to hit at the end of a row with one inside it, 44 px on a phone |
| 3. The files as a result, with "Leave out" | `packages/ui/src/split-files.tsx` |
| 4. One hint above the pages, and the reason under the button | `e2e/split-first.spec.ts` |
| 5. "Pick pages for each file", and the question before its files are dropped | `packages/ui/src/split-parts.ts`, `split-parts.test.ts`, `e2e/split.spec.ts` |
| 6. Undo, Redo and "Remove all cuts" beside the zoom buttons | `split-ways.tsx` |
| 7. Phone: three in a row, nothing scrolls in the page | `e2e/one-scrollbar.spec.ts` |
| 8. "Tap" for a finger, in every tool | Five messages in each language (corrected in S28). A unit test finds any other message with "click", `e2e/split-first.spec.ts` checks two more tools |
| Texts of the split page and the About page | `docs/sessions/S27-texts.md`, old and new |
| First-visit path, wide and narrow, both languages | `e2e/split-first.spec.ts`, in every browser |
| Keyboard, screen reader, Arabic, 4,000 pages | `e2e/split.spec.ts`, with the check for accessibility problems |
| Criterion 11 for split, and the least number of actions | `docs/tools/split.md` |
| Pictures at 1280 x 900 and 390 x 844 | In the pull request and `docs/sessions/S27-shots/` |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| A try on a real phone | No test can do it | You try it once |

## Test results
- Unit: 1944/1944, golden files among them
- E2E on `main` at 91f15bd, passed and skipped: Chromium 1704 and 5, Firefox 1699 and 10, WebKit 1699 and 10, phone profile 1695 and 14, dark 336 and 5. None failed
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/52033658395
- Live checks of staging: 1094 passed, 8 skipped, https://github.com/RMK90/pdf-tools/actions/runs/52036784495
- Live checks of the public site: 1093 passed, 9 skipped, https://github.com/RMK90/pdf-tools/actions/runs/52041517997
- `bench:pages`, `bench:ui`, `bench:mobile`: within all budgets
- Corpus run: not run

## Dependencies added or changed
None

## Decisions made this session
- D-134 to D-137, as you asked: cuts between pages, the phone layout of split, "Tap", the sentence on the About page.
- On a phone the ways are a list of the system, which takes one line. The files open over the page, so that they do not scroll inside it.
- A click on a page itself does nothing where pages are cut. Only the places between them cut.
- Files are numbered as they will be made, so a part that is left out has no number.
- "Where I choose" keeps the cuts of the way before it. "Remove all cuts" goes back to "Where I choose".
- Typing a number is one step for Undo, not one for each key.

## Questions for owner
### Blocking
None
### Non-blocking
1. The other tools with a grid of pages (extract, delete, reorder, rotate, PDF to images) still scroll their pages inside the page on a phone. Shall they get the layout of split? Proposal: yes, except reorder, where dragging needs a look first.

## Rule conflicts or risks noticed
- With three pages in a row, the thumbnails of split are about 100 px wide on a phone. S24 set 120 px. The test allows 95 px for split only.
- The first CI run of the pull request failed on four tests that I had added last and not run here. The fault was in the tests, not in the tools.
- `SPECS.md` 12 still describes split as "By parts that people build". It is true of one way only. Proposal: "By cuts between pages, every N pages, one file per page, by file size, at top-level bookmarks, or by picking the pages of each file".

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-134 to D-137

No branch other than `main` and no open PR remains.

## Suggested next session
- The layout of split on a phone for the other tools with a grid of pages.
- What the owner finds in split on a real phone.
- Offline use, steps 2 to 5 of the plan in the S25 report, beginning with the switch that removes a service worker.
- First run on the test library, with real Arabic PDFs.
