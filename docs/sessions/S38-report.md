# Session report: S38 overnight, five lanes

- Date: 2026-12-29
- Branch: s38-guide-public, s38-a-corrections, s38-b-repair-arabic, s38-studies, s38-report
- PR: https://github.com/RMK90/pdf-tools/pull/114 (merged), https://github.com/RMK90/pdf-tools/pull/115 (merged), https://github.com/RMK90/pdf-tools/pull/116 (merged), https://github.com/RMK90/pdf-tools/pull/117 (merged), and the one that holds this report (merged)
- Commit range: 64b2173..219fda1, and the commit of the last pull request

## For your morning

**Public now**
- The corrections of `redact` and of copies from S37, and the first guide in English and Arabic: https://www.unseenkit.com/en/guides/what-metadata-does-a-pdf-have/
- `redact` now also checks that the pages without a box still look the same
- `pdf-to-text` reads the page of WIPO 450 that came out unreadable

**Waits on staging**
- `repair-arabic`, in English and Arabic: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/fix-arabic-text-pdf/. I tried it there in both languages with a WHO report of 65 pages: 33,811 letters repaired, and the pages looked right

**To do for you**
1. **Check nine Arabic paragraphs:** open `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\index.html`. It is only on your computer. Every count of right Arabic words here rests on them.
2. **Decide on the Arabic that our own tools write, see "Blocking".** This is the most important find of the night.
3. Open three Word files in Word, and export three from Word as PDF, see "Non-blocking".

**Weekly run:** no new one tonight. The last one is that of 2026-12-28, red, explained in S36 and S37.

### Main results of the studies

| Study | Results |
| --- | --- |
| **Text recognition** (`docs/studies/ocr.md`) | It works in the browser with Tesseract.js: about 3 MB for Arabic, 2.5 s a page, 10 s with the phone of our benchmarks |
| | Clean Arabic pages: 3.1% of letters wrong, 9.8% of words missing |
| | The digits ٠ to ٩ are mostly read wrong. Poor photos are read badly, and preparing them helps much |
| | No real Arabic scan was at hand. Three sessions to build |
| **Office to PDF** (`docs/studies/office-to-pdf.md`) | LibreOffice in the browser gives the better pages, but takes a download of 44 to 52 MB and 1.8 to 2.8 GB of memory, and works beside ads in Chromium only |
| | Reamkit, 0.63 MB, runs in all three browsers, but breaks Arabic words in 14 of 15 public files |
| | Proposal: Reamkit on staging, and public only when its Arabic is mended. Two to three sessions |
| **PDF to Word** (`docs/studies/pdf-to-word.md`) | Possible with our own code, Arabic too: the order was right in 120 of 128 places. MuPDF's own Word writer reached 47 |
| | 42 of the 56 public files carry tags that say what is a heading, a list or a table |
| | Without tags, tables mostly fail (3 of 37 right), and forms too. Four sessions |

### What I decided for you
- **The correction of our own Arabic text is not public and not merged.** It changes D-085, which is yours.
- `repair-arabic` got a fourth rule: a second space in a font's table that no page uses is dropped. Without it Chrome tears words apart.
- No labels for copying in `repair-arabic`: only Chrome reads them, and backwards.
- `repair-arabic` exists in English and Arabic only. The other five languages have no address and no link for it.
- The limit in `pdf-to-text` is six times the size, not three as the study said: with three, seven pages stay mixed.
- The nine paragraphs are not in the public repository.
- The three studies went in with one pull request instead of three, since they share no file and change nothing on the site.

## Summary for owner
- **Public:** the first guide, the corrections of `redact` from S37, one more check in `redact`, and a correction of `pdf-to-text`.
- **On staging:** a tool that repairs Arabic PDFs whose text copies wrong. In Chrome 92% of the words come out right instead of 63%.
- **A fault of our own, still public:** Arabic text that our tools write looks right, but in Chrome most of it copies with its letters in reverse. The correction is ready and needs your yes.
- **Three studies are done:** text recognition, Office to PDF, PDF to Word. All three can be built in the browser, each with clear limits.
- **You:** check the nine paragraphs, answer the question on Arabic text, try the new tool, choose what comes next.

## Completed
| Task | Evidence |
| --- | --- |
| 0.1 Part 3 of S37 public | From 64b2173, check on GitHub green |
| 0.2 The guide public | From 39c5ccf. Looked at on the public site: list and guide in both languages, sitemap, footer, links from three tools. The German footer has none |
| 0.3 The owner's research | `docs/unseenkit-ocr-office-research.md` |
| 0.4 The page for checking | `arabic-check/index.html`, nine pictures with the place framed |
| Lane A, `pdf-to-text` | All 4,294 pages of the 56 public files read before and after: 19 differ. 13 pages of WIPO 450 and one of PLOS are better; one of WIPO 450 now gives its columns side by side |
| Lane A, `redact` | The fault of S37 is now refused. 48 of 55 public files still get a copy |
| Lane A, our own Arabic text | Measured in four versions of Chrome's engine. Correction ready, not merged |
| Lane B, `repair-arabic` | Tool, texts, 15 golden files, 16 browser tests in five profiles, `docs/tools/repair-arabic.md` |
| Lanes C, D, E | Three studies with their scripts. Nothing of them is on staging or public |
| Times, measured alone | In each study and tool document |

### Lane A: the Arabic that our own tools write
Words that come out right when copied in Chrome:

| Text written by | Now | With the correction |
| --- | --- | --- |
| `add-text` | 6 of 29 | 27 |
| Typed text in `sign` | 0 of 4 | 4 |
| `header-footer` | 1 of 10 | 10 |
| `page-numbers` | 8 of 8 | 8 |
| `watermark`, turned | 0 of 4 | 0 |
| `fill-form`, made part of the page | 0 of 8 | 8 |

- The pages look the same to the pixel. The cause is the label for copying (`ActualText`) that D-085 asks for: Chrome reads it backwards.
- One count falls: a turned watermark in Xpdf, from 2 of 4 words to 1.
- Proof: all golden files in Chromium, Firefox and WebKit (558 passed), and 125 browser tests of the tools that write text.

### Lane B: words that come out right
| Mean of 9 public files | Before | After |
| --- | --- | --- |
| Chrome | 63% | 92% |
| Firefox (its reader, pdf.js) | 57% | 74% |
| Our `pdf-to-text` | 81% | 96% |

- No count fell. **Not yet checked by a person.**
- One file, WHO A75/1, has nothing that can be repaired. The tool says so and gives no copy.
- 100 MB take 5 to 6 seconds, 2,000 pages 22 to 26 seconds.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Lane A, correction of our own Arabic text | It changes D-085 (hard rule 11) | Your yes, then half a session. Branch `s38-a3-arabic-in-chrome`, on this computer only |
| Time of LibreOffice on a phone | It works in workers, which our way of slowing a browser does not reach | Real phones, if it is ever chosen |
| The screen of `repair-arabic` after its own check fails | No file is known that leads there. Tested in the engine only | Leave it |
| Two faults of `pdf-to-text` that were found: two columns mix when one begins with a short heading, and slanted text loses its spaces | Outside of the lanes | First session of PDF to Word, or earlier by itself |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920
- `pnpm push:checked` for the last branch: unit 2,971 passed, 0 failed, browser tests 2,703 passed, 0 failed, 8 skipped
- CI of the pull requests, browser tests: [#114](https://github.com/RMK90/pdf-tools/actions/runs/52416248334) 6,131 passed, 31 skipped; [#115](https://github.com/RMK90/pdf-tools/actions/runs/52431352259) 6,131 passed, 31 skipped; [#116](https://github.com/RMK90/pdf-tools/actions/runs/52437231036) 6,287 passed, 31 skipped; [#117](https://github.com/RMK90/pdf-tools/actions/runs/52440201703) 6,287 passed, 31 skipped
- Smoke, public site: [S37 Part 3](https://github.com/RMK90/pdf-tools/actions/runs/52417154937) 58 passed, 3 skipped; [guide](https://github.com/RMK90/pdf-tools/actions/runs/52420198317) 62 passed, 3 skipped; [Lane A](https://github.com/RMK90/pdf-tools/actions/runs/52435700045) 62 passed, 3 skipped
- Smoke, staging: [guide](https://github.com/RMK90/pdf-tools/actions/runs/52419098875) and [Lane A](https://github.com/RMK90/pdf-tools/actions/runs/52434655571) 61 passed, 4 skipped each; [Lane B](https://github.com/RMK90/pdf-tools/actions/runs/52439771061) 61 passed, 4 skipped; [the studies](https://github.com/RMK90/pdf-tools/actions/runs/52442996198) 61 passed, 4 skipped
- Benchmarks of `redact`, `pdf-to-text` and `repair-arabic`, alone on the computer: all within budget. `redact` takes 5 to 7 seconds longer for 2,000 pages than before (12 to 18 seconds now)
- Two deployments stopped at the lint step before anything was uploaded, because of the files that the studies had fetched. The lint now leaves those folders alone

## Dependencies added or changed
None in the product. The studies have packages of their own under `scripts/spikes/`, never shipped; each study lists them with their licences.

## Decisions made this session
- D-187: `repair-arabic`, what it changes and how it checks itself. On staging.
- D-188: a tool can be written in some languages alone.
- D-189: `redact` compares the look of the pages without a box.
- The weekly sample of pages opens a tool in a language that the tool has.
- Lane A was published before Lane B was merged, so the public site holds nothing of the new tool.

## Questions for owner
### Blocking
1. **May our tools stop writing the label for copying (`ActualText`)?** Then most Arabic text they write can be copied rightly in Chrome. D-085 would say: "stored in the order it is read, one block per line, without `ActualText`, and a pair such as لا is one sign." **My advice: yes.**

### Non-blocking
1. `repair-arabic`: is the fourth rule fine, and may the tool become public after the planning chat has tried it? A person should read its Arabic texts first.
2. Which study is built first? My advice: text recognition. Its limits are the clearest, and it needs no change of a rule.
3. Text recognition: load the language before the file is opened? My advice: yes. Then the privacy page stays true as it is. Can you give ten Arabic scans and five phone photos?
4. Office to PDF: Reamkit first? Can you export `two-pages.docx`, `hundred-pages.docx` and `arabic.docx` from Word as PDF? They are in `spike-files\office\made` in the project folder. Shall we ask ZetaOffice for its licence?
5. PDF to Word: when a page differs after the tool's own check, a file that names the page (my advice), or no file? Can you open `made-ar.docx`, `cb4474ar.docx` and `gao.docx` in Word? They are in `spike-files\word\out\ours-tags`.

## Rule conflicts or risks noticed
- Hard rule 11 kept the correction of our own Arabic text out of `main`.
- Hard rule 6: no licence was found for the finished build of ZetaOffice, so it is ruled out for now.
- LibreOffice in the browser would need a change of `SPECS.md` 5.3, which allows no memory shared between threads.
- Reamkit is young and made by one person.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes, one line for pdf.js, tests only
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains on GitHub. On this computer one branch stays, `s38-a3-arabic-in-chrome`, until you have decided.

## Suggested next session
- Arabic that our tools write: correct it and publish, if you agree
- `repair-arabic`: what the planning chat finds, then public
- The two faults of `pdf-to-text`
- Then the first session of the study you choose
