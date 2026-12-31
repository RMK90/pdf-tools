# Session report: S43 long session, six lanes

- Date: 2026-12-30 to 2026-12-31
- Branch: s43-0-public, s43-batch1, s43-batch2, s43-report
- PR: [#146](https://github.com/RMK90/pdf-tools/pull/146), [#147](https://github.com/RMK90/pdf-tools/pull/147), [#148](https://github.com/RMK90/pdf-tools/pull/148) (all merged), and the one that holds this report
- Commit range: 2875ceb..777dfda, and the commit of the last pull request

## For your morning

**Public now**
- **PDF to Word keeps the layout**, and that is chosen; "Text only" is the second choice: https://www.unseenkit.com/en/pdf-to-word/
- **OCR PDF**, in seven languages: https://www.unseenkit.com/en/ocr-pdf/
- **Scanned PDF to Word**, in seven languages: https://www.unseenkit.com/en/pdf-to-word/scanned-pdf-to-word/
- **Every text of the site, shorter and plainer**, in seven languages
- **PDF to ZIP** with one kind of password, and **Unzip**, which opens the ZIP inside a locked one by itself
- The icons, "Text only" with its corrections, and PDF to Text in half the time

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| The first frame of the editor: add text and move pages, one undo, one save | [edit-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/edit-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تعديل-ملف-pdf/) |
| The guide on copied Arabic | [guide](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/guides/why-arabic-copied-from-pdf-is-wrong/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/أدلة/لماذا-تظهر-الحروف-العربية-مقلوبة-عند-النسخ-من-pdf/) |

**To do for you**
1. **Compare eight Word files with their PDFs**: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\word\s43`. Then try your own files on the public site.
2. **Read the texts that changed**, before and after, English beside Arabic: `docs/texts-s43.md`. It is long. The names and summaries of the tools matter most.
3. **Read the Arabic of the guide.** It waits only for that.
4. **Still open from before:** a ZIP with a password on a Mac and on phones, a page of a book, and the truth for the tables.
5. **Answer the questions** under "Questions for owner".

**Weekly run:** [green](https://github.com/RMK90/pdf-tools/actions/runs/52872330938), every job, on what is public now. It had been red on 2026-12-28. A [first try](https://github.com/RMK90/pdf-tools/actions/runs/52858933074) in this session showed the benchmarks green and four tests red that were written too narrowly for Firefox and WebKit. None of them was a fault that visitors meet

### Main numbers

| Part | S42 | Now |
| --- | --- | --- |
| **Word, layout:** public files whose pages look alike, 9 Arabic | 32 of 100 | 54 |
| The same, 46 others | 61 | 65 |
| Files with the same number of pages, 9 Arabic | 4 | 6 |
| The same, 46 others | 33 | 36 |
| Two Arabic books of the FAO, pages too many | 26 and 34 | 6 and 13 |
| **`ocr`:** numbers right on 13 real scans, of 627 | 465 | 480 |
| Numbers that are not on the page | 85 | 67 |
| Percent signs right, of 18 | 10 | 16 |
| Decimal numbers right, of 73 | 52 | 59 |
| **`pdf-to-text`:** 2,000 pages in Chromium, Firefox, WebKit | 5.8, 8.6, 6.8 s | 2.6, 4.8, 2.6 s |
| **PDF to Word with the layout**, the same | 17.5, 25.8, 29.5 s | 13.7, 20.7, 16.3 s |

The truth for the scans was read by a model and not by a person.

## Summary for owner
- **Public:** PDF to Word now keeps the look of the page. Letters, tables and Arabic books come out much closer than before.
- **Public:** scans become searchable or a Word file. Numbers must still be checked: about three of four are right on real Arabic scans, and the tool says so.
- **Public:** the texts of the whole site are plainer. The weak ZIP password is gone.
- **On staging:** a first version of an editor, for adding text and moving pages in one place. It needs a name from you.
- **Not perfect in Word:** 13 of 55 test files get more pages than their PDF, and covers with blended colours come out plain.
- **Left out on purpose:** the warning about crowded pages. See question 2.
- **You:** Word files to compare, texts and a guide to read, five questions.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, "Text only", five languages, icons, sentence of the home page | #146, public |
| A, plain texts in seven languages | #147. Rules in `CLAUDE.md` and `docs/LANGUAGES.md`, every line in `docs/texts-s43.md`, summaries held by `apps/web/src/lib/plain-texts.test.ts` |
| B, `zip` and `unzip` | #147. D-229, D-230 |
| C, layout of Word files, public and chosen | #148. D-236, `docs/tools/pdf-to-word.md`, "How alike the pages are". Against S42 30 files are better by a point or more, and one is worse |
| C, the faults that the planning chat found | Drawings, logos and boxes to tick are pictures at their place. The made Arabic letter keeps its two pages. The footer follows the standard that LibreOffice reads |
| D, `ocr` and the pages for scans public | #147. D-231, D-232 |
| E, study and first frame of the editor | #148. D-235, `docs/studies/editor.md`, `docs/tools/edit-pdf.md`. On staging only |
| F, open faults | #147. Cause of the red weekly run (D-233), contents pages in order (D-234), `pdf-to-text` in half the time, one bullet per item and no black areas in "Text only" |
| Phase 2 | Two batches, each on staging and then public. The editor stays on staging |
| A look at both sites after the publication | Four files turned into Word on staging and then on the public site: the same bytes in both, Word opened all without a message, and nothing was asked of the network once a file was chosen. The page of the editor does not exist on the public site |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Crowded pages named before the button | At most 0.5% of the letters of those forms lie over another now. The best way to find such pages named 14, 10 of them wrongly, and missed 8 (D-237) | Your word, question 2 |
| Covers with blended colours (USGS 2020-3034) | Word knows no such blending | Known issue |
| Form W-9: "(Rev." runs into "March 2024", the black bars behind "Part I" and "Part II" are missing | Seen on staging at the end. All text is there and can be read | Next session |
| 13 of 55 files with more pages, 18 in S42 | Mostly one to four. The growth chart of the CDC now has a second page | Next session |
| A look in LibreOffice | It is not on this computer | The planning chat, with your letter |
| One long frame while a page is dragged in WebKit on GitHub, 459 to 773 ms | Not seen here in any run. A warning, not a failure | Known issue |

## Test results
- Last weekly run: [green, 2026-12-31](https://github.com/RMK90/pdf-tools/actions/runs/52872330938), started by hand after #148
- `pnpm push:checked`, #147: unit 4,354 passed, 0 failed, browser tests 3,271 passed, 0 failed, 8 skipped
- `pnpm push:checked`, #148: unit 4,429 passed, 0 failed, browser tests 3,328 passed, 0 failed, 8 skipped
- The first try of #148 was red on GitHub: with a wide font, as Linux has one, the options of the editor were 39 px too tall. The second was stopped here, since the page to work on had become too narrow. Both are corrected, and a test uses a wide font now
- CI of the pull requests: [#147](https://github.com/RMK90/pdf-tools/actions/runs/52853162660), browser tests 7,824 passed, 31 skipped; [#148](https://github.com/RMK90/pdf-tools/actions/runs/52869998352), 7,988 passed, 31 skipped
- Smoke, green in each: phase 0, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52788612924) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/52790262510); batch 1, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52857217656) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/52858460158); batch 2, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52873112607) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/52874415157)
- Benchmarks, alone on the computer, all within the budgets: `bench:tools` for `zip`, `unzip`, `ocr`, `pdf-to-text`, `pdf-to-word`, its pages for scans and `edit-pdf`, `bench:pages`, `recognise.ts`
- Word opened 60 of our files without a message. `scripts/word/arabic.ts`: 501 of 521 words and 23 of 27 numbers, as before

## Dependencies added or changed
None.

## Decisions made this session
- D-229, D-230, D-231, D-236: yours, from the prompt.
- D-232: how `ocr` treats stray marks, numbers far too wide and pale print. The price: 9 of 224 pictures lose one or two words.
- D-233: how `bench:pages` judges a slow computer.
- D-234: tags that cut the lines of a page in pieces give way to the places of the letters.
- D-235: the editor is made of the two tools that exist, not a third copy.
- D-237: crowded pages are not named. For you to confirm.
- The tolerance of the photo sizes is 15 steps of quality, 12 before: one step of the search is worth that much, and WebKit stops a step earlier.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **What is the editor called?** On staging it is "Edit PDF". That is what people search for, but many of them want to change words that are already there, which it can't do. The honest name for now is "Add text and move pages". My advice: that name if you want it public soon, or "Edit PDF" once signatures, turning and forms are in it too.
2. **Is it right to leave out the warning about crowded pages** (D-237)? You had asked for it. My advice: yes. It would name more good pages than bad ones.
3. **"OCR PDF"** is now the name of that tool on the site, chosen in this session. Right for you?
4. **Are these sentences natural?** The lanes were unsure of them. Spanish "Llenar la medida", Portuguese "O arquivo fica com a cara do meu PDF?", Italian "Trasforma PDF in immagine JPG o PNG".
5. **A page of a book and the truth for the tables:** all our numbers for scans still rest on what a model read.

## Rule conflicts or risks noticed
- No hard rule was touched. A public build that holds the editor, or a sentence of a tool that is not public, is refused.
- PDF to Word with the layout was tried in Word alone. LibreOffice, Google Docs and Pages were not.
- The editor needs 729 MB of memory for a file of 200 MB. That is within the budget on a computer, and too much for a phone.
- The weekly run is the only one with every test in Firefox and WebKit, and had not run since 2026-12-28. So four tests written since then, which could not pass there, were seen only now. My advice: start it by hand at the end of every session that adds tests.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-229 to D-237
- CLAUDE.md: yes, plain texts, the layout of Word files, the editor
- docs/KEYWORDS.md: yes

No branch other than `main` and no open pull request remains, on GitHub or on this computer. The worktrees are taken down. Of their folder `C:\Users\User\Documents\Projects\pdf-tools-s43` one file for each lane is left, which your open VS Code holds. Delete the folder once VS Code was closed.

## Suggested next session
- What the planning chat finds in the public layout of Word files, and in the texts
- The next step of the editor from `docs/studies/editor.md`, once it has a name
- Files that get more pages in Word: narrow columns and charts
- The guide on copied Arabic public, once its Arabic is read
- After that Persian, when the owner says so
