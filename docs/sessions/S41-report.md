# Session report: S41 long session, five lanes

- Date: 2026-12-30
- Branch: s41-0-word, s41-lane-c-reading, s41-lane-a-ocr, s41-lane-b-scan-to-word, s41-lane-d-excel, s41-lane-e-zip, s41-excel-stall, s41-report
- PR: [#135](https://github.com/RMK90/pdf-tools/pull/135), [#136](https://github.com/RMK90/pdf-tools/pull/136), [#137](https://github.com/RMK90/pdf-tools/pull/137), [#138](https://github.com/RMK90/pdf-tools/pull/138), [#139](https://github.com/RMK90/pdf-tools/pull/139), [#140](https://github.com/RMK90/pdf-tools/pull/140), [#141](https://github.com/RMK90/pdf-tools/pull/141) (all merged), and #142, which holds this report (merged)
- Commit range: 0ab9284..20e95e4, and the commit of the last pull request

## For your morning

**Public now**
- **PDF to Word**, in seven languages: https://www.unseenkit.com/en/pdf-to-word/
- **`pdf-to-text`** reads the numbers of WHO the right way round, text that a file draws twice only once, and letters that were lost at the end of words
- **`repair-arabic`** no longer mixes two kinds of digits in one number
- **Every tool** shows the sentence about a file of the wrong type where you can see it

**On staging, for the planning chat to try**

| Tool | English | Arabic |
| --- | --- | --- |
| Text recognition, corrected | [ocr-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/ocr-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-ممسوح-ضوئيا-الى-نص/) |
| Scanned PDF to Word | [scanned-pdf-to-word](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-word/scanned-pdf-to-word/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-word/تحويل-pdf-ممسوح-ضوئيا-الى-word/) |
| PDF to Excel | [pdf-to-excel](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-excel/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-excel/) |
| Create ZIP | [pdf-to-zip](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-zip/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-zip/) |
| Unzip | [unzip-files](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/unzip-files/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/فتح-ملف-zip/) |

Worth trying: a poor scan, a phone photo, a table without lines, and a ZIP that has to fit in one email. The titles of PDF to Excel in es, pt, fr, de and it wait for the planning chat.

**To do for you**
1. **Mark the lines of 13 scanned Arabic pages**: `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\ocr.html`. The picture stands beside the text that came out. One button marks the rest of a page as right.
2. **Open three ZIPs on a Mac, an iPhone, an Android phone and Windows 11**, if you have them: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\zip\s41`. The password is in `password.txt` there. Does each ask for it, and do the files come out?
3. **Open five files in Excel**: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\excel\s41`. In the first one the headings of some sheets stand over the wrong columns, which I know, see "Rule conflicts or risks noticed".
4. Still on your list: the three Arabic paragraphs (`arabic-check\index.html`), the truth for PDF to Word (`arabic-check\truth.html`), and scans of your own in `spike-files\ocr\owner`. That folder is still empty.

**Weekly run:** no new one. The last is that of 2026-12-28, red. Two of its three causes were corrected in S36, the third is a short stall in WebKit (S37).

**The session broke off at 05:48** on this computer, while the check of Lane D ran, and went on at 09:21. Nothing was lost. That check was run again from its beginning.

### Which program opens which ZIP password

You asked for this first. With sources: `docs/studies/zip-passwords.md`.

| Program | ZipCrypto (old, weak) | AES-256 (strong) | How we know |
| --- | --- | --- | --- |
| Windows 10 Explorer | opens | **does not open** | tried |
| Windows 11, 24H2 | not known: Microsoft says no, others say yes | does not open | read |
| macOS Finder | opens | not known, sources disagree | read |
| iPhone Files | opens | does not open | read, from sellers of apps |
| Android | not known | not known | no source to rely on |
| 7-Zip | opens | opens | tried |

So the tool starts with no password, offers "Strong" and says that Windows needs a program such as 7-Zip for it, and offers "Weak" and says that it can be cracked.

### Main numbers

| Part | Results |
| --- | --- |
| **0, Word** (`docs/tools/pdf-to-word.md`) | All 70 files opened in Word, 4,796 pages, without a message or a repair. Every Arabic paragraph keeps its direction |
| | Found by it and corrected: Word turned numbers with a slash round, 15/06/2026 into 2026/06/15 |
| | Lists with ١ ٢ ٣ show 1 2 3 in Word, with its usual setting |
| **C, reading** | Of 4,764 public pages 180 read differently: 55 for commas, 105 for thousands, 18 for doubled text, 2 for lost letters. None was found worse. Changed lines were checked by program and a sample beside the pictures |
| | A page that Chromium printed in Noto Naskh: 148 of 148 words, 75 before |
| | WHO A76/4: 190 numbers with mixed digits, now none, and no value changed |
| **A, text recognition** (`docs/tools/recognition.md`) | Latin words that came out as numbers, of 726 on made pages: clean 667 before and **0** now, poor 686 and **10** |
| | Numbers in 0 to 9 right, of 110: clean 80 before and 101 now, poor 79 and 103 |
| | **The price: on made photos 8.3% of the numbers are missing, 2.1% before** |
| **B, scans to Word** (`docs/tools/scan-to-word.md`) | On public pages drawn as scans: 24 wrong headings instead of 261, and 87 right ones instead of 161 |
| | Tables often become text: 7 of 24 stay tables on clean pages that are not Arabic, 3 of them with the right cells |
| **D, PDF to Excel** (`docs/tools/pdf-to-excel.md`) | 63 public files give 1,309 sheets with 86,396 numbers and dates. Of 60 numbers read by hand none was wrong |
| | Eight Arabic tables: 1,157 of 1,404 cells right, held against a truth that no person has checked |
| | About 11,100 cells such as `1,403` stay text, since nothing in their table says what the comma means. 10,700 of them are in one tax table |
| **E, ZIP** (`docs/tools/zip.md`, `docs/tools/unzip.md`) | Up to 1,000 files and 500 MB. Every ZIP is opened again by a second reader before you get it |
| | An email of 25 MB holds a ZIP of 18.2 MB, and the tool counts with that |

| Times on this computer, taken alone, one after another | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| Text recognition, 12 pages | 2.5 s | 2.8 s | 2.8 s |
| Scan to Word, 12 pages | 1.3 s | 1.7 s | 1.7 s |
| PDF to Excel, 100 MB | 2.6 s | 3.1 s | 3.3 s |
| PDF to Excel, whole pages of 2,000 | 16 s | 25 to 27 s | 21 s |
| ZIP with a strong password, 100 MB | 7.9 s | 14.3 s | 9.0 s |
| Unzip, 100 MB | 0.7 s | 0.7 s | 0.5 s |

**Found by these times and corrected:** PDF to Excel held up the page for about 300 ms in WebKit with 2,000 pages, in three runs of three. The budget is 100. The file was made of thousands of small pieces. Now it is 63 and 66 ms, and the work takes 21 instead of 27 seconds.

### What I saw myself on staging
- **Text recognition:** "Finance", "COVID-19", «،», «؛» and «؟» come out right in an Arabic scan. An Arabic scan on the English page now says that the pages may be in another language, and leads to the choice. The last word of the page, «نقص.», alone on its line, was left out.
- **Scans to Word:** two pages in under four seconds, in English and in Arabic. Headings, paragraphs, lists and two columns in their order. One item of the Arabic list became a paragraph.
- **PDF to Excel:** WHO A76/4 gives 14 sheets from the right. On page 59 I checked 98 sums: 96 add up, and the page itself prints the other two wrongly. The headings there stand over the wrong columns, see "Rule conflicts or risks noticed".
- **ZIP and unzip:** three files with Arabic names go in and come out whole. Another program opened the ZIP.
- **In every one of these trials** nothing was requested after the file was chosen.

### What was decided for you
- **A gap is better than a wrong number.** Where nobody can say what stands in an Arabic scan, the digits are left out.
- **A cell stays text when its number could mean two things.**
- **Poor scans get few headings.** Before, most of those named were wrong.
- **ZIP passwords take only the signs of an English keyboard.** 7-Zip did not open a ZIP whose password had "ä" or Arabic letters.
- **Files that cannot be freed of hidden data are named before anything is packed**, and the visitor chooses.
- **Pages for scans stand under PDF to Word**, as the pages for exact sizes do: `/en/pdf-to-word/scanned-pdf-to-word/`.
- **A search for "password" on the home page leads to Protect first**, not to ZIP. So the home page does not know "zip datei erstellen mit passwort" and "comprimere file zip con password" from your list. Both stand in the text of their pages, for search engines. The other phrases of your list find the tool. "create zip file to send via email" did not, and does since this pull request.
- **Two links are gone**, since a tool lists five related ones: `pdf-to-text` to `compress`, and `pdf-to-word` to `extract-pages`. On staging now, and on the public site with the next publication.

## Summary for owner
- **Public:** PDF to Word in seven languages, after all 70 test files opened in Word without a complaint. Text from Arabic PDFs is more right than before.
- **On staging:** better text recognition, scans to Word, PDF to Excel, and two tools for ZIP files.
- **Better:** English words in Arabic scans are read, and no longer turned into numbers.
- **Worse in one place:** on phone photos more numbers are missing than before.
- **A fault to know:** in a few tables PDF to Word and PDF to Excel put headings over the wrong columns. The figures are right. It comes first next time.
- **Known gaps:** few tables in scans survive, and a very short last word can be left out.
- **You:** 13 scanned pages to mark, three ZIPs to try on other devices, five Excel files to open.

## Completed
| Task | Evidence |
| --- | --- |
| 0.1 Word as a test tool | `scripts/word/open-in-word.ps1`, and `broken-files.ts`, whose four broken files it notices. The table is in `docs/tools/pdf-to-word.md` |
| 0.2 `pdf-to-word` public | #135. First-visit tests at 1280 and 390 px, the page check of D-177, smoke of the public site |
| A, the four faults, "no text found", the English sentence | #137. Golden case `text-layer-percent`, the made scan `arabic-latin`, unit and browser tests. Each tried again on staging |
| A, real scans | 13 public Arabic scans, 1965 to 1995 and of WHO, in `arabic-check\ocr.html`. List: `scripts/spikes/ocr/real-scans.txt` |
| B, scans to Word | #138. Seven pages, the choice on the plain page, golden files `word-read-*`, `e2e/scan-to-word.spec.ts`. The three first files opened in Word |
| C, reading | #136. Golden and unit tests, all public pages before and after, `e2e/skipped-file.spec.ts` for every tool |
| D, `pdf-to-excel` | #139, and #141 for its speed in WebKit. Writer, separate reader and check in `packages/pdf-core/src/xlsx/`, `e2e/pdf-to-excel.spec.ts` in seven languages |
| E, the study, `zip` and `unzip` | #140. `docs/studies/zip-passwords.md`, `e2e/zip.spec.ts`, `e2e/unzip.spec.ts` |
| Phase 2 | C, A, B, D, E merged in this order, staging after each. Phase 0 and Lane C published |

**What the real scans look like**, seen by us and counted by nobody: running text can be searched, even from 1965 and in two columns, with a letter or two wrong in many lines. Badly read are the old sign ٪, prices such as ٧٥ر٢, codes of WHO such as م ت ١٠١ ق ٦, stretched letters and letterheads.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Latin words on poor Arabic scans | One in seventy still comes out as a number, mostly two or three letters such as "vs" | With your marks on the real scans |
| Many «،» still come out as full stops | The small picture says nothing for sure | The same |
| A very short word alone on its line is left out («نقص.») | Found at the end, on a clean page. The engine gives no line for it, and did so before S41 | Next session: read the places again where print is left over |
| The files in Excel, ZIPs on other devices, a real phone | Excel was not among what I may open, the devices are not here | You |

## Test results
- Last weekly run: red, 2026-12-28, https://github.com/RMK90/pdf-tools/actions/runs/52287508920
- `pnpm push:checked`, unit and browser tests passed: #135 3,485 and 2,881; #136 3,512 and 2,961; #137 3,566 and 2,964; #138 3,615 and 3,001; #139 3,807 and 3,069; #140 3,864 and 3,176; #141 3,865 and 3,176. 0 failed and 8 skipped in each
- Lane C's first check stopped on one unit test that ran out of time while other lanes worked (`look-again.test.ts`). Alone it passed, 87 of 87, and so did the whole second run. The same test stopped the check of this report. Alone it takes 0.16 seconds. It held eight cases under one time limit, and is eight tests now, with the same assertions
- The check of this report stopped once: three phrases of the list for ZIP did not find the tool on the home page, see "What was decided for you"
- CI of #140 was red once: WebKit on Linux writes a space in the name of a download as "_". The tool offers the right name, so the test was corrected. It checks both names now
- CI of the pull requests, browser tests passed, 31 skipped in each: [#135](https://github.com/RMK90/pdf-tools/actions/runs/52635482442) 6,762; [#136](https://github.com/RMK90/pdf-tools/actions/runs/52647717531) 6,958; [#137](https://github.com/RMK90/pdf-tools/actions/runs/52655323895) 6,970; [#138](https://github.com/RMK90/pdf-tools/actions/runs/52657128533) 7,080; [#139](https://github.com/RMK90/pdf-tools/actions/runs/52687806805) 7,249; [#140](https://github.com/RMK90/pdf-tools/actions/runs/52693202871) 7,544; [#141](https://github.com/RMK90/pdf-tools/actions/runs/52700599861) 7,544
- Smoke, public site: [green](https://github.com/RMK90/pdf-tools/actions/runs/52654189450)
- Smoke, staging, green in each: [0 and C](https://github.com/RMK90/pdf-tools/actions/runs/52651302715), [A](https://github.com/RMK90/pdf-tools/actions/runs/52686950941), [B](https://github.com/RMK90/pdf-tools/actions/runs/52688508282), [D](https://github.com/RMK90/pdf-tools/actions/runs/52690834877), [E](https://github.com/RMK90/pdf-tools/actions/runs/52696228196), [E with the correction of D](https://github.com/RMK90/pdf-tools/actions/runs/52704093978)
- Benchmarks, alone on the computer: `bench:tools` for `ocr`, `pdf-to-word/scan`, `pdf-to-excel`, `zip` and `unzip`, `recognise.ts` and `bench:mobile`. All within budget, `pdf-to-excel` after its correction, in two runs. Those of `pdf-to-text`, `repair-arabic` and `pdf-to-word`, before the publication, were within budget while other lanes worked

## Dependencies added or changed
None. `fflate` has a new use, in `docs/THIRD_PARTY.md`.

## Decisions made this session
- D-205: Word may be opened by a script, under your conditions.
- D-206: `pdf-to-word` is public.
- D-207: what `ocr` does with digits that nobody confirms, sizes of languages, no text found.
- D-208: labels decide dots in `pdf-to-text`. Changes D-200.
- D-209: which digits decide in `repair-arabic`.
- D-210: how a scan becomes a Word file, and when a line is a heading.
- D-211: when a cell becomes a number.
- D-212: the kinds of ZIP passwords and their names.
- D-213: the size of an email, and files that cannot be freed of hidden data.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **`ocr` and scans to Word: public together?** The second needs the first in the same build. My advice: yes, after your marks.
2. **May the whole file decide what `1,234` means in PDF to Excel**, when its table does not? It would turn most of the 11,100 cells into numbers. My advice: yes, with the page named in the result.
3. **Shall the weak ZIP password stay if Windows 11 refuses it?** My advice: decide after your try. Without Windows 11 it helps few people.
4. **Is a meaningless Latin word better than a gap** where a number cannot be read? Today "NVGN" can stand there. My advice: a gap, as with numbers.

## Rule conflicts or risks noticed
- **PDF to Word, public, and PDF to Excel can put headings over the wrong columns.** Some files do not say that a heading spans several columns, and the reader then fills the row from its first column. In the public files this is so in 8 of 728 tagged tables, 4 of them in WHO A76/4. Upright labels in a table are left out, and the result does not say so. The figures are right. I found it on staging at the very end, by trying the tool on page 59 of that file. Not corrected, because it changes the reader of a public tool and needs all public pages before and after.
- No hard rule was touched. The four tools on staging have `stagingOnly`, and a public build with one of them, or with a word about reading scans, is refused.
- The Arabic counts rest partly on three paragraphs that you have not looked at again (WHA75, p1ar, pub-450).
- No native speaker has read the new texts in es, pt, fr, de and it, and nobody has read the Arabic ones.
- In PDF to Excel charts with grid lines are read as tables.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes, in #140
- DECISIONS.md: yes
- CLAUDE.md: yes, the tools on staging, the pages for scans, Word as a test tool and one script
- docs/KEYWORDS.md: yes, the new tools and what they never say

No branch other than `main` and no open pull request remains, on GitHub or on this computer.

## Suggested next session
- **First: headings over the wrong columns** in PDF to Word and PDF to Excel, and a word in the result when text of a table was left out
- What the planning chat and the owner find on staging, then the tools public as the owner says
- `ocr`: the short word alone on its line, numbers on photos, the marks on the 13 real scans
- PDF to Excel: whether the whole file may decide about `1,234`
- ZIP passwords after the try on other devices
- After that Persian, when the owner says so
