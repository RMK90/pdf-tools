# Session report: S17 Bold text in `add-text`

- Date: 2026-12-24
- Branch: s17-bold, and s17b-report (this report and the state file). Both deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/44 and /45 (both merged)
- Commit range: 0a264e8..938a190, then this report

## Summary for owner
- "Add text to a PDF" now has a button "Bold" («خط عريض»), for a whole box of text, in Arabic, English or both. Ctrl+B or Cmd+B works while typing.
- The letters are real bold letters, on the page and in the saved file. The lines break in the same places in both.
- **What it costs:** this tool loads 0.36 MB more over the network, 5.46 MB instead of 5.10 MB. No other tool loads more.
- The tool appears and takes a file as fast as before. Only on a first visit with slow mobile data, a file chosen at once opens 1.6 seconds later (30.2 instead of 28.6 seconds). Later visits have it in memory.
- Programs that copy text read bold lines exactly as often right as regular ones.
- It is on staging. Nothing is public.
- For you: steps 33 and 34 of `docs/PHONE_TEST.md`, bold typing in Arabic on a phone.

## Completed
| Task | Evidence |
| --- | --- |
| Decision | D-098 names the parts of D-084 and D-096 that it replaces. Both are unchanged |
| 1 Fonts | Vazirmatn Bold and Noto Sans Bold, from the same packages and versions as the regular files. Both font files name OFL-1.1, with no reserved font name. In `docs/THIRD_PARTY.md`; the licence texts the site serves cover both |
| 1 One glyph for each letter | 301 samples of 43 Arabic letters, alone, joined and with marks: 731 glyphs in both weights, none without a letter, every sample read back as typed. Bold has exactly the characters of regular in both fonts |
| 2 Loading | Loaded with the engine, before a file is ready. The zero-network tests type and save in regular and bold, in both languages. Only `add-text` loads the bold files |
| 3 The control | `e2e/add-text.spec.ts`, in three engines, dark colours and the mobile profile: mouse, touch, keyboard, the shortcut, save, undo, redo, a new box with the last choice. It applies to the date. The box stays open while bold is switched |
| 4 Mixed lines | Bold has the glyphs, the order and the direction of regular for six kinds of lines, with both kinds of digits, brackets and marks |
| 5 What you see is what is saved | Typed and drawn boxes agree within 4 pixels, in both languages. Long bold text has as many lines in both |
| 6 Output | Golden case `add-text-bold-plain`. Each font is in the file once, with only the letters used. Text in reading order, `ActualText` on lines with Arabic. The golden files of regular text did not change |
| 7 Undo and redo | In the browser tests above |
| Texts | `docs/sessions/S17-texts.md` |
| Readers | `docs/spikes/S10-text.md`, and below |
| Phone test | Steps 33 and 34, later steps renumbered |

### Numbers
Longest stall, limit 100 ms. 100 texts on 200 pages, every other one bold, the slower of two runs:

| Browser | Typing | Saving |
| --- | --- | --- |
| Chromium | 91 ms | 9 ms |
| Firefox | 15 ms | 2 ms |
| WebKit | 16 ms | 15 ms |

Chromium came to 91 and 59 ms. In S15, without bold, it was 57 ms, with 86 ms in one earlier run.

| `add-text` on the mobile profile, slow 4G | Before | After | Your limit |
| --- | --- | --- | --- |
| Added download | | 758 KB, 355 KB compressed | 900 KB |
| The tool can take a file | 2,302 ms | 2,289 ms | +300 ms |
| A file chosen at once is open | 28.6 s | 30.2 s | none set |
| Largest Contentful Paint, English / Arabic | 1,168 / 1,268 ms | 1,172 / 1,252 ms | 2,000 ms |

Lines that came back exactly as typed, the same fourteen lines in both weights:

| Reader | Regular | Bold |
| --- | --- | --- |
| MuPDF | 4 | 4 |
| Xpdf | 6 | 6 |
| pdf.js (Firefox) | 4 | 4 |
| PDFium (Chrome) | 12 | 12 |

The four lines you asked for gave the same result in bold as in regular in every reader.

### What bold would cost in the other tools
Each would load the same 758 KB, 355 KB compressed. The fonts and the writing exist. For each tool, what is left is a switch in its options, its label in two languages, and tests.

| Tool | Work beyond that |
| --- | --- |
| `watermark` | Measure the text in bold too, since its size on the page depends on it. The best use of bold of the three |
| `page-numbers` | Hand the choice on to the plan of the pages |
| `header-footer` | The same, with one switch for all six fields. A switch for each field means six more options |

All three together fit in one small session.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Corpus criterion | The library is empty. The corpus run now writes bold text too | Stays open, as for the other tools |

## Test results
- Unit: 1,551/1,551 (includes golden)
- Golden file: 216/216
- E2E on CI: Chromium 1,078/1,078, Firefox 1,077/1,077, WebKit 1,077/1,077, mobile 1,071/1,071, dark 193/193. 29 skipped on purpose
- Corpus run: not run, the library is empty
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51598541784
- Live checks: green, https://github.com/RMK90/pdf-tools/actions/runs/51601926542

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| Vazirmatn Bold | 33.003, in `@expo-google-fonts/vazirmatn` 0.4.1 (already installed) | OFL-1.1 | 2026-12-24 | Bold Arabic text |
| Noto Sans Bold | 2.015, in `@expo-google-fonts/noto-sans` 0.4.2 (already installed) | OFL-1.1 | 2026-12-24 | Bold Latin, Greek and Cyrillic text |

## Decisions made this session
- D-098, bold in `add-text` (yours).
- The code now names the font for Arabic letters itself, in both weights. The PDF engine remembers one font for all Arabic text, so bold Arabic would have come out regular.
- "The time until the tool accepts a file" was measured as our benchmark defines it: from asking for the page until a file can be chosen. The time until a chosen file is open is given beside it.
- `pnpm bench:mobile` now also measures a first visit to `add-text`.

## Questions for owner
### Blocking
None

### Non-blocking
- Is 1.6 seconds more acceptable for a file chosen at once, on a first visit over slow mobile data? If not, bold could load after the regular fonts, with the button waiting for it. A file could then be open while something still loads, which your rule for this tool excludes today.

## Rule conflicts or risks noticed
- No hard rule was touched, and nothing touched `unseenkit.com`.
- The engine can thicken letters artificially if its layout is ever asked for "bold". A first version did that by accident, and a test caught it. The code now carries a warning, and the test stays.
- The first CI run of the PR failed: a test of the corpus command took 5,016 ms, and the limit was 5,000. On `main` it already took up to 4,870 ms on GitHub's computers. It now has a limit of its own.
- Staging runs 938a190. The last PR adds only this report and the state file, so it was not deployed again.
- Nothing was tried on a real phone. The button is above the page, so on a phone people may have to scroll to it while typing.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes
- DECISIONS.md: yes

## Suggested next session
- Before the launch: the settings of the domain from S16, then `pnpm check:zone` again.
- The phone test on staging, now with bold.
- The test library and the quick round of the competitor test.
- If you want it: bold in `watermark`, `page-numbers` and `header-footer`.
