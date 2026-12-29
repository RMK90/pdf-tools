# Session report: S40 long session, five lanes

- Date: 2026-12-29 to 2026-12-30
- Branch: s40-0-repair-arabic, s40-lane-d-poor-line, s40-lane-a-ocr, s40-lane-b-digits, s40-lane-c-pdf-to-word, s40-lane-e-tables, s40-report
- PR: [#128](https://github.com/RMK90/pdf-tools/pull/128), [#129](https://github.com/RMK90/pdf-tools/pull/129), [#130](https://github.com/RMK90/pdf-tools/pull/130), [#131](https://github.com/RMK90/pdf-tools/pull/131), [#132](https://github.com/RMK90/pdf-tools/pull/132), [#133](https://github.com/RMK90/pdf-tools/pull/133) (all merged), and the one that holds this report (merged)
- Commit range: 5e8435f..b9459e5, and the commit of the last pull request

## For your morning

**Public now**
- **`repair-arabic`** also mends pages that a browser printed: https://www.unseenkit.com/en/fix-arabic-text-pdf/
- **A tool whose files do not arrive** asks once more by itself, then says so and offers "Try again". Files that were chosen stay. This holds for every tool
- **`pdf-to-text`** reads letters that only a label names, and large first letters no longer mix two lines

**On staging, for the planning chat to try**
- **Text recognition:** https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/ocr-pdf/
- **PDF to Word:** https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-word/
- Both are in seven languages, and lead to each other. The public site does not have them

**To do for you**
1. **Read three Arabic paragraphs again**, WHA75, p1ar and pub-450: `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\index.html`. In WHA76 and cb4474ar, which you had approved, I corrected one number each, to what the page shows (٧٥٪ and كوفيد-19). Please look at those two as well.
2. **Check the truth for PDF to Word**, 21 pages: `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\truth.html`.
3. **Open three Word files in Word:** `cb4474ar.docx`, `pub-450.docx` and `WHA75.docx` in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\word\s40`. The four of S39 are still on your list.
4. **Put Arabic scans and phone photos** into `C:\Users\User\Documents\Projects\pdf-tools\spike-files\ocr\owner`, some of them with ٠ to ٩.

**The planning chat's faults in the S38 Word files are gone**
- `cb4474ar`: «على» 1,587 times and «عى» never, «غير» 212 and «غر» never, «الأعلى» 15 and «الأعى» never
- `pub-450`: «مسائل غير قابلة للحماية», with its spaces
- S39's version still had 108 words of 15 letters or more in `cb4474ar`, most of them glued together. Now 22 are left

**Weekly run:** no new one. The last is that of 2026-12-28, red, explained in S36 and S37.

### Main numbers

| Part | Results |
| --- | --- |
| **0.1 `repair-arabic`** | The cause was ours: a file written anew had its page size rounded, and Poppler drew lines a pixel off. Now every byte of the file stays, and what changed is added behind it |
| | The price: a copy is a little larger (Cairo 16.7 to 20.5 KB), `inspect` names an earlier version in it, and the memory for 200 MB is 648 MB instead of 527 |
| **0.3 Arabic counts** | Right words on average, before and after `repair-arabic`: Chrome's reader 62 and 91%, Firefox's 59 and 76%, ours 80 and 95%. Numbers with their signs are a second table in `docs/studies/arabic-text.md` |
| **A, text recognition** (`docs/tools/ocr.md`) | A page takes 0.6 to 0.7 s on this computer, twelve pages 2.3 to 2.7 s. No request after the file, in three browsers |
| **B, ٠ to ٩** (`docs/studies/arabic-digits.md`) | A small reader of our own, 0.09 MB more to download. Of 2,123 numbers it reads right: clean **1,560** (117 before), poor scan **1,083** (92), made photo **1,140** (96) |
| | S39's 1,193 numbers: 651 right, 81 before. Right words made wrong on clean pages: 2 of 23,468. No number in 0 to 9 became wrong |
| | PP-OCRv5 reads 974 of the 2,123 for 11.2 MB more, Tesseract's best other data 443 for 2.6 MB |
| | **Not cured, so the warning stays:** one number in four is wrong or missing on a clean page, one in two on a poor scan |
| **C, PDF to Word** (`docs/tools/pdf-to-word.md`) | All 56 public files: 55 become a Word file, one has only scans. The tool's own check names 19 of 4,294 pages as different, 35 before Lane E |
| | 100 MB take 20 to 23 s, 2,000 pages 10 to 16 s |
| **D, a poor line** | A file counts as lost after 15 seconds without a byte. The tests hold files back, break them off and cut them, for every tool |
| | Text layers and Word have a worker file of their own. The file that four other tools load shrank from 118 to 100 KB |
| | The Naskh page: 75 of 148 words, 24 before. Of all public pages 8 changed, 7 of them better and 1 the same |
| **E, tables without tags and lines** | Arabic cells right: **1,172 of 1,404**, 491 before. (Your 270 were those of the prototype in the study. The reader we built from it had 491) |
| | On tables it had not seen: 28 of 41 found and 14 with the right rows and columns, 20 and 10 before. Taken for a table by mistake: 6, before 5 |
| | A table still became text on 492 pages, 606 before |

- **Lane B's test pages were counted more than once**, and 29 of them were moved to the pages that the rules were made on. So its numbers are a little kind.
- All counts rest on references that no person has checked in full.

### What I decided for you
- **PDF to Word opens text recognition without the file.** Recognition has to load a language first, and nothing may be loaded while a file is open. The sentence beside the button says to choose the file there again.
- **"Stop" in text recognition keeps the pages that were read.**
- **The warning about ٠ to ٩ keeps its words**, "often read wrong. Check every number." Lane B proposed softer ones.
- **`redact` and `compare` do not read labels.** A label can say anything, and what is taken out must be what the page shows.
- **The weights of the digit reader are in the repository**, as 117 KB of text. It was made from pictures drawn with free fonts, and no document was used.

## Summary for owner
- **Public:** `repair-arabic` mends pages printed from Chrome, and a tool on a poor line now says so and offers "Try again".
- **On staging:** two new tools, one that makes scans searchable and one that turns a PDF into a Word file, both in seven languages.
- **Arabic digits ٠ to ٩** are read far better than before, but one in four is still wrong on good pages. The tool warns about it.
- **Tables in Arabic PDFs** mostly reach Word as real tables now.
- **Not known yet:** how text recognition does with real scans, and how the new files look in Word.
- **You:** three paragraphs, the page with the truth, three Word files, and some scans.

## Completed
| Task | Evidence |
| --- | --- |
| 0.1 The moved lines, then public | Cured by adding changes behind the file. Golden files for the Cairo and the mixed page. Tried on the public site with a page printed in Cairo |
| 0.2 Notices for libpng and libtiff | In the notices of the build, and in `docs/THIRD_PARTY.md` |
| 0.3 Three references and the second count | `arabic-check\index.html`, `scripts/public-files/arabic-words.ts` with tests. Every Arabic count measured again and replaced |
| 0.4 A page for `truth.json` | `arabic-check\truth.html`, 21 pages with 290 blocks |
| A, `ocr` on staging | First-visit tests at 1280 and 390 px in seven languages, right to left, no network after the file. Tried on staging with a page of WHO: ٢٠٢٢, ٥٠٪ and ٢٠٣٠-٢٠٣١ came out right |
| B, the study and the reader | `docs/studies/arabic-digits.md`, unit tests, a test in three browsers |
| C, `pdf-to-word` on staging | The same tests. Tried on staging with `cb4474ar`, 240 pages: 20 seconds |
| D, public | `e2e/poor-line.spec.ts`, golden files for labels, all public pages before and after |
| E, tables | The yardstick of S39 and tables it had not seen. `pdf-to-text` uses none of it, so no public page can read worse |
| Phase 2 | D, A, B, C, E merged in this order, staging after each, five green checks. Times taken alone, one after another |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| ٠ to ٩ cured | One number in four is still wrong or missing on clean pages, most of all in dense tables | Real scans first. They show what is worth working on |
| "No page that reads right today may read worse", for tables in Word | Of 210 changed pages 53 were judged by eye: 44 right, 1 wrong (the page 14 of `mcs2024`), 8 with a false table that was there before too | With the next change of the reader |
| Lost letters where small print stands beside large print, 36 on one page | Found late, and it touches `pdf-to-text` too | Next session |
| Word files in Word, real scans, a real phone | Not at hand here | You |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920
- `pnpm push:checked`, unit and browser tests passed: #128 3,279 and 2,734; #129 3,308 and 2,780; #130 3,339 and 2,826; #131 3,390 and 2,826; #132 3,426 and 2,879; #133 3,479 and 2,881. 0 failed and 8 skipped in each
- Lane E's branch was stopped twice before that, and nothing was pushed: 3 unit tests, then 2 browser tests. Their test page had a table that Lane E now finds. It has a table of words now, which stays text
- CI of the pull requests, browser tests passed, 31 skipped in each: [#128](https://github.com/RMK90/pdf-tools/actions/runs/52566173513) 6,405; [#129](https://github.com/RMK90/pdf-tools/actions/runs/52603733354) 6,523; [#130](https://github.com/RMK90/pdf-tools/actions/runs/52607705357) 6,628; [#131](https://github.com/RMK90/pdf-tools/actions/runs/52611877859) 6,628; [#132](https://github.com/RMK90/pdf-tools/actions/runs/52615804016) 6,754; [#133](https://github.com/RMK90/pdf-tools/actions/runs/52620847585) 6,762
- Smoke, public site: [62 passed, 3 skipped](https://github.com/RMK90/pdf-tools/actions/runs/52610310508)
- Smoke, staging, green in each: [Phase 0 and D](https://github.com/RMK90/pdf-tools/actions/runs/52608674755), [A](https://github.com/RMK90/pdf-tools/actions/runs/52612779741), [B](https://github.com/RMK90/pdf-tools/actions/runs/52616713771), [C](https://github.com/RMK90/pdf-tools/actions/runs/52621805734), [E](https://github.com/RMK90/pdf-tools/actions/runs/52624444366)
- Benchmarks, alone on the computer, all within budget: `bench:tools` for `repair-arabic`, `pdf-to-text`, `ocr` and `pdf-to-word`, and `bench:mobile`
- The digit reader takes 7 ms a picture, and 30 ms on an emulated slow phone. A page full of numbers takes about 4 seconds more there

## Dependencies added or changed
None in the project. For the study of the digits only, not shipped:

| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| 34 fonts, `@expo-google-fonts/*` | in `docs/studies/arabic-digits.md` | OFL-1.1, packages MIT | 2026-12-29 | Pictures of numbers. The digit reader was made from 28 of them |
| `onnxruntime-web`, `js-yaml` | 1.31.1, 4.1.1 | MIT | 2026-12-29 | Runs PP-OCRv5 |
| PP-OCRv5 Arabic, other Tesseract data | in the study | Apache-2.0 | 2026-12-29 | Held against our reader |

## Decisions made this session
- D-194: marked public, as you said.
- D-195: libpng and libtiff may be shipped, as you said.
- D-196: `repair-arabic` keeps every byte of the file.
- D-197: two counts for Arabic text, words and numbers.
- D-198: when a file counts as lost, and what the tool does then.
- D-199: a worker file for text layers and Word.
- D-200: where `pdf-to-text` believes a label, and which tools read none.
- D-201: how `ocr` starts, stops and is reached.
- D-202: a digit reader of our own.
- D-203: a tool can name tools that some files need first.
- D-204: when a table without tags and lines is a table. Changes D-193.

## Questions for owner
### Blocking
None.

### Non-blocking
1. When recognition finds no text, shall it say that the page may be in another language? Today an Arabic scan on the English page only gives "No text was found". My advice: yes.
2. In `pdf-to-text`, may a label also decide between letters that differ only in their dots? In a trial the Naskh page then had 142 to 144 of 148 words right instead of 75, but some vowel marks were lost. My advice: yes, after a look at all public pages.
3. Is it right that "Stop" keeps the pages that were read? My advice: yes.

## Rule conflicts or risks noticed
- No hard rule was touched. `ocr` and `pdf-to-word` have `stagingOnly`, and a public build with them is refused. Both addresses answer 404 on the public site.
- `pdf-to-text` turns some numbers of WHO round: the page shows ١٣٢٨,٩ and the text says «٩‚١٣٢٨», since WHO types the point as a low quotation mark. 445 numbers in our sample. Public, and older than this session.
- `pdf-to-text` still reads text twice that a file draws twice. The reader for Word has the correction.
- `repair-arabic` leaves mixed digits in some numbers on page 59 of WHO A76/4 («٥3٫5»).
- The sentence that a file is of the wrong type can stand below the visible part of the tool. Found by Lane D, not changed.
- The training of the digit reader was not run twice, so we do not know that it gives the same weights again.
- Lane B asked for 16 public PDFs with the name of a browser, to find more test pages. None was of use, and all are deleted.
- `spike-files\digits` holds 1.8 GB. The counts of the study need it.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes
- DECISIONS.md: yes
- CLAUDE.md: yes, the new tools, the rule for loading files and the new script
- docs/KEYWORDS.md: yes, both new tools

No branch other than `main` and no open pull request remains, on GitHub or on this computer.

## Suggested next session
- What the planning chat and the owner find in `ocr` and `pdf-to-word`, then both public
- Text recognition with the owner's scans, above all ٠ to ٩
- `pdf-to-text`: the numbers of WHO, text drawn twice, and lost letters beside large print
- The three questions above, as answered
- PDF to Excel can start: its tables are found now
