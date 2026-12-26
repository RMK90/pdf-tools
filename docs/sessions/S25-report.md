# Session report: S25 plain texts, and the friendliness round

- Date: 2026-12-26
- Branch: s25a-texts, s25b-speed, s25c-report
- PR: https://github.com/RMK90/pdf-tools/pull/79 and https://github.com/RMK90/pdf-tools/pull/80 (merged), and a last one for this text
- Commit range: 4a6668c..de49875, and the closing pull request

## Summary for owner
- Every tool page, button and message is written anew in both languages, after your two model pages. All old and new texts stand side by side in `docs/sessions/S25-texts.md`.
- After a result, people can go straight on: merge, then compress, then protect, without downloading in between. The file stays on their device.
- New: an About page, "Report a problem" on every tool page, favourites and recently used tools on the home page, the line "Free · No sign-up · Nothing uploaded", and a moving line while a tool loads on a slow connection.
- The privacy page has one more sentence, about favourites and recent tools, with today's date.
- All of this is on the public site since today, 18:14 UTC, with ads off. It was published once.
- For you to do: read the Arabic in `docs/sessions/S25-texts.md` and the new About page, and answer the two questions below.

## Completed
| Task | Evidence |
| --- | --- |
| Part 1: 30 tool pages and 27 pages for exact needs, in both languages | `packages/i18n/src/content/`, `apps/web/src/lib/page-writing.test.ts` checks steps, answers, number of questions, banned words, 220 words, "also cover" phrases and shared questions |
| Interface strings | About 200 strings in each language, `packages/i18n/src/messages/` |
| "Good to know" on every page, under the questions | `ToolPage.astro`, a required field of every page |
| Every string before and after | `docs/sessions/S25-texts.md`, by tool, then the interface, the privacy page and the About page |
| Writing rules for later sessions | `docs/KEYWORDS.md`, "Writing", with `SPECS.md` 11 and `CLAUDE.md`, "Adding a tool" |
| A: continue with another tool | `e2e/next-tool.spec.ts`, `next.test.ts`, `workspace.test.ts`, `messages.test.ts`, and with ads in `e2e/ads-on.spec.ts` |
| B: the line beside the first button | `file-picker.tsx` |
| C: About page, linked in the footer | `/en/about/` and `/ar/عن-الموقع/`, `e2e/legal.spec.ts` |
| D: "Report a problem" | `e2e/your-tools.spec.ts` |
| E: favourites and recent tools | `kept-tools.test.ts`, `e2e/your-tools.spec.ts`, `e2e/legal.spec.ts` for what is stored |
| F: a line while the tool loads | `workspace.test.ts`, `e2e/your-tools.spec.ts` with a connection that holds the engine back |
| Speed after the new features | `bench:mobile`, old and new version in turn, #80 |

**How A works.** The tool frame holds the result in memory. When someone clicks "Compress PDF" there, the frame itself changes to that tool and gives it the file, as if it had been chosen. Nothing is stored, not even for a few minutes, so the sentence "None of it is stored on your device" stays true of files. The page around the frame hears only `{ type: 'open', tool: 'compress' }`, which is what a click on a link would tell it, and then shows the texts and the address of that tool without loading the frame again. A result that needs a password is locked in the next tool, which asks for it. "Back" leads to the page before, with an empty tool. Several files go only to tools that take several. `protect`, `pdf-to-text` and `compare` offer nothing: their results are locked, or are no PDF or image.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| The rest of the privacy page and the terms in the new tone | Their text is approved word for word (D-094), and the prompt orders one sentence only | Say so if you want them rewritten; you would approve them again |
| Favourites on the tool pages themselves | The star is on the home page only | Add it if people ask |
| The line that shares the site, `share.line` | It is drawn into the pictures for sharing. It already fits the new tone | None |
| The cause of the stall of test browsers that go offline (open since S24) | Not looked for in this session | The guard of D-127 stays |

## Plan: installing the site as an app, and offline use
Not built, as asked. It replaces D-080 once you approve it.

**What the two origins mean.** The pages are on `www`, the tools on `tool`. A service worker belongs to one origin, so there have to be two. The page can be installed; the tool is installed with it, as a frame inside. The sandbox of the frame allows scripts and its own origin, so a service worker can run there. Both addresses belong to the same site, so browsers that separate storage by site should not separate them; to be tested in all three.

**What must not be used.** An installed app can offer itself for opening PDFs, or as a target for sharing. Both hand the file to the page, not to the frame. That breaks the rule that the page never sees a document, so they stay out.

1. **Installable.** A manifest and icons for each language. No service worker, nothing kept. Small.
2. **The tool offline.** A service worker on the tool origin keeps the files of the tool that was used: about 10.8 MB for the engine and its programs, 13 MB with all fonts. They have names that change with their content, so an old one is never mistaken for a new one.
3. **The pages offline.** A service worker on the page origin keeps the home page and the tool pages that were opened. It takes the network first and what it keeps only without one, so nobody sees an old page after an update. It never keeps anything of Google's.
4. **Keeping both in step.** Page and tool may come from two versions after an update. They exchange few messages, and each ignores what it does not know. A test runs an old page with a new tool, and the other way round.
5. **Tests and texts.** The zero-network tests run with the service workers on. The privacy page needs a look: it says today that the browser keeps copies of the site's files, which stays true, but these copies stay longer. That needs your approval.

Risk: a faulty service worker stays on people's devices. So the first version ships with a switch that removes it, tested before anything else. Safari deletes what a site keeps after seven days without a visit, unless it is installed. Proposal: step 1 alone first, steps 2 to 5 in a session of their own.

## Test results
- Unit: 1928/1928, golden files among them
- E2E on `main` at de49875, passed and skipped: Chromium 1619 and 5, Firefox 1615 and 9, WebKit 1615 and 9, phone profile 1612 and 12, dark 322 and 5. None failed
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51981406499
- Live checks of staging on GitHub: 1084 passed, 6 skipped, https://github.com/RMK90/pdf-tools/actions/runs/51982716149
- Live checks of the public site on GitHub: 1083 passed, 7 skipped, https://github.com/RMK90/pdf-tools/actions/runs/51988228826
- `test:live` against staging from the owner's computer: not green, see the risks below
- `test:sizes`, `bench:pages`, `bench:ui` and `bench:compress`: passed. `bench:mobile`: see the risks below
- Corpus run: not run

## Dependencies added or changed
None

## Decisions made this session
- D-128 (owner's rules for texts), D-129, D-130.
- **220 words** are counted on the finished page: body, headings and names of linked tools. Your `merge` model alone has 157, so `merge` and `compress` have three and four more lines under "Good to know" than you wrote.
- The model pages keep a first step "Add your PDFs". The other main pages leave it out, as your rule says.
- «بي دي اف» left the `merge` page, because your Arabic model does not have it. Six other pages keep it.
- A tool counts as used once it has made something, not when its page is opened. Four are kept, and "Clear" forgets them.
- The About page says who pays with a text of its own for the time after ads start.
- `docs/KEYWORDS.md` is now read by a test, so a change to it runs all checks.

## Questions for owner
### Blocking
None
### Non-blocking
1. Is the text of the About page right as it stands?
2. May the plan for installing the site begin with step 1 alone?

## Rule conflicts or risks noticed
- Once ads are on, a script of Google's on the page could read the list of favourite and recent tools. It holds names of tools only. Written down in `docs/THREAT_MODEL.md`.
- In some countries, keeping recent tools without being asked may need a mention or consent. The privacy page mentions it. That is no legal opinion.
- The new features had made the first visit about 200 ms slower on the emulated slow phone. #80 took that back: the list of tools stood twice in the script of the frame, and the script for recent tools now loads after the tool.
- `bench:mobile` is at the edge of its budget for the first thumbnails of 200 pages, 820 ms. In three runs in turn, the version before S25 took 841, 800 and 792 ms, the new one 825, 799 and 806. So a run can fail now and then without a change being at fault. The budget is not changed.
- `test:live` failed from the owner's computer in 27 tests, all by running out of time. Repeated, 16 passed and 11 failed. Ten of these are Firefox: Kaspersky there puts a script of its own into every page and keeps a connection open, on the old public site as well, so the page never comes to rest. One is WebKit: two files were not open within 15 seconds, before the test had checked anything. Its cause is not known. All of these tests passed on GitHub.
- One test that opens 54 pages ran out of time once on GitHub, at page 51. It has more time now (#80).
- S24 left one thing out of its report: pull request #78, which gave a slow test more time.
- `bench:tools` showed one value over budget in the full run: `repair` in WebKit with 2,000 pages held the page for 114 ms, against 100. Measured twice more on its own, it was 65 and 76 ms.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-128 to D-130

No branch other than `main` and no open PR remains.

## Suggested next session
- Installing the site, step 1, and a decision on steps 2 to 5.
- What the owner finds in the new texts.
- A test on real phones: the viewer with two fingers, and going on with another tool.
- First run on the test library, with real Arabic PDFs.
