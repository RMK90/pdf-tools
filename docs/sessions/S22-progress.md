# S22 progress

Read this first after a restart. One branch and one PR per batch. After CI is green: merge, staging, live checks, `pnpm check:zone`, production with ads off, live checks. `redact` stops at staging.

| Batch | Branch | State |
| --- | --- | --- |
| A `repair` | `s22a-repair` | public since 2026-12-25 (#58), live checks passed on both sites |
| B `convert-image`, `compress-image` | `s22b-images` | public since 2026-12-25 (#59), live checks passed on both sites |
| C Arabic text library, `pdf-to-text` | `s22c-text` | public since 2026-12-25 (#60, #65), live checks passed on both sites |
| D `crop-image` | `s22d-crop-image` | public since 2026-12-25 (#61, #65), live checks passed on both sites |
| E `bates` | `s22e-bates` | public since 2026-12-25 (#62), together with F, live checks passed on both sites |
| F `compare` (needs C) | `s22f-compare` | public since 2026-12-25 (#63), with E, live checks passed on both sites |
| G `redact` (needs C, staging only) | `s22g-redact` | on staging since 2026-12-25 (#64), live checks passed; `stagingOnly` keeps it out of the public build |

## Notes for the report

- The prompt says SPECS 12 lists "all nine tools". The batches name eight, and those are listed.
- There is no `corpus/` folder on this computer, so nothing could be run on it.
- Playwright's WebKit on Windows has no canvas in workers, like Safari before 16.4. There the page stands still while pictures are made: 3 s for a PNG of 12 megapixels. All other browsers stay under 20 ms.

- The first deployment of C stopped at one test: the height of the frame for a short and a long text. The test measured a frame that was still shrinking, the tool was right: the corrected test (`05c0ec7`, part of batch F) passed 60 of 60 times. It stopped the third run too, so C, D and E are published from commits that add only the corrected test to their batch (`da034bc`, `328ee3f`, `6314f9f`).
- `pnpm check:zone` failed twice for C at "Files as uploaded", and then passed twice. The first time Cloudflare answered with error 1104 for the page that had just been put up; the second time left no record, as only the first of three looks was printed. Now every look that is not right is printed. The check may be repeated once in a deployment, and has to pass as a whole.
- The computer went down unexpectedly on 2026-12-25 at 21:08 (UTC+4), while CI ran for #65. No deployment was cut off. #65 was merged after the restart, and C goes on from the check of the domain. The way to staging of a batch now runs while GitHub checks the public site for the batch before; nothing goes public before those checks have passed.
- E and F are released together, from the commit of F (`0bd8a63`), which contains E. The owner decided this on 2026-12-25 to save time. Every check still runs on that commit.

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
- G: a letter goes when its own ink is under a box (D-118). The first rule took parts of close lines too, and missed Arabic vowel marks. Random boxes on 56 documents found both.
- G: the worker comes in two files (D-117). Sizes are in the session report.
