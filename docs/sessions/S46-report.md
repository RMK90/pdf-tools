# Session report: S46 long session, eight lanes

- Date: 2027-01-01 to 2027-01-02
- Branch: s46-p, s46-batch1, s46-unsteady, s46-batch2, s46-weekly, s46-steady, s46-report
- PR: [#163](https://github.com/RMK90/pdf-tools/pull/163), [#164](https://github.com/RMK90/pdf-tools/pull/164), [#165](https://github.com/RMK90/pdf-tools/pull/165), [#166](https://github.com/RMK90/pdf-tools/pull/166), [#167](https://github.com/RMK90/pdf-tools/pull/167), [#168](https://github.com/RMK90/pdf-tools/pull/168) (all merged), and the one that holds this report
- Commit range: 07421218..b1e9d859, and the commit of the last pull request

## For your morning

**First, four faults on the public site.** The first three are in "Fill in PDF form". The study of forms found them, and they are not mended, since that was not in the prompt. My advice: mend them first in the next session.
1. **What is typed into a password field is saved in readable letters.** The screen shows dots, the saved file shows the word.
2. The chosen entry of a drop-down list in Latin letters is stored but not seen on the page.
3. After an Arabic answer or a choice in a list, the frame and the background of that field are gone.
4. **In Chrome, a very large result that goes straight on to "Compress PDF" ends with "Something went wrong".** With merged files it worked up to 290 MB and failed at 380 and 480 MB. Files chosen from the computer are not concerned. It is mended on staging, and goes public after the planning chat has tried staging, as you decided (question 4).

**Public now**
- The two mends for "Sign PDF" (your answer 1).
- The HTML of a tool page no longer says that the tool failed to load. A reader without scripts finds no such words on any tool page.
- "2026-17" keeps its order where an Arabic line breaks, in "Add text" and every tool that writes on pages.
- "OCR PDF": a noisy page can no longer hold it for half an hour. Pages that are only noise are named. The four public pages that hung are read in 8 to 11 seconds.
- "OCR PDF" in Safari's engine: the page no longer crashes when work is cancelled and begun again (14 of 88 tries before, 0 of 120 after).

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| "Edit PDF": select words for the small bar (highlight, underline, strike through, note, copy); marks that a file already has; the list "Comments"; "More options" beside the save; "Crop" in "Pages"; a line with a letter that its font lacks | [edit-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/edit-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تعديل-ملف-pdf/) |
| Scanned PDF to Excel: a head row Q1 to Q4, "15 Jan 2026" as a date, a word about a second language | [scan](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-excel/scanned-pdf-to-excel/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-excel/تحويل-pdf-ممسوح-ضوئيا-الى-excel/) |

Please try `tracemonkey.pdf` again: a line that could not be selected was selected here every time, except when pulling began before its words were read. That is mended, and it is the likely cause, not a proven one.

**To do for you**
1. **Ten changed lines:** open `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s46-c\index.html`. Are the least similar fonts still near enough?
2. **On a real iPhone:** "Draw", then "Note", then a tap on the page. Does the keyboard come up at once? And is the small bar for words in the way of the phone's own menu?
3. **Still open from S45:** count the tables in `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\tables.html`. No file with your marks was there.
4. **Have the new texts read** in Arabic and the five other languages. No native speaker has seen them.

### Printing, your answer 2
- **Can `allow-modals` be given to the editor's page alone?** It can be written there alone, but it does not stay there: "Continue with" carries the same frame on to the next tool.
- **What does it open?** `print`, `alert`, `confirm`, `prompt` and the question before leaving a page. No window, no access to files, no way to send anything.
- **Is there a way without it?** Yes. The page around the tool can print itself while it shows the tool alone. Chrome printed 300 sheets right; Firefox printed 255 right and 45 empty. The page around gets no document, but it must know the number of sheets. My advice: leave the sandbox as it is, and offer "Print this page" that way if you want it, after a try in a real Safari. `docs/studies/printing.md`

### Main numbers

| Part | S45 | Now |
| --- | --- | --- |
| **Changing a line** (staging): 120 changes in short letters and invoices that went through, files set in Noto Sans, Calibri, Georgia or Segoe UI | 64 | 120 |
| The same in Arial and Times New Roman, in the font of the file alone and now | 62 | 118 |
| In Verdana, Courier New, Garamond, also so | 58, 56, 62 | 100, 72, 64 |
| 2,923 changes in 110 public files | 92% | 93% |
| Finished files that were not as promised | 0 | 0 |
| **Marks of other programs** (staging): 597 marks in 106 public files, right | - | 482. Of the others 113 can't be seen on their page, and 2 are slightly off |
| Faults after removing all marks, or changing all | - | 0 |
| **Editor,** memory for 200 MB, limit 760 | up to 754 MB | up to 754 MB. Marks 729, a font of ours 736, all options at the save 631 |
| **"Compress PDF"** (staging), memory for 200 MB | 1,247 MB | 429 MB |
| **Noisy pages in "OCR PDF":** pages that held it for minutes without an end | 4 | 0 of 637 |
| **Form fields found** by the study, on forms that its rules had not seen | - | 294 of 380, and 28 wrong |

The files of the 120 changes are set in Noto Sans, which is one of our own fonts, so 120 flatters. The other fonts say more. Still refused: Cambria, Garamond, the usual style of Courier New, bold Verdana.

### In Acrobat

Fifteen files, at least one from each part of the editor, opened read-only. Nothing was saved.
- **Opened without a message of repair:** all 14 that open without a password. The fifteenth asked for its password, as it should; none was typed, so its pages were not seen.
- **Marks:** each mark that was clicked was chosen at once, and can be changed.
- **Changed lines** look like their neighbours, also the one in a font of ours.
- **Forms of the study:** the sums come out right (139.48), as in Chrome, Edge and Firefox.
- **The network:** in the first trials a click of our script met a link in a test file, and Acrobat asked twice to connect to example.com. Both were cancelled and nothing was allowed. The script no longer clicks on pages with links.
- The names of the test files may stand in its list of recent files.

### Checks: how much they cost

| | S44 | S45 | S46 |
| --- | --- | --- | --- |
| Full runs on GitHub for pull requests | 7 | 8 | 4 |
| Of these, red at first | 1 | 4 | 0 |
| Repeated for one test alone | 0 | 2 | 0 |
| Minutes that GitHub's checks took | about 142 | about 213 | 100 |

The 100 minutes hold three runs on Linux before the pull requests, 30 minutes together. One of them was red: it found a fault before the pull request was opened.

| From the first push to a green run | Minutes |
| --- | --- |
| Lane P, [#163](https://github.com/RMK90/pdf-tools/pull/163) | 13 |
| Batch 1, [#164](https://github.com/RMK90/pdf-tools/pull/164) | 22 |
| Batch 2, [#166](https://github.com/RMK90/pdf-tools/pull/166) | 56, with one fault mended on the way |
| What the weekly run found, [#167](https://github.com/RMK90/pdf-tools/pull/167) | 14 |

- **The checks before a push were red three times on this computer,** and nothing was pushed then: a recorded page in batch 1, two faults of tests in batch 2, and one test in #167 that I had changed and not run first. These times are not in the table.
- [#168](https://github.com/RMK90/pdf-tools/pull/168) changed one test. It ran a part of the browser tests, and is not counted as a full run above, but it took 15 minutes, as long as one.
- **No check was made weaker.**
- The new guard did its work on the first evening: it held batch 1 back until the cause of an unsteady test was named.

## Summary for owner
- **Public:** the mends for "Sign PDF", pages that no longer say that they failed to load, numbers in Arabic lines, and noisy scans in "OCR PDF".
- **On staging:** "Edit PDF" marks words, changes the marks of other programs, crops, and can lock, shrink or clean the file when it is saved. In letters and invoices, far more lines can be changed: in files set in Arial or Times New Roman 118 of 120, before 62.
- **Not done:** printing, as you said. Arabic text in a file still can't be changed.
- **Checks:** half as many full runs on GitHub as in S45, and none was red at first.
- **You:** three faults of "Fill in PDF form" to decide on, ten changed lines to look at, and the questions below. The weekly run stays red in one known test until the next publication, as you decided.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, the two mends for "Sign PDF" | Public from 07421218, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53128323318) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53129213535) green |
| P, checks, second part | [#163](https://github.com/RMK90/pdf-tools/pull/163). D-269 to D-271, `docs/TESTING.md`, `scripts/lanes/` |
| F, public: words of failure, numbers in Arabic lines, noisy pages | [#164](https://github.com/RMK90/pdf-tools/pull/164). D-272 to D-274, `e2e/mixed-lines.spec.ts`, `failure-words.test.ts`, 91,707 cases of Unicode |
| A, what the planning chat found, nine points, and Acrobat | [#166](https://github.com/RMK90/pdf-tools/pull/166), staging. `docs/tools/edit-pdf.md`, "In another viewer" |
| B, marks along words, marks of a file, "Comments" | [#166](https://github.com/RMK90/pdf-tools/pull/166), staging. D-275, `docs/tools/edit-pdf-marks.md`, `e2e/edit-pdf-marks.spec.ts` |
| C, a font of ours where a letter is missing | [#166](https://github.com/RMK90/pdf-tools/pull/166), staging. D-277, `docs/tools/edit-pdf-line.md`, `e2e/edit-pdf-own-font.spec.ts` |
| D, more options at the save, and cropping | [#166](https://github.com/RMK90/pdf-tools/pull/166), staging. D-276, `docs/tools/edit-pdf-finish.md`, `e2e/edit-pdf-finish.spec.ts` |
| F, scanned PDF to Excel | [#166](https://github.com/RMK90/pdf-tools/pull/166), staging. D-278, `docs/tools/scan-to-excel.md` |
| E, study of building forms | `docs/studies/forms.md` |
| Weekly run, and what it found | [#167](https://github.com/RMK90/pdf-tools/pull/167), on staging. `packages/pdf-core/src/blob-source.ts` and its test |
| G, studies of images in a file and of printing | `docs/studies/edit-images.md`, `docs/studies/printing.md` |
| `ROADMAP.md` as it is now | D-264. What became of every item of the old phases stands in it |

### What the studies say
- **Building forms** works in the browser without a new library. Sums count right in Chrome, Edge, Firefox and Acrobat, but not in our own "Fill in PDF form" and not in Safari's engine. Arabic answers are not drawn rightly by every program.
- **Images of a file:** removing, moving and resizing work. 59 of 110 public files have images to point at. Taken off a page, an image stays in the file until the file is cleaned; then it was gone in 144 of 145, and our search finds the last. Moving failed for 7 of 165 and resizing for 3, and the tool can know that before. My advice: remove first, then move and resize, then replace.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| B: "moved" for highlights, underlines and strike-throughs | They belong to their words. Beside them they would be a fault | Question 2 |
| B: marks made larger or smaller | Not built | With what the planning chat finds |
| C: fonts like Cambria, Garamond and Courier New | No free font is near enough | Leave refused |
| F: your marks on the tables, and tables without lines | No file with marks was there | After your count |
| F: "März" in a table that is read as English | The tool only says that German is missing | Leave it |
| The three faults of "Fill in PDF form" | Outside of the prompt | Question 1 |
| The mend for large results in "Compress PDF", on the public site | Only batch 1 was to be public | After the planning chat has tried staging, as you decided |

## Test results
- Last weekly run: [red](https://github.com/RMK90/pdf-tools/actions/runs/53198210851) in one test, and it stays red until the next publication, as you decided on 2 January. All benchmarks and all browser tests are green, and 1,008 of 1,009 live checks. The one is a test of this session that looks for files which the live checks do not have. It is corrected on `main`, but the live checks use the tests of the version that is public. The corrected test passed against the public site from this computer. The run before it was [red](https://github.com/RMK90/pdf-tools/actions/runs/53184664179) in this test and in a benchmark, which had found the fault in "Compress PDF"
- `pnpm push:checked`, unit and browser tests, none failed in the run that pushed:
  - #163: 5,147 and 3,595, 8 skipped
  - #164: 5,166 and 3,601, 8 skipped
  - #166: 5,351 and 3,672, 8 skipped. After the last mend its pass was green again
  - #167: 5,353, and 643 browser tests that had not passed before with the same files, 8 skipped
  - #168: 5,353, and the 951 browser tests that the change called for, 2 skipped
- On Linux before the pull request: batch 1 [green](https://github.com/RMK90/pdf-tools/actions/runs/53162523834), batch 2 [red](https://github.com/RMK90/pdf-tools/actions/runs/53177655798), then [green](https://github.com/RMK90/pdf-tools/actions/runs/53181597981)
- CI of the pull requests, all green at first: [#163](https://github.com/RMK90/pdf-tools/actions/runs/53149056280), [#164](https://github.com/RMK90/pdf-tools/actions/runs/53163647143), [#166](https://github.com/RMK90/pdf-tools/actions/runs/53182870289), [#167](https://github.com/RMK90/pdf-tools/actions/runs/53196515560), [#168](https://github.com/RMK90/pdf-tools/actions/runs/53203407032). #165 changed a list and ran no browser tests
- Smoke: batch 1, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53167366237) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53170157659); batch 2, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53185437799); #167, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53198936584)
- Benchmarks, alone on the computer: `bench`, `bench:pages`, `bench:compress`, text recognition, and `bench:tools` for the editor, "PDF to text", "PDF to Excel" and "inspect" are within the budgets. Two cases were not at first:
  - "Fit in one email" failed for 100 MB in Chromium. That is the fault of #167. It now takes 19 to 21 seconds in the three browsers
  - Marks in Chromium at 100 MB stood still for 102 ms once, where 100 are allowed, and for 21 at the repeat
- While somebody types in a line, each letter is answered in under half a second in all 83 public files that were timed, and in under one second the first time a font of ours is needed
- The guard for noise takes 25 ms for a page in the middle and 117 at most. 37 noisy pages took 4 seconds in the middle and 11 at most
- Text recognition is as fast as before: 0.27 seconds a page, before 0.26

### Unsteady tests
| Test | In | Times in S46 | Before | Cause |
| --- | --- | --- | --- | --- |
| `edit-pdf-finish`, what somebody has drawn stays when hidden data goes | mobile | 1 | 0 | the test pressed a button that was just going. Mended |
| `scan-to-word` in Italian, the choice and the languages fit above the field | chromium | 1 | 0 | most likely the tool: a click on "reads scans" in its first moment was lost. A test proves the fault, but the trace of that run is gone. Mended on staging |
| `first-window`, "Sanitize PDF" on a phone | webkit | 1 | 0 | the test measured a line that the report was just replacing. Its trace shows it. Mended in #168 |

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| Carlito | `@expo-google-fonts/carlito` 0.4.1 | OFL-1.1 | `docs/THIRD_PARTY.md` | Similar to Calibri. Cut to 555 letters and renamed "Even Line Sans", as its licence asks. On staging only |
| Gelasio | `@expo-google-fonts/gelasio` 0.4.1 | OFL-1.1 | `docs/THIRD_PARTY.md` | Similar to Georgia. The same, "Even Line Serif" |

## Decisions made this session
- D-264 to D-268: yours, from the answers and the addition.
- D-269, D-270, D-274: yours, with details chosen here.
- D-271 to D-273: engines in `ocr`, noisy pages, lines that mix Arabic with numbers.
- D-275 to D-279: marks, the order of a save, fonts of ours, dates in Excel, raised signs.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **Mend the three faults of "Fill in PDF form" first** in the next session? My advice: yes, above all the password.
2. **Should highlights be movable after all?** My advice: no. Removing one and marking other words takes two presses.
3. **"2026-17" in the middle of an Arabic line** is seen as "17-2026" by the rule of Unicode, in our file as in every browser. Keeping the order would need unseen signs in what people type. My advice: leave it.
4. **Decided by you on 2 January:** what batch 2 and #167 change in public tools goes public once the planning chat has tried staging. That is less memory in "Compress PDF" and large results in it, raised signs in "PDF to text", dates in "PDF to Excel", more that "inspect" finds, and the choice to read scans. The weekly run turns green with it.
5. **Printing the open page**, without touching the sandbox? My advice: after a try in a real Safari.
6. **Building forms** as the tab "Form" of the editor, in the steps of the study, without fields for code words and without a button that sends? My advice: yes.
7. **Images:** removing first and alone, or all at once? My advice: removing first.
8. **What should "inspect" say about sums in a form that we made ourselves?** It names 30 scripts there now. My advice: decide with the first step of building forms.
9. **A line for readers without scripts** on tool pages, "This tool needs JavaScript"? There is none today. My advice: yes, one sentence.
10. **"Add to the middle of the page"** may now put a thing beside the middle. "Add to the page" would be truer. My advice: change it everywhere.
11. **Should a batch still run all of Chromium twice,** here and on Linux? It takes about 15 minutes here. My advice: run a batch on Linux alone. That takes 10 minutes and found a fault that this computer can't show. But it would be one look less, so it is yours to decide.

## Rule conflicts or risks noticed
- No hard rule was touched.
- **Acrobat** asked twice to connect to an address, see "In Acrobat". Nothing was allowed. Apart from that it was used as you said.
- **The weekly run was red in two jobs.** One was the fault in "Compress PDF" above. The other was a new test of this session that looked for built files which the live checks do not have; the public site was fine. That test is corrected, but stays red until the next publication, see "Test results". Until then, look at which test a red weekly run names: a new fault of the public site would be red beside it. The other 1,008 live checks passed.
- **The check of the public site had to be started by hand** after batch 1, since GitHub started none for a version that was published from an older commit. It was green four minutes later. This is mended.
- **On the public site, not proven to harm anybody:**
  - Delete in a grid of pages acts on the page that was chosen last, not always on the one with the focus. With a screen reader, the wrong page could go. Undo brings it back.
  - "Redact" and "Repair" hold each picture twice in memory, as "Compress PDF" did. Very large scans may fail there sooner than they need to.
- **On staging:** "PDF to text" puts raised signs at their word. 335 pages of the public files read differently now. Nearly all are better, 8 are not, and no letter was lost.
- **On staging, seen in Lane C:** the green frame around a changed line can cut into its last letter on the screen. The saved file is right.
- In the editor, 754 of 760 MB are used when pages of other files are added. There is almost no room left.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes, two fonts
- DECISIONS.md: yes, D-264 to D-279
- ROADMAP.md: yes, rewritten. README.md: one sentence that was no longer true
- CLAUDE.md: yes, batches, causes of unsteady tests, the new parts of the editor, the studies
- docs/EDITOR_PLAN.md: yes, where each phase stands

No branch other than `main` and no open pull request remains, on GitHub or on this computer. The work folders are taken down, but for one file of each lane, `astro.win32-x64-msvc.node`, that another program holds open, most likely VS Code as after S45. When VS Code is closed, delete `C:\Users\User\Documents\Projects\pdf-tools-s44`, `C:\Users\User\Documents\Projects\pdf-tools-s45` and `C:\Users\User\Documents\Projects\pdf-tools-s46`. Nothing of yours is in them.

## Suggested next session
- The three faults of "Fill in PDF form", public
- What the planning chat finds in the editor on staging
- What batch 2 and #167 changed in public tools goes public, after the planning chat has tried staging. Then repeat the weekly run, which should be green
- The first step of building forms, or removing images of a file, by your answers
- Tables in scans, by your count
- Delete in a grid of pages acts on the page with the focus, for screen readers
