# Session report: S45 long session, eight lanes

- Date: 2026-12-31 to 2027-01-01
- Branch: s45-guard, s45-p, s45-e, s45-batch2, s45-webkit, s45-last, s45-report
- PR: [#156](https://github.com/RMK90/pdf-tools/pull/156), [#157](https://github.com/RMK90/pdf-tools/pull/157), [#158](https://github.com/RMK90/pdf-tools/pull/158), [#159](https://github.com/RMK90/pdf-tools/pull/159), [#160](https://github.com/RMK90/pdf-tools/pull/160), [#161](https://github.com/RMK90/pdf-tools/pull/161) (all merged), and the one that holds this report
- Commit range: f9e48e6..348e1bb, and the commit of the last pull request

## For your morning

**The prompt came cut off, and you have sent the rest.** The order for a short session was not needed, since all eight lanes were finished. "Direction" is now `docs/EDITOR_PLAN.md` (D-263), with where each phase stands.

**Public now**
- **What waited since S44:** forms and signatures work in Safari, Arabic answers stay in their fields, "Save signature as a file".
- **PDF to Word:** 55 of 55 public files have as many pages as their PDF, 51 before: https://www.unseenkit.com/en/pdf-to-word/

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| "Edit PDF": all pages one under the other, select, copy, search; the new tab "Draw"; a click on a line changes it; "Add pages" and "Save some pages" | [edit-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/edit-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تعديل-ملف-pdf/) |
| Scanned PDF to Excel: "Q1" stays Q1, "(150.25)" and "23,1 %" are numbers, a German scan read as English says so | [scan](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/pdf-to-excel/scanned-pdf-to-excel/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تحويل-pdf-الى-excel/تحويل-pdf-ممسوح-ضوئيا-الى-excel/) |

**To do for you**
1. **Count tables:** open `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\tables.html`, 14 scanned pages. The button saves your marks as a file.
2. **Read 50 changed Arabic lines:** `C:\Users\User\Documents\Projects\pdf-tools\arabic-check\lines.html`. In number 3, «مارس», the last letter looks wrong to us, and no check noticed.
3. **Look at four Word files,** before and after, in `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s45-e`.
4. **Have the new texts of the editor read** in Arabic and the five other languages. No native speaker has seen them.

### Main numbers

| Part | S44 | Now |
| --- | --- | --- |
| **Word, layout:** files with the same number of pages, of 55 | 51 | 55 |
| Pages that look alike, 9 Arabic | 57 of 100 | 66 |
| The same, 46 others | 73 | 74 |
| **Changing a line** (staging): 2,923 changes in 110 public files that went through | - | 92% |
| The same in short letters and invoices, of 120 | - | 64 |
| Finished files that were not as promised | - | 0 |
| **Tables in scans** (staging): found on real scans, of 42 | 31 | 33 |
| The same, with the right rows and columns | 20 | 22 |
| Wrong tables on 21 pages that were kept aside | 1 | 1 |
| **Editor,** memory for 200 MB: text, form made permanent | 729, 745 MB | 729, 745 MB |
| New parts: reading, changed line, drawing, added pages | - | 730, 738, 728, 754 MB |

The tables were counted by a model. The rules were made on the 42, not on those kept aside.

### Checks: how much they cost

| | S44 | S45 |
| --- | --- | --- |
| Full runs on GitHub for pull requests | 7 | 8 |
| Of these, red at first | 1 | 4 |
| Repeated for one test alone | 0 | 2 |
| Minutes that GitHub's checks took | about 142 | about 213 |

**No time was saved on GitHub yet.** There were eight full runs, one more than in S44, and they took longer, partly since the editor brought hundreds of new tests.
- Two were repeated for one test. With the new rules a test that fails once and then passes no longer does that: it happened in both red runs of the staging batch, and there it stopped nothing by itself.
- Two were repeated for the joined editor: real faults first, then a word form that was missing in five languages. That last check now runs before a push too.
- The eighth is [#160](https://github.com/RMK90/pdf-tools/pull/160), for what the weekly run found. It also splits the WebKit job: 11 minutes in each of two parts, 27 in one before.
- A ninth, [#161](https://github.com/RMK90/pdf-tools/pull/161), changed one test file. It ran 3,586 browser tests instead of 8,927, in 16 minutes, and is not counted as a full run above.
- Passes are remembered, and here that works: a second push check ran 610 browser tests instead of 3,479. On GitHub it worked for 2 of 8 jobs in the one run that could use it (question 6).
- Lane P's push waited 38 minutes until the computer was free of the other lanes.
- Three weekly runs were needed in S44, two now, and one job of the second was repeated.

## Summary for owner
- **Public:** the two faults in Safari are gone, and Word files keep the number of pages in every test file.
- **On staging:** "Edit PDF" shows and searches the whole file, draws, changes lines that are already there and adds pages of other files.
- **Changing text** works well in real documents, but in short letters nearly half was refused, because the font in the file lacks a letter. Arabic text can't be changed yet.
- **Not built:** printing, and web links that open. The security box around the tool forbids both. You decide.
- **Checks:** the new rules are in place, but this session saved no time on GitHub yet. One check got weaker, as you asked: a test that fails once and then passes no longer stops a change.
- **You:** two pages to mark, and the questions below.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, what S44 left on staging public | #156, smoke green. The guard refused the first try because of an Italian label. That was a fault of the guard, mended with a test (D-257) |
| P, how changes are checked and merged | #157. D-253 to D-256, `docs/TESTING.md` has the whole of it |
| E, layout of Word files | #158, public. D-258, `docs/tools/pdf-to-word.md` |
| A, the editor as a reader | [#159](https://github.com/RMK90/pdf-tools/pull/159), staging. D-262, `docs/tools/edit-pdf-reader.md`, `e2e/edit-pdf-reader.spec.ts` |
| B, marks and notes | [#159](https://github.com/RMK90/pdf-tools/pull/159), staging. D-261, `docs/tools/edit-pdf-draw.md`, `e2e/edit-pdf-draw.spec.ts` |
| C, changing a line of the file | [#159](https://github.com/RMK90/pdf-tools/pull/159), staging. D-251, `docs/tools/edit-pdf-line.md`, `e2e/edit-pdf-line.spec.ts` |
| G, pages from elsewhere | [#159](https://github.com/RMK90/pdf-tools/pull/159), staging. D-260, `docs/tools/edit-pdf-add-pages.md`, `e2e/edit-pdf-add-pages.spec.ts` |
| F, tables in scans, and the page for your count | [#159](https://github.com/RMK90/pdf-tools/pull/159), staging. D-259, `docs/tools/scan-to-excel.md` |
| What the weekly run found, and your plan of the editor | [#160](https://github.com/RMK90/pdf-tools/pull/160), staging. D-263, `docs/EDITOR_PLAN.md` |
| D, study of a document builder | [#159](https://github.com/RMK90/pdf-tools/pull/159). `docs/studies/builder.md`. No page, no tool |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| A: printing | The sandbox of the frame has no `allow-modals`, and the browser ignores `print()` without it | Question 2 |
| A: web links open | The same box has no `allow-popups`. A link shows its address with a copy button | Question 3 |
| C: letters that the font of the file lacks | Step 1 writes in the font of the file alone | Question 4 |
| F: tables without lines | 9 of 42 on real scans are still missed, and 47 of 76 on the public pages kept aside | After your count |
| F: "März" | With German chosen most such words come out right (520 of 566, 140 with English alone), but in one short table it stayed "Marz" | After your count |

## Test results
- Last weekly run: [green](https://github.com/RMK90/pdf-tools/actions/runs/53082820708), one benchmark at the second try: "Convert image" in WebKit stood still for 448 ms once, where 400 are allowed on those computers, and for 117 at the repeat. The run before it was [red](https://github.com/RMK90/pdf-tools/actions/runs/53073250861), see "Risks noticed"
- `pnpm push:checked`, unit and browser tests, none failed:
  - #157: 4,679 and 3,471, 8 skipped
  - #158: 4,690 and 3,471
  - #159: 5,102 and 3,593, 8 skipped
  - #160: 5,110 and 3,594, 8 skipped
  - #161: 5,110, and the 606 browser tests that the change called for, 2 skipped
- CI of the pull requests: [#156](https://github.com/RMK90/pdf-tools/actions/runs/53003697642), [#157](https://github.com/RMK90/pdf-tools/actions/runs/53038904853), [#158](https://github.com/RMK90/pdf-tools/actions/runs/53042260811), [#159](https://github.com/RMK90/pdf-tools/actions/runs/53070102997) with 8,922 browser tests passed and 33 skipped, [#160](https://github.com/RMK90/pdf-tools/actions/runs/53080407235) with 8,927 and 33, [#161](https://github.com/RMK90/pdf-tools/actions/runs/53087111693)
- Smoke: Phase 0, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53010148821) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53011404562); batch 1, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53045598309) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53046649466); batch 2, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53073891039); #160, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53083445068). All green
- Benchmarks, alone on the computer, all within the budgets: `bench`, `bench:pages`, `bench:tools` for `pdf-to-word`, `pdf-to-excel` and the eight cases of the editor
- While somebody types in a line, each letter is answered in under 0.1 seconds in 82 of the 83 public files that were timed, and in 0.25 in the last. The first letter took 0.9 seconds in one file
- The study of the builder: one page is set in 35 to 62 ms, a letter of four pages in half a second. So while somebody types, only the page at hand should be set

### Unsteady tests
| Test | In | Times in S45 | Before | |
| --- | --- | --- | --- | --- |
| `edit-pdf-draw`, one finger draws on the open page | chromium | 1 | 0 | mended, a fault of the editor |
| `edit-pdf-form`, a form of three pages by the keyboard alone | webkit | 1 | 0 | mended, a fault of the editor in Safari |
| `edit-pdf-line`, what is found and copied are the new words | mobile, dark | 2 | 0 | mended, the test was too early |
| `edit-pdf-reader`, text stays selected while its page is out of view | dark | 1 | 0 | open |
| `edit-pdf-reader`, the keys go through the file | webkit | 1 | 0 | open |
| `ocr`, cancelling before a page is read | webkit | 1 | 0 | open |
| `scan-to-word`, a file waits for a language | mobile | 1 | 0 | mended, the test was too early |

## Dependencies added or changed
None in the site. The study of the builder used 12 fonts, all under the open font licence, in `docs/THIRD_PARTY.md`.

## Decisions made this session
- D-250 to D-256: yours, from the prompt, with details chosen here.
- D-257: the guard of the public build no longer takes a sentence of a public tool for one that waits.
- D-258: rows, crowded pages and close letters in Word files.
- D-259: which misread signs in tables of scans are mended, and that nothing is loaded by itself.
- D-260 to D-262: added pages, drawing and reading in the editor.
- D-263: your plan of the editor.
- B, C and G went on top of A in this session, each merged by the lane that knew its own code.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **May the two mends for "Sign PDF" go to the public site now?** On a phone the field for a picture could be wider than the screen, and pulling the corner of a picture could move it instead. Both are on main and on staging. My advice: yes. You asked for two publications, and both are done, so I have not added a third.
2. **Printing in the editor?** It needs `allow-modals` in the sandbox, which also lets the frame show alert windows. My advice: wait. The help says to save the file and print it.
3. **May web links in a file open?** A click in a hostile file would lead to its site. My advice: no, keep the address with its copy button.
4. **A font of ours for letters that a file lacks** (step 2 of changing text)? My advice: yes, next. Without it nearly half of the changes in short letters and invoices are refused.
5. **Memory of the new parts of the editor:** your 760 MB is for forms alone, 729 holds for the rest. Changed lines take 738 and added pages 754. My advice: 760 for all of the editor, before it becomes public.
6. **The memory of passed tests** starts again when GitHub gives a job another version of its computers. Leaving the version out would save more, but it weakens the check. My advice: leave it as it is.
7. **The guard of the public site** is not changed. It could ask whether every test has passed with these files, instead of whether the run is green. It would gain little, and would have to trust a store that a branch can write to. A green run may already rest on passes up to seven days old, from the same pull request and the same files. My advice: accept that, and change nothing.
8. **Editable data in a PDF:** "Direction" says one way keeps them there. The study advised a file beside the PDF, since whoever gets the PDF gets the data too. My advice: in the PDF, as a switch that is off and says so, where our own "inspect" finds them, and never with a signature. Is that what you meant?
9. **Office to PDF** is phase 8, and nothing is planned that needs a server to hold a file. `ROADMAP.md` still has it, PDF/A and text recognition for Latin letters as server jobs, and AI as its phase 3. Does "Direction" replace that, or is it for the editor alone? I have not changed the roadmap.

## Rule conflicts or risks noticed
- No hard rule was touched.
- **Weaker, as you asked:** a browser test that fails once and passes alone does not stop a change any more. A rare true fault can stay until a second session names it.
- **Found when the lanes were joined, and mended before staging:** a page that was turned and then saved with "Save some pages" came out turned twice.
- **The joined editor was red on GitHub at first**, though each lane and the full check here were green: this computer checks Chromium with the letters of Windows alone. Nine causes were faults that a visitor would have met, most of them on a phone: no words could be selected with a finger, a handwritten word fell apart, the tabs took two lines on Linux. All were mended before staging. One of them, the corner of a picture that moved it instead of making it larger, is in code that the public "Sign PDF" and "Add text" share, and its mend comes with the next publication. See question 1.
- **The weekly run was red at first** and found what a pull request does not run: in Safari's engine on Linux the field that chooses a picture was wider than a phone. The public "Sign PDF" uses the same field. It was not measured there. While its tests were repeated, one more came out: in Safari a click on a tick box ticked it, but the editor did not open "Form". Both are mended. Two other causes were no faults of a tool: seven tests that only Chromium can run, and a benchmark that ran out of its 30 minutes and now goes in two jobs.
- **Lint ran out of memory on GitHub**, since the code has grown. It has more now.
- **On the public site:** a noisy scan can keep "OCR PDF" busy for over half an hour. One public file did here (`it-entrate-2003`). Proposed: a limit for each page, which is then named.
- **On the public site, seen in the code alone:** "2026-17" in Arabic text of "Add text" can stand as "17-2026", depending on where the line breaks.
- One lane stood still for 70 minutes before it was noticed, and a few commands of the lanes ran beside the gate that keeps the computer free. Every figure of time in this report was taken afterwards, alone.
- On an Arabic phone the arrow for the next page almost touches the page number in the editor. Seen on staging, not mended.
- Nothing of the editor was opened in Acrobat or tried on a real phone, and no phone has scanned a QR code of ours.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: yes, the fonts of the study
- DECISIONS.md: yes, D-250 to D-263. P-005 and P-006 are closed
- CLAUDE.md: yes, what to run and when, the parts of the editor and its plan, tables in scans
- docs/KEYWORDS.md: yes, what the editor never says

No branch other than `main` and no open pull request remains, on GitHub or on this computer. The work folders are taken down, but for one file of each lane that VS Code holds open. When it is closed, delete `C:\Users\User\Documents\Projects\pdf-tools-s44` and `C:\Users\User\Documents\Projects\pdf-tools-s45`. Nothing of yours is in them.

## Suggested next session
- What the planning chat finds in the editor on staging
- Step 2 of changing text: a font of ours for letters that the file lacks
- Your answers on printing and links
- Tables in scans, by your count
- A limit for text recognition on one page, and the order of numbers in Arabic text of "Add text"
- Phase 3 of the plan: marks along words (highlight, underline), which no lane had
