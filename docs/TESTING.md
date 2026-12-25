# How the engine is tested

| Suite | Files | Runs in | Command |
| --- | --- | --- | --- |
| Unit | Made in the test | Node | `pnpm test` |
| Golden | Synthetic, from `fixtures/` | Node, Chromium, Firefox, WebKit | `pnpm test`, `pnpm test:e2e` |
| Corpus | Private library | Node, on the owner's computer only | `pnpm corpus:run` |

## Fixtures

`fixtures/index.ts` lists every small document. They are written on demand, byte for byte the same each time, and never committed. The PDF structure and the encryption are hand-written from the standard, so a fixture does not repeat the engine's own mistakes. Two exceptions: MuPDF encodes the JPEG data, and draws the picture for the scanned pages.

## Golden files

`packages/golden/golden/` holds the expected structure of each result: pages, boxes, rotation, text, bookmarks, links, annotations, form fields, attachments, encryption and metadata. Dates and the producer are replaced by a fixed word, and file ids are left out.

- Update after an intended change: `pnpm vitest run packages/golden -u`. Read the difference before committing it.
- Pictures are compared too, at 72 dots per inch, with a small tolerance for shade and smoothed edges. No pictures are committed: results are compared with their source.
- Golden files record what the engine does, not always what is right. The Arabic text in them is in the wrong order. What is right but missing is in `packages/golden/test/known-gaps.test.ts`.

**Known gaps** use `test.fails`: the test passes while the gap exists and fails once it is closed. Then change it to a normal test.

## Node stands in for the browser

The corpus runner works in Node, because a browser cannot walk through hundreds of private files unattended. Its results count for browsers only if both behave the same.

| Assumption | Why it should hold | How it is checked |
| --- | --- | --- |
| Same engine | Both load the same `.wasm` file | One exact version in the lockfile |
| Same code around it | Both use `createMupdfEngine` from `packages/pdf-core` | `scripts/corpus/worker.ts` imports nothing else from the engine |
| Same results | WebAssembly gives the same results everywhere | `e2e/golden.spec.ts`: each browser must match the golden files exactly, and draw the first page of the result as Node does |

What differs, and is therefore not covered by a corpus run:

- **Reading files:** Node reads with `readSync`, browsers with `FileReaderSync`. Both feed the same block cache.
- **Memory:** the runner allows 2 GB per file, about the limit of WebAssembly. A phone allows much less. Use `--memory` to try a lower limit.
- **Speed:** several files run at once in Node. Use `pnpm bench` for times of the engine in browsers, `pnpm bench:ui` for the merge tool as people use it, and `pnpm bench:pages` for the grid of 2,000 pages and the page tools at 100 MB.
- **Everything outside the engine:** interface, downloads, messages. The end-to-end tests cover those.

## How many browsers at a time

`scripts/ci/browser-workers.ts` decides for `pnpm test:e2e` and `pnpm test:live`, when they start:

- half of the processors, but
- no more than the free memory carries, at 2 GB for each browser after 4 GB are left for the rest, and
- at least one.

With 24 processors and 17 GB free that is 6, and on GitHub 2. Six browsers together were measured at up to 6.2 GB; tests
with large files take more. `E2E_WORKERS=3` sets the number by hand. On GitHub, Firefox and WebKit run in two parts each,
side by side, and the required check `e2e` passes only when all parts passed.

## Pull requests that change only text

The first job of CI, `changes`, looks at the files of a pull request (`scripts/ci/text-only.ts`). If no build and no test
reads any of them, `unit`, `build`, `production-dry-run`, `licences` and the browser tests are skipped. `lint` and
`typecheck` always run. A push to `main` always runs everything.

- **Skipped for:** `docs/sessions/`, the markdown in `docs/spikes/` and `docs/tools/`, the markdown at the top of the repo,
  and the documents that `text-only.ts` names. Checked on 2026-12-25: with all of them deleted, the build gives
  the same files, and the unit tests, the licence check and the production dry run pass.
- **Read, so always a full run:** `docs/THIRD_PARTY.md` (the notices of both sites, the licence check and
  `e2e/notices.spec.ts`) and `docs/notices/` (licence texts that become part of the notices).
- **Anything else is a full run**, a new document too, until someone adds it to `text-only.ts`. A test fails when code
  reads a file that is on that list.
- The required check `e2e` passes when the browser tests passed, or were skipped because `changes` said so. If
  `changes` fails, everything runs. Do not use `paths-ignore`: the check would never report, and the pull
  request could not be merged.

## Ads

`e2e/ads.spec.ts` checks the places for ads in three builds, and `e2e/ads-on.spec.ts` everything else in the
build that goes live with ads: which units are asked for, the policy, the choice about consent, the
privacy page, and that a tool sends nothing meanwhile. `e2e/google-ads.ts` answers in the place of
Google, whose servers are never asked in CI. `pnpm bench:pages --paint` also measures the build with ads
when the browser tests have made it.

Staging has ads on, so the live checks meet the real script of Google there. They expect requests to
Google from the pages, none from the tool, and that our policy refuses nothing.

## Checking staging

`pnpm test:live` checks what is deployed on staging: every file byte for byte, with its headers, and
the browser tests that need a real host. Each page carries the commit it was built from, in its link
to the source, so the comparison is only right against a build of that commit.

On GitHub, start the workflow "Live checks" by hand, from any branch. Its first job reads
the commit from the live shell (`scripts/deploy/live-revision.ts`), accepts only a full commit id of
this repository, and the second job checks out and builds that commit before it compares. It can run
at any time, not only right after a deploy. Locally, run `pnpm test:live` from the deployed commit.
