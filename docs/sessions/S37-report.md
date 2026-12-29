# Session report: S37 inspect is public, copies keep their places, the first guide

- Date: 2026-12-29
- Branch: s37-inspect-public, s37-spacing, s37-guide, s37-report
- PR: https://github.com/RMK90/pdf-tools/pull/109 (merged), https://github.com/RMK90/pdf-tools/pull/110 (merged), https://github.com/RMK90/pdf-tools/pull/111 (merged), and the one that holds this report (merged)
- Commit range: 8cb1e03..64b2173, and the commit of the last pull request

## Summary for owner
- **`inspect` is public in seven languages**, and so is the correction of `redact` from S36: https://www.unseenkit.com/en/sanitize-pdf/
- **I found older faults in the public `redact`.** Nothing that was marked ever stayed in a file. But in some files the rest of a line moved, and a letter that was not marked could move or go, even on a page without a box. This is corrected on staging, not yet public. **I advise making it public soon.**
- Of 55 public files, `redact` now gives a file for 48 (43 before). In 39 of them nothing else changed (17 before). `inspect` stays at 54 of 56.
- **The first guide is on staging**, for the planning chat: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/guides/what-metadata-does-a-pdf-have/
- **Arabic study, main results:** all 9 public Arabic files lose words when copied in Chromium; 63% of words come out right. Writing only the tables of the fonts anew brings 91%, and the pages look the same. The commonest cause, pairs of letters such as لا turned round, is in 7 of the 9. A tool takes two to three sessions.
- Our public `pdf-to-text` makes one page of an Arabic file unreadable. The cause is found, not corrected.
- **A person who reads Arabic should check** the nine paragraphs that the study counts against.

## Completed
| Task | Evidence |
| --- | --- |
| Part 1: `redact` of S36 | Published from 067b6cb. Checks on GitHub green |
| Part 1: `inspect` | Published from 3bff05a (D-185): group "Protect", sitemap, links from `metadata` and `redact`, seven languages. Looked at on the public site itself: all seven pages answer, stand in the sitemap and on the home page, and are linked from both tools |
| Part 1: names such as "xmp:MetadataDate" | Under "Show all" |
| Part 1: files of the version before | A time limit and a second try for each file, IPv4 first |
| Part 2: guides | Index, article in English and Arabic, footer, links from the tools, Article data, "Last checked" (D-186, `docs/GUIDES.md`). The public build has nothing of it |
| Part 3: the spacing | Corrected, with two more causes of the same kind, see below |
| Part 4: study | `docs/studies/arabic-text.md`, and `scripts/spikes/arabic-text/made.ts`, which makes a file for each kind |
| Part 5: two stalls | Places found, nothing changed, see below |

### Part 3: what was wrong in copies
| Cause | Effect |
| --- | --- |
| The engine forgets a spacing that a page sets back before a reused part | Letters of that part too far apart |
| It forgets the width of a single letter or space that goes | The rest of the line moves up. In `redact` a visible letter could then come under the box and go too |
| Ours: fonts that share one list of widths had it cut once for each font | Letters on top of each other, also on pages without a box. The form I-9 looked visibly broken |

- The check of `redact` compares words, not looks, on pages without a box. That is why it did not see the third one.

| Copy at the first press | Before | After |
| --- | --- | --- |
| `inspect` | 54 of 56 | 54 of 56 |
| `redact` | 43 of 55 | 48 of 55 |
| `redact`, nothing else changed | 17 | 39 |

- One of the 56 files has no text to mark. Of the 7 that `redact` refuses, 6 would still hold something under the box, and in one the words of another page would differ. A refusal gives no file, only the reason.
- The two files that `inspect` refuses are the Arabic reports, now only because a hidden line lies on a visible one. Each gives a copy after two presses of the button.

### Part 5: the stalls
- **`bench:pages` in WebKit, 321 ms, once in the weekly run:** 266 ms lie in the moment the frame takes the chosen file, before the engine is asked for anything. That code does nothing that grows with the pages, and took 1 to 2 ms in the three traces on this computer. The cause inside it is not proven.
- **`crop-image` in Chromium, 150 ms:** on a quiet computer 11 to 12 ms in 5 of 5 runs. With every processor busy it came back, in 4 of 16 runs above 100 ms before a change and 2 of 16 after. The change was to let the browser unpack the picture beside the page. Those runs vary too much to show that it helps (the worst, 273 ms, was with it), so I took it out.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Part 3 on the public site | The prompt asked for the correction, not for its publication | Publish with the next prompt |
| A fix for the two stalls | No proven cause | Look again if the weekly run shows one. It keeps a trace |
| `pdf-to-text` on one page of WIPO 450 | Part 4 was a study | Half an hour with a test, see the study |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920. No newer one has passed. Explained in S36, and the stall above
- `pnpm push:checked` for the last branch: unit 2,798 passed, 0 failed, browser tests 2,650 passed, 0 failed, 8 skipped
- CI of the pull requests, browser tests: [#109](https://github.com/RMK90/pdf-tools/actions/runs/52397156583) 6,033 passed, 31 skipped; [#110](https://github.com/RMK90/pdf-tools/actions/runs/52401027193) 6,033 passed, 31 skipped; [#111](https://github.com/RMK90/pdf-tools/actions/runs/52409772351) 6,131 passed, 31 skipped
- #111 was red once before that: on a phone, a test took the link to the guide for empty room. The test now counts the link as content, with the same limit
- Smoke: public site (3bff05a) [58 passed](https://github.com/RMK90/pdf-tools/actions/runs/52402698025), 3 skipped; staging (64b2173) [61 passed](https://github.com/RMK90/pdf-tools/actions/runs/52412676565), 4 skipped
- Benchmarks of `redact` and `inspect` after the second of the three corrections: all 20 within budget. After the third, only the benchmark in CI ran, which was green

## Dependencies added or changed
None

## Decisions made this session
- D-185: `inspect` is public. Notes of programs for one another are under "Show all".
- D-186: how guides are built and when one is public.
- Smaller choices: `scripts/public-files/copies.ts` counts the copies, so that the count can be repeated; a change of `docs/tools/inspect.md` runs every check, since the table of the guide is compared with it; the reference paragraphs of the study were read by Claude Code, the model of this session, from pictures of nine pages of the public files. Those pictures therefore went to the model. No private file did.

No branch other than `main` and no open pull request remains.

## Questions for owner
### Blocking
None
### Non-blocking
- May the corrections of Part 3 go public? I advise yes, before the guide.
- Who can check the nine Arabic paragraphs?

## Rule conflicts or risks noticed
- Until Part 3 is public, a file from the public `redact` can look wrong in places that nobody marked. People should look at the result, which the tool shows.
- The first try of the public deployment stopped: two unit tests ran out of time while I measured with every processor busy. Nothing had been uploaded. The second try passed.
- The study did not measure Acrobat, Firefox or Safari.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- Part 3 public, then the guide once the planning chat has read it
- `pdf-to-text`: the page of WIPO 450
- `redact`: compare the look of pages without a box too, not only their words
- Whether files of `add-text` and `header-footer` have swapped pairs in Chromium
- Then the tool for broken Arabic text, first of two to three sessions
