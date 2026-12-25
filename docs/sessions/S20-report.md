# Session report: S20 Bold in `watermark`, `page-numbers` and `header-footer`

- Date: 2026-12-25 (published shortly before 09:50 UTC)
- Branch: s20-bold-stamps, and s20b-report (this report and the state file). Both deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/53 and the one of this report (both merged)
- Commit range: c6975d5..8d067e9, then this report

## Summary for owner
- The watermark, page numbers and header and footer tools now have a switch "Bold" («خط عريض»), off at first. It is on the public site.
- The letters are real bold letters, in Arabic and English, and the preview shows what is saved. In the header and footer tool, one switch covers all six fields.
- **What it costs:** each of the three loads 0.36 MB more, 5.46 MB instead of 5.10 MB. Pages appear as fast as before.
- Only on a first visit over slow mobile data, a file chosen at once opens 2 seconds later (30.8 instead of 28.7 seconds). You accepted the same kind of delay for "Add text" (D-100).
- With the switch off, files come out as before. All pages, addresses, titles and descriptions are unchanged.
- Ads are still off.

## Completed
| Task | Evidence |
| --- | --- |
| Same fonts, same writing | Vazirmatn Bold and Noto Sans Bold, through the code of `add-text`. `apps/tool-frame/src/stamping.test.ts` reads the fonts and the text back from the files, in both weights |
| `watermark` | Measured in bold: a test checks that its letters are not stretched. No switch for a picture |
| `page-numbers` | Bold Arabic-Indic digits, in the unit test, the golden case and on the public site |
| `header-footer` | One switch, all six fields |
| Loading | A browser test for each tool that writes text: `add-text` and these three load the bold fonts, `sign`, `fill-form` and `flatten` do not |
| No network activity | The tests of the three tools now run in both weights and both languages |
| Preview and saved file | New browser test, regular and bold: the edges of the text agree within 2.5 points of a page 600 wide. The saved file is then opened again in the tool |
| Golden | `watermark-bold-plain`, `page-numbers-bold-plain`, `header-footer-bold-plain`. The existing files did not change |
| Pages | All 117 files of the pages site were byte for byte the same in a build before and after |
| Texts | `docs/sessions/S20-texts.md`: only the label. No sentence on the pages mentions the style of letters, so none changed |
| Published | `pnpm check:zone`: five times "right". `pnpm deploy:production --confirm=www.unseenkit.com` from `main`, commit 8d067e9, `FEATURE_ADS=false` |
| Tried on the public site | All three tools in Arabic, Chromium and WebKit: bold fonts in the saved files, no request to any other site |

### Numbers
On the mobile profile, slow 4G, phone 4 times slower. Weight and first visit are one run each, the three tools within 45 ms of each other:

| Each of the three tools | Before | After |
| --- | --- | --- |
| Loaded by the tool, compressed | 5.10 MB | 5.46 MB |
| The tool can take a file | 2.8 s | 2.8 s |
| A file chosen at once is open | 28.7 s | 30.8 s |
| Largest Contentful Paint, English (limit 2,000 ms) | 1,164 to 1,168 ms | 1,160 to 1,168 ms |
| Largest Contentful Paint, Arabic | 1,252 ms | 1,252 to 1,256 ms |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Corpus criterion | The library is empty | Stays open, as for the other tools |

## Test results
- Unit: 1,580/1,580 (includes golden)
- Golden file: 222/222
- E2E on CI: Chromium 1,127/1,127, Firefox 1,126/1,126, WebKit 1,126/1,126, mobile 1,120/1,120, dark 210/210. 29 skipped on purpose
- Live checks of staging: 853 passed, 6 skipped, https://github.com/RMK90/pdf-tools/actions/runs/51761573871
- Live checks of the public site: 852 passed, 7 skipped, https://github.com/RMK90/pdf-tools/actions/runs/51765772780
- Corpus run: not run, the library is empty
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51763178588

## Dependencies added or changed
None. The two bold fonts were installed already; `docs/THIRD_PARTY.md` now names all four tools that use them.

## Decisions made this session
D-109, bold in these three tools (yours). It replaces "Only `add-text` loads them" in D-098.

## Questions for owner
### Blocking
None
### Non-blocking
None

## Rule conflicts or risks noticed
- No hard rule was touched.
- The first CI run failed on one WebKit test. My new test read the preview before it had followed a changed size. The test now waits for it, and passed 60 of 60 repeats in all browsers.
- Nothing was tried on a real phone. Steps 26 and 27 of `docs/PHONE_TEST.md` now include bold.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes
- DECISIONS.md: yes

## Suggested next session
- After Google's approval: the steps in `docs/LAUNCH.md`, "When ads start".
- The phone test, now with bold in four tools.
- The test library and the quick round of the competitor test.
