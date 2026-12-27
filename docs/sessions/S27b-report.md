# Session report: S27b Lighter checks

- Date: 2026-12-27
- Branch: s27b-lighter-checks, s27b-report
- PR: https://github.com/RMK90/pdf-tools/pull/88 (merged), and a last one for this text
- Commit range: 4a88fa3..297f6b0, and the closing pull request

## Summary for owner
- From "work finished" to "live and checked" should now take about 17 minutes, or 24 with the check on your computer before the push. Added up from measured parts, since nothing was published. In S27 it was about two hours.
- GitHub tests each change once, before the merge. The deployment then proves that it publishes exactly those files, and need not wait.
- After a deployment, a short check of under half a minute asks for every page and runs three tools on the real site.
- Every Monday GitHub tests everything: all browsers, the public site, the benchmarks. Each session looks at that first.
- The price: a fault that only Firefox or Safari shows, outside the main flow of a tool, can be live for up to a week.
- Nothing on the site has changed, and nothing was published.

## Completed
| Task | Evidence |
| --- | --- |
| Where the time went | The tables below |
| 1. `pnpm test:changed` | `scripts/e2e/choose.ts` and its test. It includes the builds with ads, the golden files and the policies |
| 2. One run for each change | I kept the one of the pull request, see below. `scripts/deploy/ci-state.ts` and its test |
| 3. Projects on a pull request | 350 tests marked `@cross` in Firefox and WebKit, one job each. `scripts/e2e/tags.test.ts` |
| 4. Weekly run | `.github/workflows/weekly.yml`, tried twice. "Read order" in `CLAUDE.md` |
| 5. Smoke checks | `pnpm test:smoke`, `pnpm test:smoke:production`, run twice on each real site, all passed |
| 6. Benchmarks on a pull request | `scripts/ci/speed.ts` and its test. One exception, see "Risks" |
| 7. What is never left out | A test fails when a proof that a tool sends nothing, a policy check or a golden file is not marked |
| Template, `CLAUDE.md`, `docs/TESTING.md` | "What runs when" |
| The two slips in the report of S28 | Corrected |
| The "Tap" count in the report of S27 | It already says five, corrected in S28. I counted again in the code of S27: five. Nothing to change |

**Which run I kept, and why:** that of the pull request. It finds a fault before the merge, and the required checks of GitHub need it anyway. Branch protection takes only a branch that is up to date, so the merge holds the same files: true for the last five merges, which I compared. The guard does not rely on that. It compares both itself and refuses if they differ, if there was no pull request, or if its run is missing, unfinished or failed.

### Where the time went, in minutes

| | S27: runs | S27: minutes | S28: runs | S28: minutes | S27b: runs | S27b: minutes |
| --- | --- | --- | --- | --- | --- | --- |
| Local browser and unit tests | 9 | 6 | 36 | 60 | 2 and small ones | about 12 |
| Benchmarks, local | 11 | 15 | 16 | 23 | 0 | 0 |
| CI of pull requests | 3 | 47 | 4 | 56 | 3 | 36 |
| CI on `main` | 2 | 41 | 2 | 43 | 0 | 0 |
| Deployment to staging, with its own tests | 1 | 28 | 1 | 2 | 0 | 0 |
| Live checks of staging | 1 | 16 | 2 | 2 | 2 | 1 |
| Deployment of the public site, with its own tests | 1 | 29 | 1 | 1.5 | 0 | 0 |
| Live checks of the public site | 1 | 10 | 1 | 10 | 2 | 1 |

GitHub's times are those of whole runs. Local ones are the times of my commands, which often did more than one thing, so they are right to a few minutes. Some ran beside others, so a column is not the length of the session. CI on `main` counts the merge of each session's report as well. The smoke checks of S27b are the two clean runs on each site; the runs before them, in which I found faults of the new checks, are not counted. The two weekly runs of this session, 20 minutes each, are not in the table.

### From "work finished" to "live and checked"

| Step | Minutes | Measured |
| --- | --- | --- |
| `pnpm test:changed`, the longest case: all of Chromium. A change to one tool takes 2.5 | 7 | This session |
| CI of the pull request | 12.5 | This session, three runs: 13, 10.5 and 12 |
| Merge | 0.1 | This session |
| `deploy:staging`, `test:smoke` | 2 | Dry run and smoke in this session, the upload in S28 |
| `deploy:production`, `test:smoke:production` | 2 | The same |
| **Together** | **about 24** | The target was under 30 |

If CI finds a fault, its 12.5 minutes come again.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Measuring a real publication | Nothing was to be published | The next session that publishes writes down the time |
| `bench:live` in the weekly run | It measures staging, has no budgets, and staging may be weeks old | Stays by hand |
| Firefox in the smoke checks on your computer | Kaspersky changes what Firefox receives there | WebKit runs instead. Firefox is checked weekly on GitHub |

## Test results
- Last weekly run, on `main` at 297f6b0: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093. Browser tests 7361 passed, 53 skipped. Live checks of the public site 1093 passed, 9 skipped. Benchmarks: 15 warnings, nothing over four times its budget
- Before the push, `pnpm test:changed`: browser tests 1760 passed, 8 skipped. Unit 2002 passed, counted after the last change of code
- CI of the pull request: https://github.com/RMK90/pdf-tools/actions/runs/52111314409, browser tests 4547 passed, 31 skipped
- Smoke, on what S28 published: staging 33 passed, 4 skipped. Public site 34 passed, 3 skipped

## Dependencies added or changed
None

## Decisions made this session
- D-145 to D-150. Yours, except which run to keep (D-145), the keyboard in D-146 and the exception in D-150.
- Chromium runs in three parts on GitHub and the phone profile in two, all of it, only side by side. Without that, Chromium alone takes 22 minutes.
- "One job per engine family" in the smoke checks: I read it as a tool for each kind of engine (merge, compare, convert-image), and merge in WebKit as well.
- "Serves every file byte for byte" now asks for eight files at a time. The smoke check compares every page and one file of each other kind.
- On GitHub a benchmark warns when it is over its budget and fails at four times the budget. Memory stays strict. The budgets themselves are unchanged.

## Questions for owner
### Blocking
None
### Non-blocking
1. `SPECS.md` 5.3 promises that the largest picture of a page is measured on every change. I kept that. If it should also run only for some paths, the sentence there has to change, which is yours. It costs half a minute beside other jobs. Proposal: leave it.

## Rule conflicts or risks noticed
- **What decision 3 costs.** I looked at 17 failed runs of CI since 24 December. In six, only Firefox or WebKit failed. One of the six was a real fault of the site: in S19 a new signature lost the focus of the keyboard, seen only in Firefox. Your list would have found that on a Monday, after the publication. So I added the keyboard flows of the tools to `@cross`: 350 tests instead of 315, and no waiting, since the phone profile takes longer anyway. Of the other five, two are in the set and two failed in WebKit for reasons I did not look for. The last was a test that took 119.99997 for less than 120.
- **The weekly benchmarks find only large steps.** GitHub's computers are two to three times slower than yours: four of six benchmarks were over a budget there with nothing wrong. Small losses show only as warnings, so the benchmarks here after a change of the engine still matter.
- **A zero-network test can be skipped.** Rarely a test browser stops drawing when it goes offline (known since S10). It happened once in the smoke checks, for Arabic, while two ran at once. English ran.
- GitHub stops a weekly schedule after 60 days without a commit.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-145 to D-150

No branch other than `main` and no open PR remains.

## Suggested next session
- S29: prepare for more languages, as the report of S28 proposes. More languages mean more pages: the browser tests that go through every page grow with them, and are the first to need another limit.
- What you find on a real phone.
