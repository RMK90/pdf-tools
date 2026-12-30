# Session report: S42 long session, eight lanes

- Date: 2026-12-30
- Branch: s42-tables-zip, s42-layout-ocr-icons, s42-report
- PR: [#143](https://github.com/RMK90/pdf-tools/pull/143), [#144](https://github.com/RMK90/pdf-tools/pull/144) (both merged), and the one that holds this report
- Commit range: ec9671f..3a0e7e0, and the commit of the last pull request

## For your morning

**Public now**
- **PDF to Excel**, in seven languages: https://www.unseenkit.com/en/pdf-to-excel/
- **PDF to ZIP**, in seven languages: https://www.unseenkit.com/en/pdf-to-zip/
- **Unzip**, in English and Arabic: https://www.unseenkit.com/en/unzip-files/
- **PDF to Word** with corrected tables: totals, headings over several columns, upright labels

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| PDF to Word that keeps the layout | [pdf-to-word](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-word/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-word/) |
| Text recognition, corrected | [ocr-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/ocr-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-ممسوح-ضوئيا-الى-نص/) |
| Scanned PDF to Word | [scanned-pdf-to-word](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-word/scanned-pdf-to-word/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-word/تحويل-pdf-ممسوح-ضوئيا-الى-word/) |
| All 37 icons, large and small | [tool-icons](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/tool-icons/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/tool-icons/) |
| The guide on copied Arabic | [guide](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/guides/why-arabic-copied-from-pdf-is-wrong/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/أدلة/لماذا-تظهر-الحروف-العربية-مقلوبة-عند-النسخ-من-pdf/) |

**To do for you**
1. **Compare six Word files with their PDFs**: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\word\s42`. Then try your own files on staging, above all the table of benefits, an Arabic book and a form.
2. **Open two ZIPs with hidden names** in Explorer, 7-Zip, on a Mac and on a phone: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\zip\s42`, made by the public site. The password is in `password.txt`. The three ZIPs of S41 on other devices are still open too.
3. **Open four new files in Excel**: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\excel\s42`. The five that you opened were made before the corrections.
4. **Read the Arabic of the guide.**
5. **Answer the questions** under "Questions for owner".

**Weekly run:** no new one. The last is that of 2026-12-28, [red](https://github.com/RMK90/pdf-tools/actions/runs/52287508920). What is open there is a stall of 321 ms in WebKit, known since S36.

### Main numbers

| Part | Before | Now |
| --- | --- | --- |
| **Word, layout:** public files whose pages look alike, 9 Arabic | 16 of 100 | 32 |
| The same, 46 others | 14 | 61 |
| Words on the right page, Arabic | 21% | 49% |
| The same, others | 31% | 82% |
| Files with the same number of pages, of 55 | 3 | 37 |
| **Excel:** numbers and dates in the public files | 86,396 | 97,430 |
| Cells with a digit that stay text | 23,489 | 12,520 |
| Cells right in eight Arabic tables, of 1,404 | 1,157 | 1,188 |
| **`ocr`:** words right on seven pages of old books, of 1,911 | 1,002 | 1,349 |
| Numbers right on 13 real scans, of 627 | 430 | 465 |
| Percent signs right, of 18 | 1 | 10 |
| Decimal numbers right, of 73 | 28 | 52 |
| «،» right, of 170 | 49 | 116 |
| **Five languages:** words wrongly parted or joined in Word, 54 documents | 377 | 144 |
| Hyphens lost in text, Spanish | 1,360 | 30 |
| **Copied Arabic, words right:** Chrome, before and after `repair-arabic` | 62% | 91% |

"Before" for the layout is how "Text only" does it, held against Word's own pages. The truth for the scans and for the Arabic tables was read by a model and not by a person.

## Summary for owner
- **Public:** PDF to Excel, PDF to ZIP and Unzip, with the faults that you and the planning chat found corrected.
- **On staging:** PDF to Word can keep the look of the page. Simple letters and tables come out very close. Forms, drawings and long Arabic books do not yet.
- **Better:** text recognition on old Arabic books and on percent signs. Percent signs are still wrong in nearly half the cases.
- **New look on staging:** every tool has its own icon.
- **A fault to know, public until the next publication:** in "Text only" some pictures come with a black ground, and some lists with two bullets.
- **A wrong sentence, public:** the home page says "Every tool, in every language". Two tools have only English and Arabic.
- **You:** files to compare in Word, Excel and ZIP, a guide to read, seven questions.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, the yardstick | `scripts/word/layout.ts`: Word prints each file, and page is held against page |
| A, tables and Excel | #143. `docs/tools/pdf-to-excel.md`, D-214 to D-216. The check counts rows and cells and names 39 of 4,764 pages, about five of them without reason |
| B and C, layout for Word | #144. `packages/pdf-core/src/docx/layout/`, `docs/tools/pdf-to-word.md`, "How alike the pages are", D-219 to D-221 |
| D, `ocr` on real scans | #144. `docs/tools/recognition.md`, D-223, D-224 |
| E, five languages | #144. 54 public documents, `docs/studies/five-languages.md`, D-225 |
| F, icons | #144. `docs/design/icons.md`, `e2e/tool-icons.spec.ts`, D-222. Compress to size, Bates numbers and PDF to text differ from your table |
| G, ZIP | #143. Several ZIPs for email, scans keep 120 pixels per inch, "Hide the names too", D-217, D-218. The sentence beside the password was left out, as you said |
| H, counts and guide | The counts of S40 stand after your nine paragraphs. Guide `arabic-text`, D-226 |
| Phase 2 | Two batches. Batch 1 on staging, then public. Batch 2 on staging only |
| A look at both sites after the publication | Two Word files, one book page, the icons and the guide on staging. Two ZIPs with hidden names on the public site, opened by another reader: no name in their bytes |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Layout: drawings made of lines, tick boxes, logos | They are missing in the Word file | Next session |
| Layout: crowded forms | Texts lie over each other (1040, I-9, 10-10EZ) | Say so in the result, or offer "Text only" there |
| Layout: 18 of 55 files get more pages | Mostly one to four. Two Arabic books get 26 and 34 more | Next session |
| `ocr`: no page worse than the engine alone | Missed by one word on one page, 213 against 214 | Leave it |
| `ocr`: stray signs between lines with vowel marks | Seen again on staging. The tool says that such a page was hard to read | Next session |
| `ocr`: pale grey print, phone photos of real papers | Not looked into, no photos here | With your photos |
| Name of the first column on 15 pages of one file of Jordan, upright regions on five pages of FAO | No rule found that harms nothing else. The check names them | Known issue |
| ZIP with hidden names on other systems | The devices are not here | You |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920
- `pnpm push:checked`, #143: unit 3,957 passed, 0 failed, browser tests 3,206 passed, 0 failed, 8 skipped
- `pnpm push:checked`, #144: unit 4,228 passed, 0 failed, browser tests 3,262 passed, 0 failed, 8 skipped. The run before it stopped on one test, whose list of pages did not know the page of icons
- CI of the pull requests: [#143](https://github.com/RMK90/pdf-tools/actions/runs/52760348651), browser tests 7,654 passed, 31 skipped; [#144](https://github.com/RMK90/pdf-tools/actions/runs/52771723263), 7,795 passed, 31 skipped
- Smoke, green in each: staging [batch 1](https://github.com/RMK90/pdf-tools/actions/runs/52764639316) and [batch 2](https://github.com/RMK90/pdf-tools/actions/runs/52776203455), [public site](https://github.com/RMK90/pdf-tools/actions/runs/52766627745)
- The first try to publish was refused before anything was uploaded: two unit tests ran 0.09 and 0.01 seconds over their limit while Word worked beside them. With nothing beside them all passed
- One unit test of ours took up to its whole time limit, since it chose the same sample again for every page (`live-sample.test.ts`). It chooses once now, 0.04 seconds instead of 3.7
- Benchmarks, alone on the computer, all within the budgets: `bench:tools` for `zip`, `unzip`, `pdf-to-excel`, `pdf-to-word`, `pdf-to-text` and `ocr`, `bench:pages --paint`, `recognise.ts`

| Times on this computer | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| PDF to Word with the layout, 2,000 pages | 17.5 s | 25.8 s | 29.5 s |
| PDF to Word, text only (S40) | 9.9 s | 15.8 s | 12.6 s |
| PDF to Excel, 2,000 pages | 20.2 s | 30.6 s | 24.0 s |
| ZIP of 100 MB, strong password and hidden names | 8.4 s | 16.1 s | 10.4 s |
| `ocr`, 12 pages | 2.7 s | 3.2 s | 3.2 s |

## Dependencies added or changed
None.

## Decisions made this session
- D-214, D-215, D-217 to D-219, D-222, D-224: yours, from the prompt and its additions.
- D-216: the check of Word and Excel files counts rows and cells, names pages and never refuses a file.
- D-220: with the layout, places decide where the tags of a file say something else.
- D-221: faults that the layout showed are corrected for "Text only" too.
- D-223: the unseen text of `ocr` has no vowel marks, the text to copy keeps them.
- D-225: the words of the whole file decide whether a hyphen at the end of a line stays.
- D-226: each guide has its own line on the page of its tool.
- `eslint` works with two threads, since it ran out of memory with one.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **May "Text only" with its corrections, the icons and the corrections for five languages go public next**, without waiting for the layout? My advice: yes, soon, because of the black grounds.
2. **May the home page say something true** in place of "Every tool, in every language"? My advice: "Every tool in English and Arabic, nearly all in five more languages."
3. **`ocr` and the pages for scans:** public, once the planning chat has tried them again? Numbers must be checked by the reader, and the tool says so.
4. **Shall Unzip open the ZIP inside by itself** when the names were hidden? My advice: yes, next session. Today it takes two steps.
5. **"Crop a photo to passport size" has the icon of "Crop an image"**, since it is a page of that tool. My advice: leave it.
6. **Unseen text without vowel marks** in `ocr` (D-223): right for you? My advice: keep it.
7. **Can a person check** one page of a book, one of a gazette, and `scripts/spikes/word/tables/truth.json`? All our numbers for scans and Arabic tables rest on what a model read.

## Rule conflicts or risks noticed
- No hard rule was touched. The layout, `ocr`, the pages for scans and the page of icons are refused in a public build.
- **"Every tool, in every language" is not true on the public site**, since `repair-arabic` (S39) and now `unzip` have two languages. I noticed it only after the publication and did not change it.
- The rules for the five languages were made and counted on the same files, so new files may do worse. "carrying ou t" in the UN Charter reads worse than before.
- PDF to Word was tried in Word alone. LibreOffice, Google Docs and Pages were not tried with the layout.
- `pdf-to-text` takes 6 to 9 seconds for 2,000 pages, 3 to 4 in S38. That came with the rules of S39 to S41. It is within the budget.
- The contents page of the USCIS guide in Arabic is out of order in the Word file, because its tags are. Public too.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-214 to D-226
- CLAUDE.md: yes, icons, waiting options, the layout of Word files, `languages.ts`
- docs/KEYWORDS.md: yes

No branch other than `main` and no open pull request remains, on GitHub or on this computer.

## Suggested next session
- Publish the corrections of "Text only", the five languages, and the icons and guide as you say, with a true sentence on the home page
- What the planning chat finds in the layout, then drawings made of lines, crowded forms and Arabic books that get more pages
- `ocr` and the pages for scans public together, after stray signs between vowelled lines
- Unzip opens the ZIP inside by itself
- After that Persian, when the owner says so
