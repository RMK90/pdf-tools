# How the engine is tested

| Suite | Files | Runs in | Command |
| --- | --- | --- | --- |
| Unit | Made in the test | Node | `pnpm test` |
| Golden | Synthetic, from `fixtures/` | Node, Chromium, Firefox, WebKit | `pnpm test`, `pnpm test:e2e` |
| Corpus | Private library | Node, on the owner's computer only | `pnpm corpus:run` |

## What runs when

Decided in S27b (D-145 to D-150), and rebuilt in S45. Each check runs once for a change, at the place that is fastest for it,
and what has passed with the same files is not run again.

| When | What | Where |
| --- | --- | --- |
| Push | `pnpm push:checked`, which pushes only when nothing failed in `pnpm test:changed`: lint, types, the unit tests, and in Chromium the browser tests that the change calls for, with everything marked `@cross` | This computer. Never the five browser projects |
| Before the pull request of a batch | `pnpm check:batch`: in Chromium and the phone profile the browser tests that the batch calls for, in WebKit those marked `@cross`, the public build, and Largest Contentful Paint, see "The way of a batch" | GitHub, `batch.yml` |
| Before the merge of a large change of the look or of the editor | The weekly run, on its branch, see "How a session ends" | GitHub, `weekly.yml` |
| Pull request | Lint, types, unit tests, licences, the production dry run. Chromium and the phone profile in full, dark as listed, Firefox and WebKit what is marked `@cross`. Largest Contentful Paint. `pnpm bench --ci` only if `scripts/ci/speed.ts` says that the change can alter speed. Less for a change that needs less, see the next heading | GitHub |
| After the merge | Nothing: `main` holds the files that were tested, and the deployment checks that | |
| Deployment | Lint, types, unit tests, licences, budgets and the checks of the build, with `--browser-tests-from-ci` | This computer |
| After each deployment | The short checks of that site, marked `@smoke`. The deployment starts them and waits (D-162) | GitHub, `live.yml` with the suite `smoke` |
| Monday, 03:17 UTC, and by hand | Every browser test in all five projects, all live checks of the public site, all benchmarks, and a warning for official photo sizes read over a year ago. Of the live pages every one in Chromium, and in Firefox and WebKit a fixed sample (D-163) | GitHub, `weekly.yml` |

- **Never left out of a run that holds code,** whatever has passed before: the proofs that a tool sends nothing, with and
  without ads, the headers and policies (`@policy`), and the golden files. `scripts/e2e/never-left-out.ts` names them, and
  `scripts/e2e/tags.test.ts` fails when one is not marked `@cross`. The licence check is part of every pull request with
  code, every deployment and every weekly run. The guard before a deployment always runs.
- **`@cross` in the title of a test** also makes it run in Firefox and WebKit on a pull request. Mark a test for a new
  tool's whole flow, for dragging, for working by keyboard alone, for the layout from right to left, and for whatever browsers do
  differently. The keyboard is there because only Firefox once showed that a new signature lost the focus (S19).
- **`@once`** marks the test that opens every page of every language and reads what it holds. On a pull request it runs in
  Chromium only, not on the phone profile: 116 addresses, and each language more adds 58. The weekly run has it everywhere.
- **`@smoke`** marks what runs on the real sites after a deployment.
- **`@policy`** marks a test that asks for a header or a policy, in a file that is not about them.
- **A failed browser test on GitHub** has failed twice, the second time alone, or is one that no run leaves out, so it is a fault: run and fix that file alone.
  Then push: the tests that passed do not run again. If the machine was at fault, run only the failed jobs again:
  `gh run rerun <id> --failed`.
  If it is about places or sizes: the letters on GitHub are DejaVu Sans, which is much wider than what Windows
  shows. Write `Verdana,` first in both lines `--font-body` of `packages/ui/src/fonts.css`, build, and the same numbers come
  out here. Take it out again before the commit. Visitors with Linux see those letters too.
- **Benchmarks on this computer** only after a change of the engine, the workers, the grid of pages or the viewer.
- **`pnpm push:checked`** (D-178) is the only way to push a branch with code. The counts come from the JSON reports of Vitest
  and Playwright, kept in `.git/push-check/` with the tree that was tested. No report, no test in it, or other files than
  those tested: no push. A test that failed and then passed alone counts as passed, and is named, unless no run leaves it out. The hook before a push asks the same, so a plain `git push` of code is refused.
  Files of the kind "none" need no check.
- **The pull request of a report** holds only files of the kind "none", so it starts no test. A document that tests read, such as
  `docs/KEYWORDS.md`, travels with the code that changes it. `pnpm push:checked` and the hook refuse any other push of a branch whose name ends in `-report`.
- **Two copies side by side**, such as the worktrees of lanes: `E2E_PORTS=100 SHELL_ORIGIN=http://localhost:4421 TOOL_ORIGIN=http://localhost:4422`
  for the build and the tests moves every port. Set `E2E_WORKERS=2` as well, since all share the memory.
- **`pnpm test:changed --list`** says what would run. A shared package, the tool
  frame or a file that no rule knows runs all of Chromium.

### The way of a batch

A batch is the joined work of several lanes, or of a session. In S45 four of eight full runs were red at first. Among the causes: the letters of Linux and the
phone profile, which the check before a push does not show, and lanes that had met only at the end.

1. The lanes of one tool have met on one branch all along, see "Lanes". The batch takes that branch and the others, and `main`.
2. `pnpm push:checked` checks it here and pushes it. Since S46 this begins with lint and types, which GitHub asks for too: in S45 one whole run was red for its lint job alone.
3. `pnpm check:batch` starts `batch.yml` for the pushed commit and waits. It refuses a branch that lacks something of `main`, and one whose commit on
   GitHub is not the one here. It asks the same table as CI what the change calls for, and runs that in Chromium and the phone profile,
   with `@cross` in WebKit, in 18 parts. Beside them are lint, the trial of the public build, and the first picture of the pages.
4. Red: mend the test files it names, and begin at 2. Each run begins anew.
5. Green: open the pull request.

- **What passes there counts nowhere else.** It keeps no passes, and the pull request runs all of its own tests. A pull request shows every check of its last
  commit, whoever started it, and branch protection asks for a name such as `lint`. So no job of `batch.yml` has the name of a job of `ci.yml`, and a test holds that.
- It does not run Firefox or dark. What they alone find is still found on the pull request. WebKit and the public build are in it since S48: in S47 both made the first
  run of a pull request red after a green batch.
- GitHub can start it for a branch only since its file is on `main`, and it runs the file of the branch.
- One pull request that is no batch, with a change that is small, can go without it.

### How a session ends

S47 built for under seven hours and then needed eleven to close. Each rule stands against one of the reasons (owner, S48, D-294). None makes a check weaker.

1. **A lane that changes a screen changes that screen's tests in the same commit.** Lanes are joined one at a time, and the joined branch is green here before the next one
   is joined to it. In S47, 22 tests expected the old screens when everything was joined.
2. **A lane that changes what every tool loads runs `pnpm bench:mobile` on its branch at once,** with `quiet.sh`, and not at the end. That is whatever `tool-view.tsx` or the
   start of the tool frame imports, the parts that they use, and their styles.
3. **The run on Linux before a pull request holds what the pull request holds** of the public build, of `@cross` in WebKit, and of the first picture of the pages.
4. **A large change of the look or of the editor gets the weekly run on its branch, before its merge:** `gh workflow run weekly.yml --ref <branch>`, once `check:batch` is green.
   Large is: a new or rebuilt screen, a change of the parts that every tool has, or of how the editor draws or saves. The run counts for the files that it tested. If these
   are what is merged, it is not repeated after the merge. Otherwise D-246 holds as before.
5. **A page is merged only with a tenth of room under its budget:** 1,800 ms for Largest Contentful Paint. `pnpm bench:pages --paint` is red above that, here and on GitHub.
   `withoutRoomYet` in `scripts/bench/budgets.ts` names a page that is being mended.
6. **Five browsers at a time on this computer,** whatever memory is free at the start.
7. **Two rounds of mending for each check, at most,** once a batch is on staging, for things that are on staging alone. A round is a change and the check again. What is not green then is not merged: it stays on its
   branch, the report names it with its cause as far as it is known, and the session ends. This does not hold for a fault on the public site, nor for what no run leaves out (D-254):
   those are mended, however long it takes. And there is no pull request at the end for what no visitor and no test needs.
8. **The report says where the hours went,** beside the table of checks: building, joining, closing. Building ends when the last lane hands over, joining when the last batch is on
   staging, and closing when the report is merged.

### What a changed file needs

`scripts/ci/needs.ts` says it, in one table, for the check before a push, the hook, GitHub and the memory of passes. The first rule that
fits decides, and **a file that no rule names needs everything**.

| Kind | Which files | What runs |
| --- | --- | --- |
| none | Reports in `docs/sessions/`, the documents of tools, studies and spikes, the documents at the top of the repo, and those that the table names | `lint` and `typecheck` on GitHub, nothing here |
| unit | `docs/KEYWORDS.md`, `docs/tools/inspect.md` and two studies, whose words and figures tests compare with the pages. Unit tests themselves, outside of `apps/web` | Also the unit tests, the build, the dry run and the licences. No browser |
| code | Everything else | Also the browser tests that the change calls for |

- **Which browser tests a change of code calls for:** all of them, or those that import the file, also through others, or a list in the
  table. Whatever is marked `@cross` runs with them each time.
- **GitHub runs more where the list is a guess and no proof:** a change in `apps/web` runs 23 test files here and all there,
  and so does a change of `ci.yml`.
- **A document in the wrong kind is found twice.** `scripts/ci/needs.test.ts` looks through the code for names of files. And a unit
  test that opens a document of the kind "none" fails (`scripts/unit/setup.ts`). In S45 this found two studies that tests read and
  that a pull request could have changed without any test.
- The required check `e2e` passes when the browser tests passed, or were skipped because the job `changes` said "none" or "unit".
  If `changes` fails, everything runs. Do not use `paths-ignore`: the check would never report, and the pull request could not be merged.

### What has passed is not run again

`scripts/e2e/passes.ts`. A pass is kept for what was tested, not for a commit. The word for it is made from

- the content of every file that a build or a test can depend on, by the table above: `apps/`, `packages/`, `fixtures/`, the lockfile,
  the settings of Playwright with this memory itself, and every file that no rule names,
- the test file and all that it imports, the title of the test, and the name and settings of the browser project,
- the packages that are installed, the site config with its environment, the ports, the version of Node, and the system with its version.

If any of it differs, the test runs. The sources stand for the built site: they are known before the build, and cover the builds with ads
and for production too. The commit in the link to the source is the one thing that differs in a build of the same files.

- **Only a pass at the first try is kept.** No failure, no skipped test, no unsteady one.
- **In doubt every test runs, and nothing is kept:** changes that are in no commit, files that changed during the run, a file `.env`, a memory
  that cannot be read, any error. A pass counts for seven days, since a browser or a system can change in ways that nobody lists.
- **Here** it is `browser-passes.json` in the git folder of the worktree, and only `pnpm test:changed` uses it. Delete the file to begin again.
- **On GitHub** each job has its own, in a cache of the pull request, by project and part. With another number of parts it begins anew. GitHub gives such a cache to no other pull request. One from a
  fork reads and writes none, because its author could put a false pass there. The first run of each pull request has no memory.
- Each job takes its part of the tests by their names, so that no test falls between two jobs that remember different things.
- The weekly run, `pnpm test:e2e` and a deployment have no memory. They run everything that they ran before.
- **Saved:** after one failed test, a change of that test file runs the tests of that file. A commit with documents, scripts or unit tests alone runs only
  what is never left out. **Not saved:** a change in `apps/`, `packages/` or `fixtures/` runs all again, because no one can prove which
  tests such a change cannot reach. Passes from here do not count on GitHub, which has another system and other fonts.

### A test that fails and then passes

A browser test that fails runs again once, alone, after all others (`scripts/e2e/failed-tests.ts`). If it fails again it is a fault. If it
passes it is **unsteady**: the run stays green and names it, on the screen and as a warning on the page of the run. With ten failures no test runs
a second time after that: something is broken for all of them.

**What no run leaves out never passes by a second try** (S46): the proofs that a tool sends nothing, the headers and policies, the golden files and `@smoke`.
One failure there makes the run red, here and on GitHub, and `pnpm push:checked` counts it as failed. It still runs again, since it helps
to know whether it fails each time. `isFaultAtOnce` in `scripts/e2e/never-left-out.ts` decides, also by the mark that `expectNoNetwork` leaves.

`pnpm test:unsteady S46` reads these names from the runs on GitHub and on this computer since the report before, adds them to
`docs/sessions/unsteady.json` and prints the table for the report, with how often. Run it before the last deployment of a session, and at its end. **A test that is named in two sessions is mended or
written anew** before the session ends.

**Every unsteady test gets its cause in the session that sees it** (S46). It is written into the list by hand, and the command says which have none:

```json
"cause": { "session": "S46", "of": "tool", "what": "What was wrong, in a sentence", "isMended": true }
```

- `of` is `test` or `tool`. Of the seven of S45, four were faults of a tool. A longer wait is no answer.
- Seen again in a later session, or in a run that the list did not have when the cause was written, it has no cause any more: the command marks
  that one with `afterCause`. Who looks and finds the same cause takes the mark away.
- **How to look:** the recording of the first try is kept for seven days, also of a green run: `gh run download <id> -n playwright-report-<project><part>`.
  Then the same test many times with load beside it (`E2E_WORKERS=4`, `--repeat-each=40 --retries=0`), and the code for what can come in another order.
- **`pnpm deploy:production` refuses** while an unsteady test of a public tool has no cause. It reads the list on `main`, and the runs since the last report,
  since nobody may have asked yet. A test belongs to the tool that its file is named after: `edit-pdf-reader.spec.ts` to `edit-pdf`. Only a tool or a page that waits on staging is left out. A file with any other
  name counts (`scripts/e2e/unsteady-tool.ts`). To name a cause after the merge takes a pull request with that list alone, which runs no test. The version that
  was checked on staging is still published by checking out its commit.

### What the checks cost

`node scripts/ci/waits.ts --since=<day>` prints the table for the report: the runs of each branch, which were red at first, their minutes, and the time from its
first push to a green run of its pull request. For S45, from the first pull request on, with that of the report: 11 runs, 4 red, 215 minutes, and 187 minutes from the first push of the staging batch until it was green.

### No clock in unit tests

A unit test does not fail because the computer is busy. All of them have one limit, ten minutes, which only says that something
hangs (`scripts/unit/limits.ts`), and `no-clock.test.ts` there refuses any other. What has to be quick is proved by counting its steps
(`fixtures/steps.ts`). Time is measured by the benchmarks.

### The main way with a real file

`e2e/real-files.spec.ts` goes the main way of every tool once in Chromium, Firefox and WebKit, up to the download, with a file as people have
them. Forms failed in Safari on the public site, because every form in our tests was small (D-249). `scripts/e2e/tags.test.ts` names a tool without one.

**The size:** what three of four of the 63 public files do not exceed. A form is as large as the largest of them, since the fault in Safari
came most of all with large files.

| Kind | Size |
| --- | --- |
| Document | 70 pages, 3 MB |
| Form | 12 pages, 456 fields. The largest of the 16 public forms has 450 on 12 pages |
| Photograph | 12 megapixels, as a phone takes it |
| Scan to read | 3 pages, since each takes seconds |

A new tool adds its line to `e2e/real-files.ts`. The phone profile leaves this file out, because its engine is that of Chromium.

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

`bench:tools` goes in three jobs there, `--part=1/3` to `--part=3/3`, WebKit in five and Firefox in four: with fewer they ran
into their time limits, as the editor has 16 cases and more tests (S45, S47). A test that sends touches itself (`swipe`, or a CDP session) runs in Chromium alone, and has to say so with `test.skip`,
or only the weekly run finds out.

**Its benchmarks are judged more mildly.** The computers of GitHub were two to three times slower than the owner's in the
first run (S27b): `bench:mobile`, `bench:ui`, `bench:pages` and `bench:tools` were over their budgets there, with nothing wrong. So
`BENCH_SLOWER=4` makes a time over its budget a warning on the page of the run, and only four times the budget fails.
Memory has to keep to its budget. `bench:tools` measures a stall over its limit again in a new browser, as the others
do, and what comes back counts: the first window of WebKit on a computer that has just started took 286 to 343 ms there, and the
same window 77 to 157 ms after that, whatever part of it was left out (S47). The budgets of `SPECS.md` 5.3 themselves hold on this computer: run the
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
and one whose run is missing, unfinished or failed (`scripts/deploy/ci-state.ts`). A pull request of the kind "none" or "unit"
passes without browser tests, and may be published (D-144). A run may lean on passes of earlier runs of the same pull request, with the same files.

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
- no more than the free memory carries, at 2 GB for each browser after 4 GB are left for the rest,
- five at most: with eight a full check ran out of memory after 3,238 tests (S47), and
- at least one.

With 24 processors and 17 GB free that is 5, and on GitHub 2. Six browsers together were measured at up to 6.2 GB; tests
with large files take more. `E2E_WORKERS=3` sets the number by hand.

**Parts on GitHub.** Chromium runs in five parts, the phone profile in four, WebKit, Firefox and dark in two each, side by side, and the required check `e2e` passes only
when all parts passed. `scripts/ci/parts.test.ts` finds a part that is missing, whose tests would run nowhere.

- In #160 the nine jobs before took 11 to 22 minutes, 141 minutes of tests together. Each job needs about a minute and a half before its first test: 50 to 75 seconds to
  set up, and half a minute for the builds with ads and for production.
- GitHub gives an account on the free plan [20 jobs at a time](https://docs.github.com/en/actions/reference/limits), public repositories included. Fifteen browser jobs and the seven others are 22: two wait
  until the licences or the build are done, half a minute. Divided evenly, the longest is then about ten to eleven minutes. That is counted from #160 and not measured yet.
- More parts would wait for each other. `batch.yml` can use 18, since nothing runs beside it.

## Lanes

Lanes are agents that work side by side on one computer, each in a worktree and on a branch of its own. What they share is in `scripts/lanes/`, with unit tests.
`bash scripts/lanes/start.sh <folder> <worktrees> a b c` makes the folder of a session, outside of the repository, and puts the scripts there.

| Script | What it is for |
| --- | --- |
| `run.sh <lane> <command>` | **The one way for a lane to run anything of the repository**, also a small `eslint` behind an edit. It goes to the worktree, sets ports of its own, and waits for a place: three for heavy work, four for light. It knows heavy work by its words. Say `--heavy` before a script of your own that builds or opens browsers |
| `join.sh <lane> <branch>` | Lanes that change one tool meet on a branch, see below |
| `quiet.sh <command>` | Waits for all places and works alone, such as for a benchmark. While it waits, no lane begins anything new. For the main session, and for a lane that measures: `quiet.sh bash run.sh <lane> pnpm bench:mobile`. Build before it, so that the others wait for the measuring alone |
| `watch.ts <folder>` | For the main session, every few minutes: names commands that run without a place, and lanes that are silent |

**Why one way** (S45): of 462 commands of lanes that built or tested something, 105 named the gate. The gate was a word that one had to remember. Most others
were a quick `eslint`, `tsc` or `vitest` chained behind an edit, or wrappers that lanes had written themselves, of which only some took a place. A command that ran into the
time limit of its tool left its browsers running without one. So nobody writes a wrapper, and what may take over a minute is started in the background.

**Joining** (S46). Lanes that change one tool meet on one branch as soon as each has a part that works, and not at the end. `joins/<branch>` in the folder of the session
names the lanes in its first line and the tests of the tool in the second. `join.sh` merges the branch into the lane, runs these tests there, and only when they are green moves the
branch to that commit. One lane at a time, and the branch never goes back. In a conflict the lane that meets it solves it, and keeps what both meant.

**A silent lane** is looked at: one that has neither committed nor written into `notes/<lane>.md` for 20 minutes. In S45 one stood still for 70.
Until S47 `watch.ts` never named one, because it read the time with a line break.

**Learned in S47:**

- Two lanes stood still, 95 and 27 minutes, at the same command: `rm -rf *` waits for a leave that nobody gives. A lane takes a new empty folder each time.
  The time of the last entry in the transcript of an agent shows such a stop, when commits and notes do not yet.
- Places were not given in turn, and the lane that the others waited for came last. A file `first` in the folder of the session, with the
  letter of a lane in it, gives that lane the next free place. So far only the scripts of S47 knew it.
- Three lanes that change one tool joined ONCE together, by the lane that finished last. Each join by itself takes 25 to 45 minutes.
- Before the join each lane says which commit is whole. One named a commit as the cure for a red test that it did not cure.
- Somebody who built nothing compares the joined tool with the design, picture by picture. That found five faults after 740 green browser tests.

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
