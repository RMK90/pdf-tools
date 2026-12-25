# S22 progress

Read this first after a restart. One branch and one PR per batch. After CI is green: merge, staging, live checks, `pnpm check:zone`, production with ads off, live checks. `redact` stops at staging.

| Batch | Branch | State |
| --- | --- | --- |
| A `repair` | `s22a-repair` | in work |
| B `convert-image`, `compress-image` | `s22b-images` | |
| C Arabic text library, `pdf-to-text` | `s22c-text` | |
| D `crop-image` | `s22d-crop-image` | |
| E `bates` | `s22e-bates` | |
| F `compare` (needs C) | `s22f-compare` | |
| G `redact` (needs C, staging only) | `s22g-redact` | |

## Notes for the report

- The prompt says SPECS 12 lists "all nine tools". The batches name eight, and those are listed.
- There is no `corpus/` folder on this computer, so nothing could be run on it.

## Decisions

- A: a list of pages that was lost always means "partly back".
- A: the link to `repair` is in the page around the tool, since the sandbox of the frame lets no link lead out.
- A: `pnpm bench:tools <id>` measures any new tool; `scripts/bench/tool-cases.ts` says with which files.
