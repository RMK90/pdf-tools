# Session report: S39 long session, five lanes

- Date: 2026-12-29
- Branch: s39-a-arabic-chrome, s39-b-repair-arabic, s39-zip-west-of-utc, s39-lane-c-reading, s39-lane-a-recognition, s39-lane-b-text-layer, s39-lane-d-docx, s39-lane-e-printed, s39-report
- PR: [#119](https://github.com/RMK90/pdf-tools/pull/119), [#120](https://github.com/RMK90/pdf-tools/pull/120), [#121](https://github.com/RMK90/pdf-tools/pull/121), [#122](https://github.com/RMK90/pdf-tools/pull/122), [#123](https://github.com/RMK90/pdf-tools/pull/123), [#124](https://github.com/RMK90/pdf-tools/pull/124), [#125](https://github.com/RMK90/pdf-tools/pull/125), [#126](https://github.com/RMK90/pdf-tools/pull/126) (all merged), and the one that holds this report (merged)
- Commit range: 58b37ca..18e1e75, and the commit of the last pull request

## For your morning

**Public now**
- **`repair-arabic`**, in English and Arabic: https://www.unseenkit.com/en/fix-arabic-text-pdf/
- **Arabic that our own tools write** is copied rightly in Chrome: in `add-text` 27 of 29 words instead of 6
- **`pdf-to-text`** keeps two columns apart, and the spaces of slanted text
- **A fault that nobody had seen: every ZIP failed for visitors in all of America.** They got "Something went wrong" instead of their files, since the launch. Found by a subagent, seen by me on the public site in the time of New York and São Paulo, corrected, and tried there again

**Waits on staging**
- A new rule of `repair-arabic`, for pages that a browser printed. **As long as you have not said yes, nothing else from `main` may be published**, or the rule goes along

**Built, and nobody can reach it yet**
- Text recognition, the unseen text layer over scans, the reader and the writer for PDF to Word. No tool page

**To do for you**
1. **Say whether libpng and libtiff are fine**, see "Blocking". Without it text recognition cannot go public.
2. **Open four Word files in Word.** They are in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\word\s39`. Do the first three open without a repair message and in the right direction? Which list in the fourth shows ١ ٢ ٣?
3. Still on your list: the nine Arabic paragraphs, and the three Word files of S38.

**For the planning chat to try**
- On staging, https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/fix-arabic-text-pdf/, with an Arabic web page saved as PDF from Chrome. Two such files are in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\arabic-printed`: Cairo is repaired whole, Noto Naskh hardly
- On the public site: `pdf-to-text` with a PDF in two columns, and Arabic text from `add-text`, copied out of Chrome

**Weekly run:** no new one passed. The last is that of 2026-12-28, red, explained in S36 and S37.

### Main numbers of the lanes

| Lane | Results |
| --- | --- |
| **A, text recognition** (`docs/tools/recognition.md`) | Runs in three browsers with the content policy as it is, and asks for nothing once a file is open |
| | 0.2 s a page on this computer, 4.7 s on the phone of our benchmarks. 784 MB at most for 72 pages |
| | Arabic pages of the study: 9.7% of words missing when clean, 12.3% when bad, 20.8% on made photos |
| | Numbers with 0 to 9 are read twice: 591 of 980 right instead of 468, none became wrong |
| | **٠ to ٩: 80 of 1,193 numbers right.** The Arabic data does not know these digits. Every cheap way was tried |
| **B, text layer** (`docs/tools/text-layer.md`) | Of the recognised words 99% or more are found again in Chrome's reader, in Firefox's and in `pdf-to-text`. Numbers 96 to 100% |
| | 1.4 to 2.7 KB more a page, 0.06 s a page |
| **C, reading** (`docs/tools/pdf-to-blocks.md`) | `pdf-to-text`, on all 4,294 public pages. Columns: 508 pages better, 55 the same, 23 worse. Slanted text: 198 better, none worse. Brackets: 395 better, 4 worse |
| | For Word, ten Arabic files: 134 of 138 blocks begin at the right place, the order is right in 123 of 128 |
| | On 4,302 pages 18 of 9.6 million letters are missing, 14 of them drawn twice |
| | Without tags about half of the tables are not found, and forms are read badly |
| **D, writer for Word** (`docs/tools/docx.md`) | Reamkit 1.40.1 is not better for Arabic: order right in 39 of 128 places, ours 120, and no paragraph marked right to left. So ours was built |
| | On 4,302 pages the Word file holds what the reader gave it, on every page. 500 pages take 0.3 s with the check |
| | Seven public Arabic files with eight tables were added to the yardstick. With tags 1,288 of 1,404 cells are right, without 270 |
| **E, printed Arabic** (`docs/studies/arabic-printed.md`) | Chrome and Firefox put a label around most Arabic letters they print, and Chrome's own reader turns such words round |
| | New rule: a page in Cairo goes from 53 to 148 of 148 words in Chrome. Noto Naskh only from 19 to 37, Amiri was right before |
| | Nine public Arabic files: no count fell |

All Arabic counts that rest on the paragraphs, on `truth.json` or on the references of the study are **not yet checked by a person**.

### What I decided for you
- **The ZIP fault was corrected and published**, though your prompt did not name it. It went out together with `pdf-to-text`.
- The public site got Lane C before the other lanes were merged, so the new rule of `repair-arabic` could not go along.
- Two faults of the public `repair-arabic` are corrected on staging only: it refused some sound files, and it called letters unreadable that a label names.
- A font without a table is never called right, and every reader's knowledge of plain fonts still counts.
- Text recognition uses the core of Tesseract without its wrapper, which loads from a CDN unless told otherwise.
- A page gets a text layer only when it has no text, or is a scan with fewer than 100 signs.
- Without tags, a table goes to Word as a table only when lines stand around its cells. Otherwise it is text with tabs.
- In `pdf-to-text` 23 of the 586 pages that changed read worse than before, nine of them small tables without lines. I accepted that: a rule that keeps those tables mixes 28 other pages again.

## Summary for owner
- **Public:** the tool that repairs Arabic PDFs, our own Arabic text copied rightly in Chrome, better columns in `pdf-to-text`.
- **A bad fault is gone:** ZIP files had failed for everyone in America since the launch.
- **Text recognition works in the browser**, but not for ٠ to ٩, and it needs your yes to two licences.
- **PDF to Word works from end to end in our tests**, Arabic too. Nobody has opened its files in Word yet.
- **On staging:** `repair-arabic` also mends pages printed from Chrome, for fonts such as Cairo.
- **You:** the two licences, four Word files, and a yes or no to the new rule.

## Completed
| Task | Evidence |
| --- | --- |
| 0.1 Our own Arabic text, D-085 | Golden files and tests. Right words in PDFium: `add-text` 6 to 27 of 29, `sign` 0 to 4 of 4, `header-footer` 1 to 10 of 10, `fill-form` 0 to 8 of 8, `page-numbers` 8 as before, a turned `watermark` 0 as before. In Xpdf a turned watermark falls from 2 words to 1 |
| 0.2 `repair-arabic` public | Fonts as LibreOffice writes them, one byte and without a table, count as unreadable. Tried on staging and on the public site, both languages, 1280 and 390 px |
| 0.3 The two contracts | `packages/reading/src/recognised.ts` and `blocks.ts`, each with a function that names what breaks it |
| Lanes A to E | See the numbers above, and the documents of each |
| Times, alone | One script after another, with nothing else running |
| Phase 2: C, A, B, D, E merged, staging after each | Five deployments, each with a green check on GitHub |
| `pdf-to-text` public | Four public files read on the live site, on staging and on the live site again. The last two are the same |
| The new rule, tried on staging | A page printed from Chrome in Cairo: 51 of 146 words right before and 146 after, in both languages, counted by a second script. Noto Naskh 17 and 35. Amiri: "Nothing can be repaired here", as it should be |
| ZIP west of UTC | A test in five time zones, red before. Tried with the real tool in New York, São Paulo, London and Dubai |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| ٠ to ٩ in text recognition | The Arabic data knows only two of them, and you wanted no second engine yet | A clear warning in the tool. A second engine is a session of its own |
| Arabic printed in Noto Naskh and the like | The page would have to be drawn anew, and Xpdf would read less than before | Not proposed |
| `pdf-to-text` for such pages | Found by Lane E: the labels name the letters, and our reader leaves all labels aside. 24 of 148 words today | About a session |
| Large first letters mix two lines in `pdf-to-text`, about 11 pages | Found late in Lane C. The reader for Word has the correction | With the next change of the reading |
| Word files in Word, real scans, real photos, a real phone | Not at hand here | You, see "Questions" |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920
- `pnpm push:checked`, unit and browser tests passed: #119 2,980 and 2,706; #120 2,991 and 2,708; #121 2,996 and 2,708; #122 3,053 and 2,717; #123 3,125 and 2,721; #124 3,194 and 2,730; #125 3,245 and 2,730; #126 3,271 and 2,732. 0 failed and 8 skipped in each. The first check of Lane E had one failure and pushed nothing: a test of Lane C did not know a new kind of file of Lane E
- CI of the pull requests, browser tests passed, 31 skipped in each: [#119](https://github.com/RMK90/pdf-tools/actions/runs/52506518146) 6,299; [#120](https://github.com/RMK90/pdf-tools/actions/runs/52508100648) 6,307; [#121](https://github.com/RMK90/pdf-tools/actions/runs/52517221454) 6,307; [#122](https://github.com/RMK90/pdf-tools/actions/runs/52536418837) 6,343; [#123](https://github.com/RMK90/pdf-tools/actions/runs/52538073086) 6,353; [#124](https://github.com/RMK90/pdf-tools/actions/runs/52539653950) 6,389; [#125](https://github.com/RMK90/pdf-tools/actions/runs/52545958732) 6,389; [#126](https://github.com/RMK90/pdf-tools/actions/runs/52549237537) 6,397
- Smoke, public site, 62 passed and 3 skipped in each: [Phase 0](https://github.com/RMK90/pdf-tools/actions/runs/52513001539), [ZIP and `pdf-to-text`](https://github.com/RMK90/pdf-tools/actions/runs/52542278375)
- Smoke, staging, 61 passed and 4 skipped in each: [Phase 0](https://github.com/RMK90/pdf-tools/actions/runs/52511620637), [ZIP](https://github.com/RMK90/pdf-tools/actions/runs/52521179029), [C](https://github.com/RMK90/pdf-tools/actions/runs/52540623163), [A](https://github.com/RMK90/pdf-tools/actions/runs/52543907596), [B](https://github.com/RMK90/pdf-tools/actions/runs/52546948786), [D](https://github.com/RMK90/pdf-tools/actions/runs/52550404491), [E](https://github.com/RMK90/pdf-tools/actions/runs/52553396872)
- `bench:tools`, alone on the computer, in three browsers, all within budget: `pdf-to-text` 0.7 s for 100 MB and 2.9 to 4.4 s for 2,000 pages; `repair-arabic` with the new rule 4.5 to 5.4 s for 100 MB and 21 to 25 s for 2,000 pages, as in S38
- Times in Node: `repair-arabic` on 2,000 pages with a label around every letter 43 s, without labels 32 s. The others are in the table of the lanes
- One deployment to staging stopped before anything was uploaded: a unit test ran out of time while three lanes were working. It passed alone, and the second try went through

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| `tesseract.js-core` | 7.0.0 | Apache-2.0, with **libpng (libpng-2.0) and libtiff (its own) inside: ask first** | 2026-12-29 | Text recognition. In no published build |
| `@tesseract.js-data/ara`, `eng`, `fra`, `spa`, `deu`, `ita`, `por` | 1.0.0 | MIT, data Apache-2.0 | 2026-12-29 | Its language data. In no published build |

For spikes only: Reamkit 1.40.1 (MIT) and web fonts for printing (OFL-1.1).

## Decisions made this session
- D-085 changed, and D-187 marked public, both as you said.
- D-190: text recognition and PDF to Word first, Office to PDF waits.
- D-191: text recognition loads its languages before the file.
- D-192: which pages get a text layer.
- D-193: PDF to Word with code of our own, and the result names a page that differs.
- D-194: the new rule of `repair-arabic`, on staging.

## Questions for owner
### Blocking
1. **May libpng and libtiff be shipped?** Both are inside the Tesseract binary. Their licences are short and free, also for commercial use, but not on our list, which means "ask first". **My advice: yes**, with their texts in the notices.

### Non-blocking
1. May the new rule of `repair-arabic` go public after the planning chat has tried it? My advice: yes.
2. ٠ to ٩: a warning on every Arabic page, or a second engine of 13 MB or more? My advice: the warning first.
3. If no list in the fourth Word file shows ١ ٢ ٣: may such lists show 1 2 3, or shall their numbers be plain text that Word does not count?
4. Can you give ten Arabic scans and five phone photos? Text recognition was only tried on pages that we made.
5. Can a person check `scripts/spikes/word/truth.json`, besides the nine paragraphs?
6. Shall the fault in Chrome's reader be reported to its makers? That would be public.

## Rule conflicts or risks noticed
- Hard rule 6: the two licences above. The engine is in the repository as a reference to a package, and in no published build.
- `main` holds a rule that must not be public yet (D-194). `deploy:production` does not know that. Stated in `PROJECT_STATE.md`.
- The new rule is the first of `repair-arabic` that changes the content of pages. Its check compares that content and the pages to the pixel.
- Four tools load a worker file that also holds the new engines: 16 KB more, packed, through the reader for Word alone. They should get a file of their own with their tools.
- The notices of the site will name Tesseract, though no published build holds it.
- **When the engine file does not arrive, a tool says "Opening…" for good** and offers no "Try again". Seen from this computer in 6 of 40 visits to staging and 3 of 40 to the public site: its connection to Cloudflare stalls on large files, also outside of a browser (known since S30). Served locally, 80 of 80 visits were right, and GitHub's checks lost none. A visitor with a poor line would see the same.
- Parts of the writer for Word, its reader and most tests of the layout were written before their tests, against the rule "red then green".

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes
- DECISIONS.md: yes
- CLAUDE.md: yes, the new engines and commands

No branch other than `main` and no open pull request remains, on GitHub or on this computer.

## Suggested next session
- `repair-arabic`: what the planning chat finds, then the new rule public
- A tool page for text recognition, on staging: the language before the file, a warning about ٠ to ٩, pages that could not be read named in the result
- A tool page for PDF to Word, on staging: the result names pages that differ
- A worker file of its own for these engines
- A tool whose engine file does not arrive says so and offers "Try again"
- `pdf-to-text`: read labels where a table says nothing, and part large first letters
