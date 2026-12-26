# Session report: S26 small corrections, installing the site, one scrollbar

- Date: 2026-12-26 to 2026-12-27
- Branch: s26-corrections, s26b-report
- PR: https://github.com/RMK90/pdf-tools/pull/82 (merged), and a last one for this text
- Commit range: de49875..49d9c76, and the closing pull request

## Summary for owner
- The texts have your corrections: the About page, at most five lines under "Good to know", and Arabic intros that open with a verb. Every change is in `docs/sessions/S26-texts.md`.
- The site can be installed as an app, in English or Arabic. Nothing is kept on the device, and it still needs a connection.
- Split on a computer has one scrollbar at most. Three files are in full view above the button in a window 900 px high. Crop and Watermark had the same fault, now fixed.
- All of this is on the public site since 2026-12-26, 21:28 UTC, with ads off.
- For you to do: install the site once on a phone and a computer, and answer the two questions below.

## Completed
| Task | Evidence |
| --- | --- |
| About page: "Who pays for it" and «لأن العمل كله يجري على جهازك» | `packages/i18n/src/legal/about.ts` |
| "Good to know": at most five lines | 28 lines taken out on 18 pages, in each language. Shortest page: 187 words. `page-writing.test.ts` |
| Arabic intros open with a verb | The nine that opened with «يمكنك» are rewritten. `page-writing.test.ts` |
| Writing rules | `docs/KEYWORDS.md`, "Writing", and `CLAUDE.md` |
| Installing the site, step 1 | `apps/web/src/lib/manifest.ts`, three icons, `e2e/install.spec.ts`: Chromium itself finds nothing in the way, no service worker, no cache |
| One scrollbar beside the page, in every tool | `packages/ui/src/scroll-box.ts`, `workspace.css`, `e2e/one-scrollbar.spec.ts`, `docs/tools/workspace.md` |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Steps 2 to 5 of installing: offline use | As you decided | A session of their own |
| Installing by hand on real devices | No test can do it. Safari and Firefox cannot be asked | You try it once |

## Test results
- Unit: 1932/1932, golden files among them
- E2E on `main` at 49d9c76, passed and skipped: Chromium 1688 and 5, Firefox 1683 and 10, WebKit 1683 and 10, phone profile 1681 and 12, dark 322 and 5. None failed
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/52000088210
- Live checks of staging: 1094 passed, 8 skipped, https://github.com/RMK90/pdf-tools/actions/runs/52001372104
- Live checks of the public site: 1093 passed, 9 skipped, https://github.com/RMK90/pdf-tools/actions/runs/52011283109
- `bench:pages`: within all budgets. The other benchmarks were not run
- Corpus run: not run

## Dependencies added or changed
None

## Decisions made this session
- D-131: the limits of "Good to know", 180 words, and the quarter for «يمكنك», counted over the 30 main tool pages. Over all 57 pages the old texts would have passed.
- D-132: each language is an app of its own. The app never offers itself for opening or sharing files, since that would hand a document to the page around the tool.
- D-133: one thing scrolls at most beside the page.
- In a window lower than about 900 px, the panel of Split scrolls as a whole, with all of the list in it.
- On a computer, the result of Redact lists the finished pages last, so that a long list does not hide the words still found elsewhere.
- Split has no option called "Click the pages". The test tries all four ways of the quick start instead.

## Questions for owner
### Blocking
None
### Non-blocking
1. Split has the 20 rem column, and five pages still fit. Its thumbnails are now about 151 px wide at 1280, against the 160 px you set in S24. Is that right? Otherwise the column goes back to 17 rem.
2. Once ads are on, the About page will say only "Ads pay for this site. They can't read your file." Shall it also say that Google learns which page was opened? Proposal: yes.

## Rule conflicts or risks noticed
- The 160 px of S24 and the wider column cannot both be met. The limit in the test is 150 px for Split only.
- The first try to publish stopped before the upload, because one of 7,047 tests failed on this computer: the list of recent tools, in Firefox. The likely cause is the test leaving the page before the tool was noted. 50 repeats did not show it again. The test now waits for the note, and the second try, of the same commit, passed.
- In the first seconds after an upload, Cloudflare answered 404 for one new file, and then correctly. Pages of the first minute may miss a new file.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-131 to D-133

No branch other than `main` and no open PR remains.

## Suggested next session
- Offline use, steps 2 to 5 of the plan in the S25 report, beginning with the switch that removes a service worker.
- What the owner finds when installing the site, and in the texts of S25 and S26.
- A test on real phones.
- First run on the test library, with real Arabic PDFs.
