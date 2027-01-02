# Session report: S47 long session, eight lanes. The look and the handling

- Date: 2027-01-02
- Branch: s47-b, s47-batch1, s47-batch2, s47-weekly, s47-texts, s47-report, s47-close
- PR: [#170](https://github.com/RMK90/pdf-tools/pull/170), [#171](https://github.com/RMK90/pdf-tools/pull/171), [#172](https://github.com/RMK90/pdf-tools/pull/172) and [#173](https://github.com/RMK90/pdf-tools/pull/173) (all merged), [#175](https://github.com/RMK90/pdf-tools/pull/175) with this report, merged, and the last one with its corrections. [#174](https://github.com/RMK90/pdf-tools/pull/174) is closed without a merge: two lines of a script that lists texts
- Commit range: 6c1861f5..5c22f77c, and the commit of the last pull request

## For your morning

**Read this first:** open `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s47-ui\index.html`. It shows 17 screens three times: as they were, as your design pack has them, and as they are built. One is as designed, 15 differ in small things that are named there with the reason, and one was not in the design. No known fault is left on them.

**What fails section 8, or was not checked**
- **Nothing was tried on a real phone or with a real pen.** Two fingers on a signature work in the engines of Chrome, Firefox and Safari with made-up fingers.
- **A new signature can land on print.** It goes to the nearest free place, but only things that were placed count as taken. That is the clearest point where we could still be better.
- **Between 768 and 1,023 pixels** the editor is not quite the layout of a desktop: no arrows for pages, and the zoom only as a menu.
- **Two differences have no reason that I know of:** a darker blue on the pad for signing, and a taller box for the password.
- Contrast with a file open, and reduced motion, were not looked at by hand.

**Public now**
- **"Fill in PDF form", the three faults.** A password that somebody types is never written into the file, and the field says so. The chosen entry of a list is seen on the page. Frames and backgrounds stay.
- Everything that waited on staging after S46, as you decided: large results go on to "Compress PDF" in Chrome, and that tool takes a third of the memory.
- **Every tool:** whatever can be pressed is at least 44 pixels high and wide, and nothing lies over its words.
- Keys in a grid of pages act on the page with the focus. Without scripts, a tool says in one sentence that it needs them.

**On staging, for the planning chat to try**

| What | English | Arabic |
| --- | --- | --- |
| The new home page, with the card "Open a file" | [home](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/) |
| "Edit PDF" in its own window, with tools in place of tabs | [edit-pdf](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/edit-pdf/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/تعديل-ملف-pdf/) |
| "Sign PDF" and every other tool, with the new buttons and sheets | [sign](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/sign-pdf/) | from the home page |
| All parts in every state, a page for us alone | [parts](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/parts/) | [open](https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/ar/parts/) |

**To do for you**
1. **On a real phone,** 20 minutes each on an iPhone and an Android: `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s47-ui\phone-test.md`. The signature is steps 5 to 15.
2. **Read the Arabic:** `C:\Users\User\Documents\Projects\pdf-tools\spike-files\s47-ui\texts-s47.md`, every text before and after. Three to look at first: «كلمة المرور في هذا الحقل لا تُحفظ في ملف PDF.», «لاستخدام هذه الأداة، فعِّل JavaScript في متصفحك.», and the sentence of the card that asks for a scan again. No native speaker has seen the other five languages.
3. **The questions below,** above all the first.

### Main numbers

| Part | Before | Now |
| --- | --- | --- |
| Entries of lists seen after a save, 29 public forms | 38 of 70 | 70 of 70 |
| Frames of fields kept, the same forms | 218 of 294 | 294 of 294 |
| Functions of the editor of S46 that are reached by mouse, touch and keyboard, in a test that lists them | - | 230 of 230 runs |
| Memory of the editor for 200 MB, limit 760 | up to 754 MB | up to 748 MB |
| Duplicating every page of a file | - | 2,000 pages in 2.2 to 2.6 seconds, 732 MB |
| "Merge PDF" ready on a slow phone, budget 2,800 ms | 2,700 to 2,742 ms | 2,759 to 2,785 ms |
| Longest time the editor stood still while it saved 2,000 pages in Chrome | within 100 ms in S46 | 1,349 ms with the new look at first, 28 ms after the mend |

### Found and mended on the way
- A press on the open page did not hold the view, so a page beside it could open under the hand.
- A text was gone for a moment while it got another colour.
- When two fingers left a crop box at once, the last movement was lost.
- Firefox and Safari lost selected words in some cases.
- Up to 12,600 messages about progress in a row held up every timer in Chrome. A tool now says each percent once.
- **The new look made every tool slower to start on a slow phone,** 3.2 seconds against a budget of 2.8. The benchmark found it. The tools with a large page are now a script of their own, and a page asks for its scripts at once: below 2.8 seconds again, close to the public site.
- If the code of the next tool did not arrive, going on with a result would have lost the result. Now it stays, with the button to try again.
- **The weekly run found three faults** that no other check had shown. A click just before the lines of a page were there opened nothing. And on an enlarged page a field that got the focus could stay half outside of the window. A thing on a page that two fingers carried stopped up to one step short (6 pixels) when they were lifted quickly. All three are mended.
- The guard of the public build refused sentences that are public already. It compares now.

### Checks: how much they cost

| | S45 | S46 | S47 |
| --- | --- | --- | --- |
| Full runs on GitHub for pull requests | 8 | 4 | 7 |
| Of these, red at first | 4 | 0 | 1 |
| Repeated for one test alone | 2 | 0 | 0 |
| Minutes that GitHub's checks took | about 213 | 100 | 217 |

The 217 minutes hold three runs on Linux before the pull requests, one of them red. From the first push to a green run: [#170](https://github.com/RMK90/pdf-tools/pull/170) 15 minutes, batch 1 26, batch 2 160, [#173](https://github.com/RMK90/pdf-tools/pull/173) 39.

**The weekly run went four times,** the last one in 31 minutes: 1. two faults of the editor and three early tests; 2. a test that I had mended badly, and two jobs over their time limit; 3. a test that expected too much, and the fault with two fingers behind an unsteady one; 4. green. It is the only check with every test in Firefox and Safari's engine, and it came too late: a rebuild of this size should have had it on its branch, before batch 2 was merged.

**Why batch 2 took 160 minutes:** the first run of its pull request was red in two places that the run on Linux does not hold: the trial of the public build, and Safari's engine, which writes underscores for the spaces in a file name there. Meanwhile the benchmark of the slow phone was over its budget, and I did not want to publish that. No check was made weaker.

## Summary for owner
- **Public:** the faults of "Fill in PDF form", and buttons in every tool that a thumb can hit.
- **On staging:** the editor, the home page and the look of every other tool, rebuilt after your design pack. A signature is moved and resized with the fingers.
- **Not done:** the other tools keep the page and its options in one long column on a phone. That is the largest thing left.
- **You:** the page with the pictures first, then the test on a real phone, then the questions.
- **Checks:** 7 full runs on GitHub up to #173 after 4 in S46, one of them red at first, and four weekly runs. All tests are green, and every benchmark on this computer is within its budget. On GitHub the new home page is at the edge of its own.

## Completed
| Task | Evidence |
| --- | --- |
| Phase 0, what waited on staging | Public from 6c1861f5, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53214135154) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53215729137) green |
| A, three faults of "Fill in PDF form", and the plain faults of every tool | [#171](https://github.com/RMK90/pdf-tools/pull/171). D-280 to D-282, `docs/tools/signing.md`, `scripts/public-files/forms.ts` |
| B, the parts | [#170](https://github.com/RMK90/pdf-tools/pull/170). D-288, `docs/design/parts.md`, `e2e/parts.spec.ts` |
| C, the window of the editor, its bars and sheets, Back | [#172](https://github.com/RMK90/pdf-tools/pull/172), staging. D-283 to D-285, `docs/THREAT_MODEL.md`, `e2e/edit-pdf-window.spec.ts`, `e2e/edit-pdf-reachable.spec.ts` |
| D, things on a page, by one finger, two and keys | [#172](https://github.com/RMK90/pdf-tools/pull/172), staging. D-286, D-287, `e2e/edit-pdf-things.spec.ts`, `e2e/edit-pdf-chosen.spec.ts` |
| E, pages and comments | [#172](https://github.com/RMK90/pdf-tools/pull/172), staging. D-291, D-292, `docs/tools/edit-pdf-pages.md` |
| F, the home page, its card, "How we test" | [#172](https://github.com/RMK90/pdf-tools/pull/172), staging. D-289, D-290, D-293, `docs/tools/open-file.md`, `e2e/open-file.spec.ts` |
| G, every other tool | [#172](https://github.com/RMK90/pdf-tools/pull/172), staging. `docs/studies/other-tools.md` |
| What the weekly run found | [#173](https://github.com/RMK90/pdf-tools/pull/173), staging. `e2e/edit-pdf-line.spec.ts`, `e2e/edit-pdf-form.spec.ts`, `scripts/bench/tools.ts` |
| H, the page with the pictures | `spike-files\s47-ui\index.html`, `scripts/viewer/side-by-side.ts` |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| G: page and options side by side on a phone, and 15 smaller points | Larger than a mend | `docs/studies/other-tools.md`, worst first. My advice: the first point as a lane of its own |
| Search in the editor over the whole screen of a phone | One line does the same and keeps the page in view | Leave it, unless you want it |
| "Remove hidden data" gives no file for the made file "marks" | Older than S47: page 1 would have looked different, and the tool says so | With the next work on hidden data |
| A list that takes typed words takes none; a list that is always open shows only the chosen entries | Outside of the three faults | Carried |

## Test results
- Last weekly run: [green](https://github.com/RMK90/pdf-tools/actions/runs/53315769826) in every part, started by hand on the files that are on `main` now. The three before it: [red](https://github.com/RMK90/pdf-tools/actions/runs/53290349838), [red](https://github.com/RMK90/pdf-tools/actions/runs/53302229770), [red](https://github.com/RMK90/pdf-tools/actions/runs/53307994069), see "Checks"
- `pnpm push:checked`, unit and browser tests, none failed in the run that pushed:
  - batch 1: 5,470 and 3,766, 8 skipped
  - batch 2: 5,706 and 4,055, 8 skipped
  - #173: 5,706 and 4,057, 8 skipped
- On Linux before the pull request: batch 1 [green](https://github.com/RMK90/pdf-tools/actions/runs/53249777450); batch 2 [red](https://github.com/RMK90/pdf-tools/actions/runs/53273688350) in six tests, all from wider letters there; mended, then [green](https://github.com/RMK90/pdf-tools/actions/runs/53278592923). What was changed after that was checked by GitHub with the pull request
- CI of the pull requests: [#170](https://github.com/RMK90/pdf-tools/actions/runs/53243689778), [#171](https://github.com/RMK90/pdf-tools/actions/runs/53250777700), #172 [red](https://github.com/RMK90/pdf-tools/actions/runs/53280716533) at first, then [green](https://github.com/RMK90/pdf-tools/actions/runs/53288230623), #173 [green](https://github.com/RMK90/pdf-tools/actions/runs/53315775154), #174, closed: green, then red twice in the measurement of the home page, see "Risks"
- Smoke: batch 1, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53253560898) and [public site](https://github.com/RMK90/pdf-tools/actions/runs/53254577189); batch 2, [staging](https://github.com/RMK90/pdf-tools/actions/runs/53291051583) green, and after #173 [staging](https://github.com/RMK90/pdf-tools/actions/runs/53321597013) green. The public site stays at batch 1, as you said
- Benchmarks, alone on the computer: all within the budgets of `SPECS.md` 5.3. Memory of the editor for 200 MB up to 748 MB, limit 760. Those for reading, drawing, signing, marking, filling and saving ran before the last speed fixes; `edit-pdf` itself, the phone, the pages, the engine and compression after them
- **Red on this computer before the push of batch 2:** 22 tests. 21 expected the old editor or the old home page, one a title that I had changed just before. The tests were corrected, not made weaker
- **The full check of #173 was stopped once** after 3,238 green tests, because this computer ran low on memory. It was repeated whole, with five browsers at a time instead of eight

### Unsteady tests
| Test | In | Cause |
| --- | --- | --- |
| `edit-pdf`, one undo goes back through fields | mobile, here | the tool: a press on the open page did not hold the view. Mended |
| `edit-pdf-things`, with the keyboard, every step is one undo | chromium, here | the tool: a text was gone until it was drawn in its new colour. Mended |
| `edit-pdf-line`, what is found and copied are the new words | mobile, on Linux. Seen twice in S45 too | the test: it pressed the keys for copying two milliseconds before anybody listened. Mended, and 40 of 40 since |
| `edit-pdf-window`, the page goes aside for a panel, at 1024 and 1440 | webkit, weekly | the test: it looked before the page had begun to move. Mended |
| `tool-targets`, split at 390 | chromium, weekly | the test: it measured while the sheet still slid in. Mended, the first time badly |
| `placed-gestures`, the page scrolls under a thing held at its edge | firefox, weekly, twice | the test: it did not know the end of the page. Mended; the first cause I named was only a part of it |
| `placed-gestures`, two fingers carry it along | mobile, weekly | the tool: the last movement was lost when the fingers left before the next picture. Mended |
| `open-file`, a PDF with text opens in the editor at once | firefox, weekly | the test: a harmless message about the size of the frame came between two others. Mended |

## Dependencies added or changed
None.

## Decisions made this session
- D-280, D-283, D-285, D-287, D-289: yours, from the answers and the design pack, with details chosen here.
- D-281, D-282: frames of fields, and keys in a grid of pages.
- D-284, D-286: Back on a phone, and whose the fingers are.
- D-288, D-290 to D-293: the parts, the card "Open a file", duplicated pages, where comments are listed.

## Questions for owner
### Blocking
None.

### Non-blocking
1. **May the editor warn when a tab with unsaved work is closed?** Back inside the page already asks. For closing the tab, the page around the tool would have to learn "unsaved", and nothing else. My advice: yes.
2. **A password that the file already had is also removed** when a form is filled in. That goes beyond your answer, since even stars tell how long it was. My advice: keep it.
3. **May a tool that reads scans keep the file while its language loads?** Today nothing may load while a file is open, so a scan from the home page has to be chosen a second time. My advice: leave the rule, it is what we promise.
4. **Places for ads on the home page:** `SPECS.md` section 9 names five, your mockup has one. My advice: change the text of `SPECS.md` to one.
5. **The share sheet of a phone** ("open with UnseenKit") needs a service worker, which waits (D-080, D-132). My advice: after the home page is public.
6. **The other tools on a phone** in the layout of the editor, as the next large step of the look? My advice: yes, before the home page becomes public.
7. **May a large change of the look or of the editor get a weekly run on its branch, before its merge?** It takes about half an hour on GitHub, and nothing on this computer. This time it came last, and cost three rounds more. My advice: yes.

## Rule conflicts or risks noticed
- No hard rule was touched. The shell learns that the card is free or busy and which tool opens, and nothing about the file (`docs/THREAT_MODEL.md`).
- **The five-ad sentence of `SPECS.md`** no longer fits the new home page. I did not change it, see question 4.
- **The parts are used by public tools too.** They go public with the next publication, also without the editor and the home page.
- **The new editor saves more slowly in Safari's engine on a slow computer:** 1.5 to 2 times as long as the editor of S46 on GitHub's computers, such as 3 seconds where it was 1.5 for a form in 2,000 pages. Here it is within the budgets, and nobody has measured it on a real iPhone. Its first start on a fresh computer there also stands still for about 0.3 seconds, and later ones do not.
- **The new home page shows its main content later than the old one:** in 1.4 to 2.0 seconds on a slow phone in GitHub's measurements, where the old one took about 1.4. The budget is 2.0, and the last two runs of #174 were red, [2,004 ms](https://github.com/RMK90/pdf-tools/actions/runs/53326117126) and [2,044 ms](https://github.com/RMK90/pdf-tools/actions/runs/53328804466), both in Arabic, though it changes no page. It is on staging alone. **It can turn any next pull request with code red,** so it comes first in the next session.
- The memory of the editor is close to its limit: up to 748 MB of 760 MB.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-280 to D-293
- CLAUDE.md: yes, the parts, how screens are compared, the switch for the new site
- docs/EDITOR_PLAN.md and docs/TESTING.md: yes

No branch other than `main` and no open pull request remains, on GitHub or on this computer. The work folders are taken down, but for one file of each lane, `astro.win32-x64-msvc.node`, that another program holds open, most likely VS Code, as after S44 to S46. When VS Code is closed, delete `C:\Users\User\Documents\Projects\pdf-tools-s43`, `C:\Users\User\Documents\Projects\pdf-tools-s44`, `C:\Users\User\Documents\Projects\pdf-tools-s45`, `C:\Users\User\Documents\Projects\pdf-tools-s46` and `C:\Users\User\Documents\Projects\pdf-tools-s47`. Nothing of yours is in them.

## Suggested next session
- First: the main content of the new home page sooner on a slow phone, or the next pull request can be red
- What the planning chat and your phones find in the new look
- The other tools on a phone in the layout of the editor, `docs/studies/other-tools.md`
- The first step of building forms, without a tab of its own, and what "inspect" says about sums
- Removing images of a file
- Then the home page and the editor public together, when you say so
