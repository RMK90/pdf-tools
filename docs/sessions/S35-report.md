# Session report: S35 the tool for hidden data, on staging

- Date: 2026-12-28
- Branch: s35-inspect, s35-report
- PR: https://github.com/RMK90/pdf-tools/pull/104 (merged), and the one that holds this report (merged)
- Commit range: ef700c4..98587e2, and the commit of the last pull request

## Summary for owner
- The tool that shows and removes what a PDF does not show is on staging, in seven languages. It is not on the public site.
- From the start of the session to staging with a green check it took **2 hours 21 minutes** (10:24 to 12:45 UTC).
- I tried it on 56 public PDFs with 4,294 pages. **54 get a clean copy. Two Arabic reports get none**, because a line of text would move. The tool says so and gives no file.
- 16 of the 56 have hidden text. The places that I looked at in each were real, no false alarm.
- Sixteen tools now check their own result before they hand it over. **The public site gets this only with the next publication**, which this session did not do.
- **Please try:** https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/sanitize-pdf/, and read the texts.

## Completed
| Task | Evidence |
| --- | --- |
| A: `metadata` checks its result | A second reader, which shares no code with the engine, opens the finished file. If anything is left there is no file, only the reason |
| A: standing rule | `CLAUDE.md`, "Hidden data", and D-181. The tools it touches are listed below and in `docs/tools/look-again.md` |
| B: engine | Everything of the study's table and its harder places, with golden cases that give the same in Node and in three browsers |
| B: not tried before | Files from other programs, fast web view (33 of the public files carry its mark, none counted as two versions for it), layers in reused drawings, signed files, Arabic, passwords. Pictures under a rectangle cannot be found, and the page says so |
| B: check of the copy | Opened again, searched, and every page compared with its picture before, except where a comment, a field or chosen pale text went |
| B: large files | Results appear as pages are done, with progress |
| C: interface | Report by itself, one button, ticks, a click leads to the place, copy as text, what was removed in numbers, then `redact`, `protect`, `compress`. First-visit tests at 1280 and 390 px, right to left, no network |
| C: words never used | Per language in `docs/KEYWORDS.md`, "What this tool never says", and a test finds them |
| D: pages | Tried on staging after the publication, in all seven languages: title, H1, a file in, five kinds removed. The same addresses answer 404 on the public site |

### The public files
| Found | Files of 56 |
| --- | --- |
| Properties | 56 |
| Web links | 33 |
| Earlier versions | 17 |
| Hidden text | 16 |
| Private notes of programs | 12 |
| Scripts | 11, all of them forms |
| Attachments | 6 |
| Thumbnails, text layer of a scan | 4 each |
| Hidden layers | 2 |
| Launch | 1 |
| Hard to see: very pale, very small | 4 and 5 |

- **Alarm rate:** every file raises something, because every PDF here says who or what made it. The first line says 1 to 5 things, most often 3. Hidden text, the finding that would worry people, is in 16 of 56 (29%).
- **Why there is hidden text:** lines of the print shop outside the page or in white, old labels under a chart or map, words cut off by a frame, white placeholders.
- **No copy with the defaults:** 2 of 56. Without the tick at hidden text both get one. It was 5 at first. I corrected how the tool takes letters out and how it compares pages.

### Speed per page
On this computer, through the interface. Look, then copy, in ms a page:

| | 46 pages | 31 pages, a form guide | 18 pages, Arabic |
| --- | --- | --- | --- |
| Chromium | 36, 41 | 70, 177 | 23, 15 |
| Firefox | 36, 65 | 87, 212 | 25, 17 |
| WebKit | 37, 53 | 71, 196 | 25, 24 |
| Phone profile | 37, 43 | 71, 179 | 28, 18 |

The phone profile slows only the page, not the part that does the work. A real phone will be slower, up to about four times.

### Different in a browser
Nothing. Every golden case of the study's table gives the same in Chromium, Firefox and WebKit as in Node.

### Tools touched by the new rule
| Tool | What it checks now |
| --- | --- |
| `metadata` | No properties are left, or only the four texts that were typed |
| `unlock` | No password |
| `redact` | What its page says is always removed, besides its own check |
| `compress`, `compress-to-size` | No properties, when that option is on |
| `delete-pages`, `extract-pages`, `split`, `reorder`, `rotate` | No page that was taken out, and no earlier version |
| `images-to-pdf`, `resize-image`, `convert-image`, `compress-image`, `crop-image` | No camera data |
| `inspect` | What was ticked, besides its own check |

The check refused none of the 56 public files wrongly.

### Done differently, and why
| What | Reason |
| --- | --- |
| Letters may move by less than a dot in the comparison | The engine writes a page anew, and some letters are then drawn a hair to the side. Without this, more files got no copy |
| Answers in a form are listed, but not counted in the first line | Everyone sees them on the page |
| A signature is always taken out | The copy is no longer the file that was signed. The report says so before |
| Bookmarks and labels for copying stay | They are part of using the file. They can repeat words of the pages |
| On a phone the report comes first and the page opens below the tapped words | Both do not fit. Two tests of the common layout now name `inspect` as an exception, as they do `sign` |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Corpus pass rate (criterion 4) | The private library is not on this computer | As for every tool |
| A copy for the two Arabic reports | The engine changes the spacing in a few lines | Accept, or study it in a session of its own |
| A test on a real phone | None here | The owner, with a file of 50 pages |

## Test results
- Last weekly run: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093
- `pnpm push:checked`, the lines that it printed: unit tests 2663 passed, 0 failed, 0 skipped. Browser tests 2580 passed, 0 failed, 8 skipped. The run before had 3 failures, the phone layout of `inspect`, and pushed nothing
- CI of the pull request: green at the first run, https://github.com/RMK90/pdf-tools/actions/runs/52290687223, browser tests 5938 passed, 31 skipped
- Smoke, after the publication: staging green, https://github.com/RMK90/pdf-tools/actions/runs/52297261627. The public site was not published
- `bench:tools inspect`: within all budgets. 100 MB in 2.3 to 3.8 s, 2,000 pages in 4.5 s (Chromium), 9.0 s (Firefox), 17.7 s (WebKit)
- `bench:pages`: **over budget in WebKit in 3 of 3 runs**, a stall of 107 to 111 ms where 100 is allowed. `main` before this session also went over, in 1 of 4 runs. Measured alone, 18 times each: this version at most 66 ms, the one before at most 113 ms. So it comes from the browser and not from this session

## Dependencies added or changed
None

## Decisions made this session
- D-181 and D-182, from the prompt and the owner's answers
- The points under "Done differently" are mine

## Questions for owner
### Blocking
None
### Non-blocking
- Should the check of Part A go to the public site now, without waiting for `inspect`? I recommend yes. `metadata` was fixed in S34, so nothing is known to be wrong there. The check guards against the next fault
- `redact` refuses 5 of the 56 public files, 3 of them for the same reason as here. Shall the correction go there too? I recommend yes

## Rule conflicts or risks noticed
- The engine benchmark of CI compares nothing with a budget ("All 0 measurements"), as its small files have none. S34 called it green, which says little. The weekly run measures the budgets
- The limits for very pale and very small text are ours. They stand apart in the report for that reason
- "Sanitize" is the search word in the English title. The page says in its first answer what the tool cannot find

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains.

## Suggested next session
- Corrections to `inspect` after the planning chat has tried it, then make it public
- `redact`: the same way of taking letters out, for the files it refuses today
- Persian, the second language from right to left
