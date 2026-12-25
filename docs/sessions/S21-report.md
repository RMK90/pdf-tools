# Session report: S21 Faster checks for text, and Phase 2 tools in the browser

- Date: 2026-12-25
- Branch: s21a-text-only-ci, s21b-browser-phase2 and s21c-report. All deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/55, https://github.com/RMK90/pdf-tools/pull/56 and https://github.com/RMK90/pdf-tools/pull/57 (all merged)
- Commit range: 351db2c..51dc6a3, then this report

## Summary for owner
- **All five tools can run in the browser, with no server:** stamping numbers (`bates`) and `repair` fully; `compare`, PDF to text and `redact` with limits that their pages must say.
- **Redact** works: nothing was left under 252 test areas. But the engine alone leaves copies behind, so our own layer and checks are needed. It should be built last, with the most care.
- **Arabic text** comes out far better than from the engine alone: 1 to 3% wrong letters instead of about 35 to 45%. This is on made-up files; real ones still have to confirm it.
- **Repair** opens 21 of 23 damaged files. A modern file whose download stopped halfway cannot be saved by anyone.
- **Suggested order:** repair, bates, PDF to text, compare, redact. Pictures fit in anywhere.
- Changes that only touch reports now take about one minute to check instead of 13. Nothing was published, and the site is unchanged.

## Completed
| Task | Evidence |
| --- | --- |
| Text-only PRs skip the heavy jobs | Job `changes` in `.github/workflows/ci.yml`, with `scripts/ci/text-only.ts`. `lint` and `typecheck` always run |
| The gate `e2e` | Passes when the browsers passed, or were skipped because `changes` said so. A test runs its shell line for eight outcomes |
| Safe when in doubt | If `changes` fails, the list is empty, or a file is not listed, everything runs. Pushes to `main` run everything |
| Which markdown is read | Only `docs/THIRD_PARTY.md`, with the licence texts in `docs/notices/`. In `docs/TESTING.md`. With the 49 listed files deleted, the build was the same byte for byte, and unit tests, licences and dry run passed. A test fails when code reads a listed file |
| Proof, code | PR 55 and PR 56: every job ran and passed |
| Proof, text only | PR 57, this report: `unit`, `build`, `production-dry-run`, `licences` and the browser jobs skipped, `e2e` passed, GitHub said ready to merge, in 66 seconds. https://github.com/RMK90/pdf-tools/actions/runs/51775109623 |
| Study | `docs/spikes/S21-browser-phase2.md`: table of verdicts, measurements, limits, order. Prototypes in `scripts/spikes/phase2/`, imported by nothing that is shipped |
| Measured | Five prototypes, 1, 10 and 100 MB and 2,000 pages, in three browsers and the phone profile. Highest engine memory 662 MB of 1,200 allowed. Longest stall 98 ms of 100, once, in WebKit |
| Pictures | A note in the study: what `resize-image` and `images-to-pdf` cover, and what is missing |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Arabic text on real files | The test library is empty | Before `pdf-to-text` counts as done |
| `redact` with 200 MB, signed files, patterns and Type 3 fonts, JBIG2 and JPEG 2000 | Beyond a prototype | In the session that builds it; listed in the study |
| Stall of the page on the phone profile | Browsers cannot slow down a worker, so the work ran on the page | `bench:mobile` measures it once a tool exists |

## Test results
- Unit: 1600/1600, 20 of them new
- Golden file: 222/222, in the unit run; no case changed
- E2E: all green in CI on PR 55 and PR 56, in Chromium, Firefox, WebKit, dark and mobile. Counts were not read from the logs
- Corpus run: not run
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51775093552 (after PR 56). The push that merges this report runs everything once more

## Dependencies added or changed
None

## Decisions made this session
- D-110: `typecheck` also keeps running for text-only PRs. It was not in the list of jobs to skip, and takes 41 seconds.
- The list names files that may be skipped, not files that matter, so that a new document is safe before anyone thinks about it.
- The prototypes stay in the repo as evidence, like those of earlier spikes. They have no tests and are to be written again, test first.

## Questions for owner
### Blocking
None
### Non-blocking
- Do you agree with the order: `repair`, `bates`, `pdf-to-text`, `compare`, `redact`?
- `redact` has to take bookmarks, tags for screen readers, attachments and properties out of the whole file. Always, or as a choice that is on at first? Proposal: always, and say so.

## Rule conflicts or risks noticed
- **Proposed change to `SPECS.md`** (not made): `compare` moves from tier 2 to tier 1 in the table of tiers.
- **Proposed change to `ROADMAP.md`** (not made): `repair`, `bates`, `pdf-to-text`, `compare` and `redact` come before the gateway, since hard rule 4 puts the browser first. The Arabic text library moves up with `pdf-to-text`.
- `redact` is the riskiest tool so far: a fault publishes a secret. The build should open its own result and refuse to hand it over if anything is left.
- One mistake of mine: the check that deletes the 49 documents was meant for a separate copy, but making the copy failed and it ran in the working folder. Everything was committed, and all 49 files were restored unchanged from Git.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-110

## Suggested next session
- Decide on the two proposed changes of `SPECS.md` and `ROADMAP.md`.
- Build `repair`, and `bates` in the same or the next session.
- Real Arabic PDFs for the test library, before `pdf-to-text`: a few of each kind are enough to start.
- After Google's approval: the steps in `docs/LAUNCH.md`, "When ads start".
