# S22 progress

Read this first after a restart. One branch and one PR per batch. After CI is green: merge, staging, live checks, `pnpm check:zone`, production with ads off, live checks. `redact` stops at staging.

| Batch | Branch | State |
| --- | --- | --- |
| A `repair` | `s22a-repair` | merged (#58), going to staging |
| B `convert-image`, `compress-image` | `s22b-images` | built, tested in all browsers here, PR open |
| C Arabic text library, `pdf-to-text` | `s22c-text` | built, tested in all browsers here |
| D `crop-image` | `s22d-crop-image` | built, tested in all browsers here |
| E `bates` | `s22e-bates` | built, tested in all browsers here, #62 |
| F `compare` (needs C) | `s22f-compare` | built, tested in all browsers here, #63 |
| G `redact` (needs C, staging only) | `s22g-redact` | |

## Notes for the report

- The prompt says SPECS 12 lists "all nine tools". The batches name eight, and those are listed.
- There is no `corpus/` folder on this computer, so nothing could be run on it.
- Playwright's WebKit on Windows has no canvas in workers, like Safari before 16.4. There the page stands still while pictures are made: 3 s for a PNG of 12 megapixels. All other browsers stay under 20 ms.

## Decisions

- A: a list of pages that was lost always means "partly back".
- A: the link to `repair` is in the page around the tool, since the sandbox of the frame lets no link lead out.
- A: `pnpm bench:tools <id>` measures any new tool; `scripts/bench/tool-cases.ts` says with which files.
- B: a worker does the work, and since this batch also the small picture in the list of files, for every tool that takes pictures. Firefox decodes on the page and moves the result over, the others in the worker (`docs/tools/images.md`, D-116).
- B: no page for AVIF to JPG. Playwright's WebKit reads no AVIF.
- C: the library is `packages/reading`. It knows no engine: letters with their places go in, text comes out. Letters are read in the engine's worker, which is one file, so every tool loads about 3 kB more (compressed).
- C: lines are not joined into paragraphs. No rule was reliable in both languages.
- D: a size in centimetres is made at 300 dots per inch, and that is written into the file.
- E: the preview shows the first file of the list. Each file comes back by itself, never merged.
- F: a line that only went to the next page is no difference. A page with hardly a word in common is one difference, not hundreds.
- F: `limits.maxFiles` is now enforced by the interface. Only `compare` sets it.
