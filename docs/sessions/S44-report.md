# Session report: S44 long session, six lanes

- Date: 2026-12-31
- Branch: s44-batch1, s44-batch2, s44-strokes, s44-weekly, s44-weekly2, s44-report
- PR: [#150](https://github.com/RMK90/pdf-tools/pull/150), [#151](https://github.com/RMK90/pdf-tools/pull/151), [#152](https://github.com/RMK90/pdf-tools/pull/152), [#153](https://github.com/RMK90/pdf-tools/pull/153), [#154](https://github.com/RMK90/pdf-tools/pull/154) (all merged), and the one that holds this report
- Commit range: 2683d76..8c768d2, and the commit of the last pull request

## For your morning

**Two answers are needed**
1. **May what is on staging go to the public site?** My advice: yes, soon. Two faults meet people with Safari there today, both mended, merged and on staging:
   - **"Fill in a PDF form" often fails to open a form**: 15 of 24 openings in our test, large files most of all.
   - **"Sign a PDF" breaks off the second stroke** of a signature that is drawn with a mouse. Only the first stroke works.

   With them come form fields that stay in their place when the answer is Arabic, and "Save signature as a file". Both were found in WebKit, the engine of Safari, and not on a Mac or an iPhone. Your prompt allowed the publication of the first batch, and of "Edit PDF" under conditions, so I stopped there.
2. **May "Edit PDF" be public although a form of 200 MB takes 735 to 745 MB of memory?** Your limit was 729. Every other condition holds. My advice: yes.

**Public now**
- **PDF to Word**: 51 of 55 test files have as many pages as their PDF, 42 before. Form W-9 is whole: https://www.unseenkit.com/en/pdf-to-word/
- **OCR PDF** without the first stray line on the book page, and with the same counts as before on the real scans
- **The home page** without the tall empty area, in every language
- **The three sentences**, as you gave them. Four Spanish sentences around the first and the first line of the Italian page were adapted to them

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| "Edit PDF" with text, signature, pages and forms, one undo, one save | [edit-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/edit-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تعديل-ملف-pdf/) |
| Scanned PDF to Excel | [scan](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-excel/scanned-pdf-to-excel/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-excel/تحويل-pdf-ممسوح-ضوئيا-الى-excel/) |
| "Save signature as a file" | [sign](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/sign-pdf/) | - |

**To do for you**
1. **Look at three Word files** beside their PDFs, in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s44-d\after`: form W-9, the growth chart (`cj41c021`), and a book of the FAO.
2. **Look at changed text in a file**, pictures in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s44-c`: `cut-2`, `missing-1-word`, `missing-1-line`, `arabic-2`, `arabic-2-ours`. Then question 1 below.
3. **Have the texts of the editor read** in Arabic and in the five other languages. No native speaker has seen them.
4. **Still open from before:** the Arabic of the guide, a page of a book, the truth for the tables, a ZIP with a password on a Mac and on phones.

**Weekly run:** [green](https://github.com/RMK90/pdf-tools/actions/runs/52984903458), all 18 jobs. Its browser tests ran on the version that is on staging now. One half of the WebKit tests met the limit of 40 minutes, with all of them done and none failed, and was run again. Two earlier tries were not green:
- [The first](https://github.com/RMK90/pdf-tools/actions/runs/52962538600) found the broken signatures in WebKit. Three pages also hung on GitHub's computer, and their tests pass alone.
- [The second](https://github.com/RMK90/pdf-tools/actions/runs/52972753120) had every job green but the phone tests. These met the same limit twice, without a failed test, since GitHub's computers were a quarter slower.

From now on the phone tests go in two parts, and Firefox and WebKit in three.

### Main numbers

| Part | S43 | Now |
| --- | --- | --- |
| **Word, layout:** files with the same number of pages, 9 Arabic | 6 | 6 |
| The same, 46 others | 36 | 45 |
| Pages that look alike, 9 Arabic | 54 of 100 | 57 |
| The same, 46 others | 65 | 73 |
| **Tables in scans** (staging): found on real scans, of 42 | 9 | 31 |
| The same, with the right rows and columns | 2 | 20 |
| Wrong tables on real scans | 8 | 0 |
| Found on clean made scans, of 25 | 7 | 14 |
| **Editor** (staging): width of the page at 1280 px | 415 | 832 |
| Memory for 200 MB: text, signature, form, form made permanent | 729, -, -, - MB | 729, 526, 735, 745 |
| **Changing text** (study): words changed in the file's own font, of 540 | - | 86% |

The tables on real scans were counted by a model, and the rules were made while looking at the same pages. New scans will do worse.

## Summary for owner
- **Public:** Word files keep the number of pages of the PDF far more often, and the W-9 comes out whole.
- **Found on the way:** in Safari forms often don't open, and a drawn signature breaks off after the first stroke. Both are mended and wait for your yes.
- **On staging:** "Edit PDF" now adds text, signs, turns, moves and deletes pages and fills in forms, with one save.
- **On staging:** tables in scans become Excel when they have printed lines. Every number must still be checked, and the page says so.
- **Study:** words in a file can be changed, one line at a time. Nothing is built.
- **Not done:** four Word files still get more pages, and nothing was tried in LibreOffice.
- **You:** two answers above, some files and texts to look at.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, frame of the editor | #151. D-239, `docs/tools/edit-pdf.md`, "A new tab" |
| A, "Sign" and "Pages", and the saved signature | #151. D-240, D-242, `e2e/edit-pdf-sign-pages.spec.ts`, `e2e/signature-file.spec.ts` |
| B, "Form" | #151. D-241, `e2e/edit-pdf-form.spec.ts`. All tabs in one file: `e2e/edit-pdf-together.spec.ts` |
| The page of the editor in seven languages, with your titles | #151. `docs/KEYWORDS.md` |
| C, study of changing text | #151. `docs/studies/edit-text.md`. No page, no tool |
| D, layout of Word files | #150, public. D-248, `docs/tools/pdf-to-word.md` |
| E, tables in scans, and the page for scanned PDF to Excel | #151, staging. D-243, `docs/tools/scan-to-excel.md`, `e2e/scan-to-excel.spec.ts` |
| F, stray line, home page, three sentences | #150, public. D-244, D-245 |
| Every stroke of a signature in Safari, not in the prompt | #152. A test with `@cross` failed in WebKit before. The weekly run found it |
| Forms in Safari, not in the prompt | #151. D-249. A test failed before, and 24 of 24 openings work in WebKit since |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| "Edit PDF" public | Memory of forms 6 to 16 MB over the condition. The peak comes from how the engine writes a file, and could not be lowered | Your word, P-006 |
| #151 and #152 on the public site | The prompt does not name them | Your word |
| Word: FAO ca9692 6 pages too many, a scan of NASA 3, WIPO 450 2, FAO cb4474 1 | Charts read as tables, narrow cells, very dense tables | Next session |
| The two files with an extra page in LibreOffice | It is not on this computer, and `tracemonkey.pdf` is not among our public files | The planning chat, with the new version |
| Tables in scans without drawn lines | No better than before | After your look at staging |

## Test results
- Last weekly run: [green](https://github.com/RMK90/pdf-tools/actions/runs/52984903458), 2026-12-31, started by hand after #153, one job run twice
- `pnpm push:checked`, #150: unit 4,464 passed, 0 failed, browser tests 3,335 passed, 0 failed, 8 skipped
- `pnpm push:checked`, #151: unit 4,603 passed, 0 failed, browser tests 3,431 passed, 0 failed, 8 skipped
- `pnpm push:checked`, #152: unit 4,603 passed, 0 failed, browser tests 3,433 passed, 0 failed, 8 skipped
- `pnpm push:checked`, #153 and #154: unit 4,603 passed, 0 failed in each, no browser tests, since only the plan of the weekly run changed
- The first try of #151 was red on GitHub. With the wide letters of Linux the options of the editor took a third line, and a press on text pushed the page down, by 48 px in ordinary letters too. Both are mended. `docs/TESTING.md` says how to see those letters here
- CI of the pull requests: [#150](https://github.com/RMK90/pdf-tools/actions/runs/52948358935), browser tests 8,002 passed, 31 skipped; [#151](https://github.com/RMK90/pdf-tools/actions/runs/52959643814), 8,311 passed, 31 skipped; [#152](https://github.com/RMK90/pdf-tools/actions/runs/52970234335), 8,319 passed, 31 skipped
- Smoke, green in each: batch 1, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52953362482) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/52954560563); batch 2, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52963372913); #152, [staging](https://github.com/RMK90/pdf-tools/actions/runs/52973579852)
- Benchmarks, alone on the computer, all within the budgets: `bench:tools` for `pdf-to-word`, its page for scans and the four cases of the editor, `bench:pages`
- Word opened all files of the comparison without a message. `scripts/word/arabic.ts`: 501 of 521 words and 23 of 27 numbers, as before

## Dependencies added or changed
None.

## Decisions made this session
- D-238, D-246, D-247, and the main lines of D-239, D-241, D-242: yours, from the prompt.
- D-240: how things on a page follow its turns, and what a turn alone keeps.
- D-243: tables of scans by drawn lines, and in doubt no table.
- D-244, D-245: the stray line, and the home page in full width.
- D-248: what the layout of Word files does with rows, bars and pictures.
- D-249: a page of the engine is held open while its fields are used.

## Questions for owner
### Blocking
The two at the top: what is on staging public, and "Edit PDF" with it.

### Non-blocking
1. **Should changing text that is in a file become a step of the editor** (P-005)? My advice: yes, one line at a time, in the file's own font, with a plain refusal where that is not possible. Arabic only after a reader has seen 50 lines.
2. **Tables in scans:** public after the planning chat has tried them, or do you want a person's count first? My advice: the count first, since our numbers come from a model.

## Rule conflicts or risks noticed
- No hard rule was touched.
- The fault with forms was on the public site since the launch on 2026-12-24, and no test saw it, since the forms of our tests are small. The benchmarks of the editor open large ones in WebKit now, each week.
- The broken signatures were seen only by a test that runs in WebKit once a week. It was new in this session, and older tests did not look at the second stroke. The new one runs on every pull request.
- The editor needs about 730 MB for a file of 200 MB. That is too much for a phone.
- On a phone, fields with very small letters are hard to read in the editor. Text laid over a field that is not made permanent can be covered by it in the saved file.
- In the editor a signature takes about 180 KB in the saved file.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-238 to D-249, and P-005 and P-006
- CLAUDE.md: yes, the weekly run, the tabs of the editor, tables in scans, pages of the engine
- docs/KEYWORDS.md: yes

No branch other than `main` and no open pull request remains, on GitHub or on this computer. The worktrees are taken down. Of their folder `C:\Users\User\Documents\Projects\pdf-tools-s44` one file for each lane is left, which your open VS Code holds. Delete the folder once VS Code was closed.

## Suggested next session
- What is on staging public, and "Edit PDF" with it, by your answers
- What the planning chat finds in the editor and in tables of scans
- Changing text as a step of the editor, if you agree
- The four Word files with more pages, and a look in LibreOffice
- The guide on copied Arabic public, once its Arabic is read
