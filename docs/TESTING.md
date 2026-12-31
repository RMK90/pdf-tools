# How the engine is tested

| Suite | Files | Runs in | Command |
| --- | --- | --- | --- |
| Unit | Made in the test | Node | `pnpm test` |
| Golden | Synthetic, from `fixtures/` | Node, Chromium, Firefox, WebKit | `pnpm test`, `pnpm test:e2e` |
| Corpus | Private library | Node, on the owner's computer only | `pnpm corpus:run` |

## What runs when

Decided in S27b (D-145 to D-150). Each check runs once for a change, at the place that is fastest for it.

| When | What | Where |
| --- | --- | --- |
| Push | `pnpm push:checked`, which pushes only when nothing failed in `pnpm test:changed`: the unit tests, and in Chromium the browser tests that the change calls for, with everything marked `@cross` | This computer. Never the five browser projects |
| Pull request | Lint, types, unit tests, licences, the production dry run. Chromium and the phone profile in full, dark as listed, Firefox and WebKit what is marked `@cross`. Largest Contentful Paint. `pnpm bench --ci` only if `scripts/ci/speed.ts` says that the change can alter speed | GitHub |
| After the merge | Nothing: `main` holds the files that were tested, and the deployment checks that | |
| Deployment | Lint, types, unit tests, licences, budgets and the checks of the build, with `--browser-tests-from-ci` | This computer |
| After each deployment | The short checks of that site, marked `@smoke`. The deployment starts them and waits (D-162) | GitHub, `live.yml` with the suite `smoke` |
| Monday, 03:17 UTC, and by hand | Every browser test in all five projects, all live checks of the public site, all benchmarks, and a warning for official photo sizes read over a year ago. Of the live pages every one in Chromium, and in Firefox and WebKit a fixed sample (D-163) | GitHub, `weekly.yml` |

- **Never left out of a run with browser tests:** the proofs that a tool sends nothing, with and without ads, the headers
  and policies, and the golden files. They are marked `@cross`, and `scripts/e2e/tags.test.ts` fails when one is not. The
  licence check is part of every pull request, deployment and weekly run. The guard before a deployment always runs.
- **`@cross` in the title of a test** also makes it run in Firefox and WebKit on a pull request. Mark a test for a new
  tool's whole flow, for dragging, for working by keyboard alone, for the layout from right to left, and for whatever browsers do
  differently. The keyboard is there because only Firefox once showed that a new signature lost the focus (S19).
- **`@once`** marks the test that opens every page of every language and reads what it holds. On a pull request it runs in
  Chromium only, not on the phone profile: 116 addresses, and each language more adds 58. The weekly run has it everywhere.
- **`@smoke`** marks what runs on the real sites after a deployment.
- **A failed browser test on GitHub:** run and fix that file alone. If it passes when run alone, note it in the report.
  Before that, if it is about places or sizes: the letters on GitHub are DejaVu Sans, which is much wider than what Windows
  shows. Write `Verdana,` first in both lines `--font-body` of `packages/ui/src/fonts.css`, build, and the same numbers come
  out here. Take it out again before the commit. Visitors with Linux see those letters too.
- **Benchmarks on this computer** only after a change of the engine, the workers, the grid of pages or the viewer.
- **`pnpm push:checked`** (D-178) is the only way to push a branch with code. The counts come from the JSON reports of Vitest
  and Playwright, kept in `.git/push-check/` with the tree that was tested. No report, no test in it, or other files than
  those tested: no push. A flaky test counts as failed. The hook before a push asks the same, so a plain `git push` of code is refused.
  Documents that `scripts/ci/text-only.ts` lists need no check.
- **Two copies side by side**, such as the worktrees of lanes: `E2E_PORTS=100 SHELL_ORIGIN=http://localhost:4421 TOOL_ORIGIN=http://localhost:4422`
  for the build and the tests moves every port. Set `E2E_WORKERS=2` as well, since all share the memory.
- **`pnpm test:changed --list`** says what would run. `scripts/e2e/choose.ts` holds the rules: a shared package, the tool
  frame or a place that it does not know runs all of Chromium.

### A language more

The code of the tools is the same in every language, so they are not tested again in each. `toolLocales` in `e2e/site.ts`
names the two that are tested in full: English and Arabic, one for each direction. Every other language of the build has:

| What | Where |
| --- | --- |
| Each page once: status, language, links, metadata, addresses of the menu | `pages.spec.ts`, `@once` |
| Every page within two clicks, the sitemap, the manifest, the picture for sharing | `crawl.spec.ts`, `files.spec.ts`, `install.spec.ts` |
| The home page: its tools, its search, its menu, accessibility | `shell.spec.ts`, `accessibility.spec.ts` |
| The way of a first visit in three tools, one with a list, one with the grid of pages, one with a page | `new-language.spec.ts` |
| Every tool at 320 pixels with a file: no label cut off, nothing beside the window | `new-language.spec.ts` |
| Texts: lengths, words, quoted labels, figures, phrases of the search | Unit tests |

Measured with four languages at once (S30), and the same with Spanish before: 139 tests more in Chromium for each, 50 in the phone
profile, 12 each in Firefox and WebKit, and one in dark. That is 1.6 minutes of machine time for each, spread over eight jobs. With seven
languages a pull request took 11.7 and 13.5 minutes. `test:sizes` does not depend on languages, but takes 196 to 274 seconds by the machine GitHub gives.
The paint of pages is measured eight at a time, which adds about 25 seconds for every two languages.

### The weekly run

`gh run list --workflow=weekly.yml --limit=1` shows the last one, and every session looks at it first. A failure there is
reported before any other work: it may be on the public site already, since a fault that only Firefox or WebKit
shows outside `@cross` is found here and not on the pull request. To start it by hand: `gh workflow run weekly.yml`.
GitHub stops a schedule after 60 days without a commit.

**Its benchmarks are judged more mildly.** The computers of GitHub were two to three times slower than the owner's in the
first run (S27b): `bench:mobile`, `bench:ui`, `bench:pages` and `bench:tools` were over their budgets there, with nothing wrong. So
`BENCH_SLOWER=4` makes a time over its budget a warning on the page of the run, and only four times the budget fails.
Memory has to keep to its budget. The budgets of `SPECS.md` 5.3 themselves hold on this computer: run the
benchmark here when a warning grows from week to week, and after a change that can alter speed. `bench:live`, which has no
budgets and measures staging, stays by hand.

**Slow frames and stalls in `bench:pages`** (S43). Both red runs of this benchmark, on 27 and 28 December, came from one line: the
share of frames over 50 ms while WebKit scrolls 2,000 pages, 10.0% and 46.6%. The stall of 321 ms on the 28th was only a warning.

- *A share is no time.* At 24,000 pixels a second WebKit draws 45 new pages for each frame, which takes 31 to 43 ms on the owner's computer, nearly all of it script. A computer that is a little slower lifts most frames
  over 50 ms at once: 34 of 73 on GitHub, none above 170 ms. Four times 5% said nothing about that. Now the time from which a
  frame is slow grows by the factor, 200 ms there, and the share stays at 5%. On the owner's computer the rule is as it was.
- *What comes back counts.* A step that is over its budget is measured again in a new browser, and a third time if the second run is
  not over. It fails with two runs of three. So a stall that repeats still turns the run red, on every computer, and one pause of the
  machine does not. The 321 ms came in one of two runs, 266 of them in taking the chosen file, which takes 1 to 3 ms here.
- Every other step is measured once, so a run with nothing wrong is shorter than before.
- Not caught for certain: a stall that shows only now and then. Its trace is still kept in `bench-traces/`.

### Why CI does not run again on `main`

Branch protection takes only a branch that is up to date with `main`, so the merge has exactly the files of the tested
commit. The deployment does not trust that: it compares both by Git's name for their files (`HEAD^{tree}`), and asks
GitHub for the run of that pull request. It refuses a commit that was not merged from a pull request, one with other files,
and one whose run is missing, unfinished or failed (`scripts/deploy/ci-state.ts`). A pull request that changes only text
passes without browser tests, and may be published (D-144).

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
with large files take more. `E2E_WORKERS=3` sets the number by hand. On GitHub, Chromium runs in three parts and the phone
profile in two, side by side, and the required check `e2e` passes only when all parts passed.

## Pull requests that change only text

The first job of CI, `changes`, looks at the files of a pull request (`scripts/ci/text-only.ts`). If no build and no test
reads any of them, `unit`, `build`, `production-dry-run`, `licences` and the browser tests are skipped. `lint` and
`typecheck` always run.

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

**The short checks** run on GitHub at the end of each deployment. `scripts/deploy/github-check.ts` starts the workflow "Live checks" with
the deployed commit, prints the address of the run and waits for it. If it is red, the command ends with an error.
`pnpm deploy:production` asks GitHub for the check of staging and refuses a version without a green one. `pnpm check:deployed staging`
(or `production`) runs the check again. Locally `pnpm test:smoke` and `pnpm test:smoke:production` do the same work: an extra that
decides nothing, since the connection of the owner's computer loses requests.

First the check asks for pages of both sites, over new connections, until
every answer is the new version four times in a row, for five minutes at most (`live/new-version.ts`). A lost request is asked again and starts nothing over. Then it asks for every page and one file of each other
kind and compares them byte for byte, with all headers, checks the redirects, the sitemap and unknown addresses, and runs a
tool on each kind of engine without a network: merge (PDF), compare (the larger engine) and convert-image (pictures).
Merge also runs in WebKit, and in Firefox where no security software changes what it receives, so not on the owner's
computer.

`pnpm test:live` checks everything on staging: every file byte for byte, with its headers, and
the browser tests that need a real host. Chromium opens every page. Firefox and WebKit open the sample of `live/sample.ts`: each tool once,
the languages in turn, and the home pages and pages about the site in every language (D-163). Each page carries the commit it was built from, in its link
to the source, so the comparison is only right against a build of that commit.

On GitHub, the weekly run does this for the public site. Or start the workflow "Live checks" by hand, from any branch. Its first job reads
the commit from the live shell (`scripts/deploy/live-revision.ts`), accepts only a full commit id of
this repository, and the second job checks out and builds that commit before it compares. It can run
at any time, not only right after a deploy. Locally, run `pnpm test:live` from the deployed commit.
