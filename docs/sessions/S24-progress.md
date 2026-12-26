# S24 progress

Read this first after a restart. One branch and one PR per batch, each on top of the one before. After CI is green: merge, staging, live checks. Production once at the end, from a green `main`, with ads off. `redact` stays on staging.

| Batch | Branch | State |
| --- | --- | --- |
| A shell page, B shared parts | `s24a-shell` | in progress |
| C page grids | `s24c-grids` | |
| D a real view of the file | `s24d-views` | |
| E results | `s24e-results` | |
| F left open by S23 | `s24f-rest` | |

## Plan

- **A.** `ToolPage.astro`: less height above the tool; the introduction clamped to two lines below 48rem, with a button. `fillsWindow` is true for every tool as soon as there is a file, also while it works and for its result.
- **B.** The line for the file, the sticky action and the side by side layout of S23 for all tools (`workspace.css`). `will.ts` says beside the button what will be made. `viewer.tsx` is the one closer look, opened through a context.
- **C.** The grid is the stage and its tools the side. Cells have the proportions of the pages. Two buttons in place of the radios. `split`: one choice for each automatic way.
- **D.** `FileView` for tools with no page of their own, built on `PageStage`. Views of their own for pictures, `images-to-pdf` and `pdf-to-images`.
- **E.** The result has the same two sides: what was made, and the download beside it.
- **F.** `header-footer` texts, labels, the offline stall, typing, the second try of the packages, two benchmark cases, a green `main` before production.

### Added to F by the owner during the session: Arabic from the full read of S22

- [ ] `convert-image`, answer on formats: «وبنهايتي ‎.jpeg و‎.jfif أيضًا» becomes «وبالامتدادين ‎.jpeg و‎.jfif أيضًا»
- [ ] `convert-image`, step 4: «أو واحدة واحدة» becomes «أو واحدةً تلو الأخرى»
- [ ] `webp-to-png`, step 2: «أبقِ PNG صيغةً جديدة» becomes «اترك الصيغة الجديدة على PNG»
- [ ] `webp-to-png`, facts: the label «المساحة» becomes «مساحة التخزين»
- [ ] `compare`, answer on many marks: «تبدو الخطوط والجداول والصور» becomes «تبدو الخطوط المرسومة والجداول والصور»

## Decisions

- Every tool takes the height of the window while it has a file, in every state. The frame then says nothing about the number of pages, so the grid inside may be as high as its content.

## Notes for the report

- Before pictures: `docs/sessions/S24-shots/`, taken on dea7579.
