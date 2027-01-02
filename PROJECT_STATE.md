# PROJECT_STATE.md

Living status file. Claude Code updates it at the end of every session. Read it first.

Last updated: 2027-01-02 (after S47)

## Current position

- **Phase:** 1, Browser tools and launch. Approved by the owner while the gate of Phase 0 is still open
- **Live:** https://www.unseenkit.com, since 2026-12-24, 15:34 UTC. Now from commit e7fa63fb, published on 2027-01-02 at about 05:20 UTC, with ads off, in English, Arabic, Spanish, Portuguese (Brazil), French, German and Italian
- **Ads:** built and off on the public site. On in test mode on staging (D-103 to D-106)
- **Last session:** S47, eight lanes, the look and the handling. Public: everything that waited on staging after S46, the three faults of `fill-form`, the sentence for readers without scripts, and plain faults of the look in every tool. On staging only: `edit-pdf` rebuilt after the design pack of the owner (a window of its own, tools in place of tabs, things moved and resized by fingers), the new home page with the card "Open a file", and the new parts in every other tool
- **Checks:** `docs/TESTING.md` has all of it: what a changed file needs, what is not run again, unsteady tests, real sizes. Last weekly run: [2 January 2027, the fourth of S47](https://github.com/RMK90/pdf-tools/actions/runs/53315769826), green in every part, in 31 minutes. It is started by hand at the end of every session that adds tests (D-246). GitHub uses two versions of its computers at a time now and then, and a pass on one does not count for the other
- **Next session:** what the planning chat finds in the new look on staging. Then, by the owner's answers, the first step of building forms (`docs/studies/forms.md`), with no tab "Form" of its own, and what `inspect` says about sums; removing images of a file (`docs/studies/edit-images.md`). Printing waits. Persian is postponed. The plan of the editor: `docs/EDITOR_PLAN.md` (D-263)
- **Waits on staging for the next publication,** in public tools: the new parts (buttons, choices, sheets, hints) in every tool, and two fingers on the box of `crop-image`. **Waits for the owner's word:** the new home page, `edit-pdf` and "How we test" together (`NEW_SITE_WAITS`, D-289), and scanned tables
- **Open gate of Phase 0:** the competitor test. Its kit is ready, see `docs/COMPETITOR_TEST.md`. The deployed skeleton is done: staging, see below
- **Gate for this phase:** every tool meets the definition of done, see `ROADMAP.md`

## Done

- Business plan written (kept outside the repo)
- Project documents drafted: `CLAUDE.md`, `SPECS.md`, `ROADMAP.md`, `DECISIONS.md`, `README.md`, `docs/SESSION_REPORT_TEMPLATE.md`, `docs/TEST_LIBRARY.md`, `docs/THIRD_PARTY.md`
- S00: public repo created at https://github.com/RMK90/pdf-tools with the documents, AGPL-3.0 licence, ignore rules and line-ending rules
- S01: pnpm workspace, typed site config, minimal Astro site, unit and browser tests, licence check, CI, Git identity guard; browser engines researched and licence-checked
- S02: English and Arabic site shell, translations with checks, tool registry, generated pages, sitemap, direction lint, JavaScript budget, accessibility and layout tests
- S03: tool frame on its own origin, message protocol, isolation and zero-network tests on three engines, MuPDF in a worker, a bare merge tool in both languages, benchmarks, capability matrix, threat model
- S04: generators for every kind of test PDF, golden suite with identical results in Node and three browser engines, `corpus:scan`, `corpus:validate` and `corpus:run`, published third-party notices
- S05: shell content policy, ad slots behind a flag that is off, tools without ads on the tool origin, design tokens with light and dark, shared tool components, merge tool with bookmarks, links, annotations, form fields and page labels kept
- S06: staging on Cloudflare with checks of the build and of the live sites, a server redirect for the root, the tool working offline after a cancel, files with limits but no password used as they are (D-030), a phone test guide
- S07: tool pages without ads removed (D-034); the tool origin sends visitors to the shell page. One way to assemble documents from any list of pages, which merge now uses too. Thumbnails on demand in the worker. A grid of pages for mouse, touch and keyboard, with typed ranges in any digits. `split`, `extract-pages`, `delete-pages`, `reorder` and `rotate`. Tools as cards on the home page. A manual workflow that checks staging on GitHub in all three engines
- S09: split builds its files from parts that people click, sweep, type or fill from quick starts, with colours and numbers, left-over pages named, undo and redo (D-044). Reorder drags the page itself, by mouse, by a held finger or by its handle, alone or with the chosen pages, and its buttons move, turn and delete pages (D-045). Every grid has three sizes and a larger view of a page (D-047). Choosing offers All and Clear only (D-046). Results of a file that needed a password keep that password with AES-256, except merge (D-043). Merged branches deleted, and GitHub deletes them after each merge
- S08: `compress` with three presets and `compress-to-size` with a search over a fixed ladder, a last resort of pages as pictures only when chosen, and pages for 100, 200, 300 and 500 KB and 1 and 2 MB (D-041, Q-003). The result shows the first page before and after. Merge always keeps bookmarks, with no option (D-040). Tools for one file ask for a file. A summary on each home card. The budgets of SPECS 5.3, enforced by the benchmarks. The staging check tests the commit that is deployed
- S10: seven batches, see `docs/sessions/S10-progress.md`. A: the engine loads earlier and is cached for a year, phone budgets with `bench:mobile`, measurements on screen with `?perf=1` on staging. B: `images-to-pdf`, `pdf-to-images`, `resize-image`. C: `protect`, `unlock`. D: `sign`, `fill-form`, `flatten`, with Arabic text on pages. E: `watermark`, `page-numbers`, `header-footer`. F: `crop`, `metadata`. G: related tools on every tool page, groups on the home page, the split of 2,000 pages from 93 to 6 seconds in WebKit (D-049 to D-060)
- S11: merging 200 MB no longer holds the page in WebKit, and `bench:ui` enforces the budgets (D-061). Split by file size (D-062). Privacy page and terms in both languages, with a check that the privacy page is true of the config (D-063, D-064). A 404 page in each language (D-067). Production build with HSTS, `deploy:production` with a dry run in CI, live checks for the public site, values for search engines, `docs/LAUNCH.md` (D-065, D-066). Closing the larger view of a page no longer takes the focus back from someone who has moved on
- S12: design tokens with a contrast test for every pair, Space Grotesk for Latin headings (D-069, D-070). New header, home page with a search for tools, tool pages, legal pages and 404 (D-071). The tool frame in the same look (D-073). Twelve places for ads with their own switches, tested in three builds, all off by default through `FEATURE_ADS` (D-072). Privacy page and terms in plain language, same meaning. A run of the tool tests in dark colours, and `scripts/design/screens.ts`, which takes the pictures in `docs/design/screens/`. The production dry run is a required check on `main`
- S13: a tool that does not start says so after 10 seconds and offers "Try again" (D-075). System packages of the browsers on GitHub have a time limit, a second try at another mirror, and only what a job needs. Largest Contentful Paint is in `bench:pages`, without a budget yet. Titles, descriptions, addresses and questions follow `docs/KEYWORDS.md` (D-076), with 7 new pages for an exact need in each language. Every such page has a zero-network test. Resizing a picture to a size no longer waits for an idle browser (D-077)
- S13c: the kit for the competitor test, `pnpm competitor:kit` and `pnpm competitor:score`, with 20 synthetic files, a sheet, scores and a report. The owner uploads and downloads by hand (D-078, D-079)
- S14: every size and format page has facts and questions of its own, from measuring the tools (`pnpm sizes:measure`, `docs/tools/measured-sizes.md`), is linked from its tool and its siblings, and is offered by the search of the home page. A crawl test, and a test that no page repeats another (D-081). All 44 Arabic descriptions rewritten, with direct verbs (D-083, `docs/sessions/S14-texts.md`). Largest Contentful Paint has an enforced budget of 2,000 ms, also in CI (D-082). Benchmarks leave a trace of a run that stalls, see `scripts/bench/trace.ts`. The service worker waits until after launch (D-080)
- S15: `add-text`, the 22nd browser tool: text, marks and the date anywhere on a page, with undo and redo (D-084). Text that any tool writes is stored in reading order (D-085). The resize handle no longer covers small things on a phone. Tool pages share at most three questions and 60% of their text (D-086). Descriptions of size pages promise nothing (D-087). No Arabic text says «يتم» or «تتم». Browser tests follow the free memory, Firefox and WebKit run in two parts in CI (D-089). Session reports are kept in `docs/sessions/` (D-088)
- S16: the name UnseenKit, operator, address and governing law in `scripts/deploy/production.env`, which staging shows too (D-090 to D-095). Icons and pictures for sharing, made by `pnpm pictures:build` and committed. A sentence about forwarded mail on the privacy page. `pnpm check:zone` checks the settings of the domain with a page that it removes again (D-097). The production deployment was rehearsed with the real values and passed
- S18: the public site was published on 2026-12-24 at 15:34 UTC, from commit fdc8cf7. `pnpm check:zone` said "right" for every setting just before, and the live checks passed just after
- S17: bold in `add-text`, for a whole box, with Vazirmatn Bold and Noto Sans Bold (D-098). `bench:pages --text` mixes both weights, and `bench:mobile` measures a first visit to this tool
- S19: Google AdSense behind `FEATURE_ADS`, off on the public site. A policy with hashes for pages with ads, one ad unit for each place, Google's consent message with "Privacy settings" in the footer, a second text of the privacy page. Checked on staging with the real script in three browsers. Fixed: a new signature did not always get the focus
- S20: bold in `watermark`, `page-numbers` and `header-footer`, one switch for each tool, off by default (D-109). `offersBold` in the registry says which tools load the bold fonts. A browser test compares the preview with the saved file. Published the same day
- S21: pull requests that change only text skip the heavy jobs of CI (D-110). `bates` and `repair` can run in the browser, and so can `compare`, `pdf-to-text` and `redact`, with limits: `docs/spikes/S21-browser-phase2.md`, with prototypes in `scripts/spikes/phase2/`. Nothing was published
- S22: eight browser tools in seven batches, see `docs/sessions/S22-progress.md` (D-111 to D-118): `repair`; `convert-image` with five pages for pairs of formats, and `compress-image`; `packages/reading`, which puts the letters of a page into reading order, Arabic included, and `pdf-to-text`; `crop-image`; `bates`; `compare`; `redact`, for staging only. How each works, its limits and its speed: `docs/tools/`
- S23: every tool that shows a page or a picture was rebuilt around one layout, in six batches, see `docs/sessions/S23-progress.md` (D-119 to D-122). The page fits the window with the main button in view, on a desk and on a phone. One box with eight handles for `crop`, `crop-image` and `redact`, which follows the pointer every time. `crop` keeps a box as a share of each page, `header-footer` is written on the page, `compare` shows the pages with the differences beside them. Pictures before and after: `docs/sessions/S23-shots/`
- S24: `redact` is public (D-123), and production needs a green CI on `main` (D-124). Every tool has the layout of S23 (D-125): a recognisable view of the file and the main button in the first window, on a desk and on a phone. Larger page grids, one viewer for every thumbnail, a look at every result before it is downloaded, `docs/tools/workspace.md`. Pictures before and after: `docs/sessions/S24-shots/`
- S25: every text rewritten in both languages, plain and brief, with tests for the rules (D-128, `docs/sessions/S25-texts.md`). A result goes on to the next tool without a download (D-129). An About page, "Report a problem", favourites and recent tools (D-130), a line beside the first button, and one that moves while the tool loads
- S26: at most five lines under "Good to know", Arabic intros with a verb (D-131, `docs/sessions/S26-texts.md`). The site can be installed, without a service worker (D-132). Beside the page one thing scrolls at most, in every tool (D-133)
- S27: `split` opens on cuts between pages, with every way applied at once and the files as a result (D-134, `docs/tools/split.md`). On a phone its page scrolls and nothing in it does, with three pages in a row (D-135). The tools say "Tap" to a finger (D-136). The About page has its sentence for when ads are on (D-137). Texts: `docs/sessions/S27-texts.md`, pictures: `docs/sessions/S27-shots/`
- S28: every other tool gone through as a first-time visitor (D-138 to D-144, `docs/tools/first-visit.md`). One line names the first action, no result comes from nothing, chips and a picture of a page for places, so that no panel scrolls at 1280x900. The phone layout of `split` for every grid of pages. `unlock` in one step, two named places in `compare`, three fields in `resize-image`, words to choose in `watermark`. "Report a problem" leads to the address on the About page. Pages are drawn small first, then sharp. Texts: `docs/sessions/S28-texts.md`, pictures: `docs/sessions/S28-shots/`
- S27b: every check runs once for a change (D-145 to D-150): `pnpm test:changed` before a push, CI on the pull request in 12 minutes, smoke checks after a deployment in half a minute, and everything in every browser on Mondays
- S29: the site follows a list of languages, `SITE_LOCALES` (D-151 to D-155, `docs/LANGUAGES.md`): one folder of texts and one list of addresses for each, a tool that loads the words of its page only, a menu for more than two languages, sentences that are never built from pieces, and tests with rules for each language, which also find a quoted label that the screen no longer has. Spanish is complete, on staging only. Texts: `docs/sessions/S29-texts.md`
- S30: Spanish is public. Portuguese (Brazil), French, German and Italian are complete, on staging only (D-159, D-160). An option that names languages shows that of the page and English, the others folded away (D-156). A publication keeps the script and style files of the version before for seven days (D-157), and the check after it waits until the new version answers everywhere (D-158). A page for an exact need may be there in one language alone: images to 70 KB, in Portuguese
- S31: Portuguese (Brazil), French, German and Italian are public, with the corrections of the owner. German `flatten` is "PDF glätten" (D-165). A publication uploads the new scripts beside the old version first, and the new pages when those answer everywhere (D-161). GitHub checks each deployment, and the public site takes only a version whose check of staging is green (D-162). The weekly live checks open every page in Chromium and a fixed sample in Firefox and WebKit (D-163)
- S32: photos for documents and forms, a mode of `crop-image` on pages of its own (D-166 to D-171, `docs/tools/id-photos.md`): 151 countries and visas with 399 documents, each with a source and a grade; lines for the head, notices, a file between two limits, the numbers of a form, signatures, and a print sheet as JPG or PDF. 17 pages with tables, on staging only (`stagingOnly` of a page). The picture pages name nothing that the test photos do not show, and the notices file stays out of search from the next publication on
- S33: the pages for ID photos are public. A document stands once in its country, with its other sizes as choices (355 rows then, 148 countries and regions). The tables moved to a page of their own, `crop-image/photo-sizes`, with sources, a filter and questions. Paper of 4 x 6 inches. `pnpm photos:stale`. `check-pages.ts` refuses a public page without the basics for search (D-172 to D-177)
- S34: two PAN rows removed, Arabic sizes in one direction on every ID photo page. `pnpm push:checked` is the only way to push code (D-178). `metadata` now also clears files with a compressed table (D-180). Study of what the engine finds and removes of hidden data: `docs/studies/hidden-data.md`
- S35: `inspect`, the tool that shows what the pages of a PDF do not show and saves a copy without it, in seven languages, on staging only (D-182, `docs/tools/inspect.md`). Tried on 56 public PDFs, fetched by `scripts/public-files/fetch.ts`. Sixteen tools that promise to remove something open their result again and search it with separate code (D-181, `docs/tools/look-again.md`)
- S36: a JPG is written by an encoder of our own, never worse than its source (D-183, `docs/tools/images.md`). A large crop on a phone keeps its size, and the strong colours of phone photos stay where the browser can. The checks of D-181 are public. `inspect` finds text under a box that fits tightly, as whole words, says what stays in the file, and offers a copy that keeps the kind that stood in the way (D-184). `redact` leaves the letters beside a box alone
- S37: `inspect` is public (D-185). What programs note for one another is under "Show all". A copy no longer loses spacing that a page sets back, nor the width of a single letter or space, and in `redact` fonts that share a list of widths keep it (`docs/tools/inspect.md`, "What was lost"). `scripts/public-files/copies.ts` counts copies of the 56 public files. Guides, with the first one (D-186, `docs/GUIDES.md`). Study: `docs/studies/arabic-text.md`
- S38: the first guide is public. `redact` also compares the look of pages without a box (D-189), and `pdf-to-text` no longer mixes lines with large letters behind them. `repair-arabic`, in English and Arabic, on staging only (D-187, D-188, `docs/tools/repair-arabic.md`). Studies, nothing built: `docs/studies/ocr.md`, `docs/studies/office-to-pdf.md`, `docs/studies/pdf-to-word.md`
- S39: public: `repair-arabic`; Arabic that our tools write is copied rightly in Chrome (D-085); `pdf-to-text` keeps columns, slanted text and brackets right; a ZIP can be made west of UTC, which had failed in all of America since the launch. Built without a tool (D-190 to D-193): text recognition in the browser, an unseen text layer over scans, a reader for the blocks of a PDF, a writer of Word files with a check of its own. On staging: a fifth rule of `repair-arabic`, for pages that a browser printed (D-194, `docs/studies/arabic-printed.md`)
- S40: public: the rule of `repair-arabic` for pages that a browser printed, with every byte of the file kept (D-194, D-196); a tool whose files do not arrive asks again by itself and then offers "Try again" (D-198); `pdf-to-text` reads labels where the table of a font says nothing, and large first letters no longer mix lines (D-200). On staging only: `ocr`, which makes scans searchable, and `pdf-to-word`, in seven languages (`docs/tools/ocr.md`, `docs/tools/pdf-to-word.md`). The digits ٠ to ٩ have a small reader of our own (D-202, `docs/studies/arabic-digits.md`). Tables without tags and lines are found from where their words stand (D-204). Counts of Arabic text have a second part for numbers and signs (D-197)
- S41: public: `pdf-to-word`, with numbers that have a slash the right way round in Word (D-205, D-206); in `pdf-to-text` the commas of WHO, a space between thousands, text drawn twice, last letters below their line, and dots that only a label names (D-208); in `repair-arabic` one kind of digits in a number (D-209). On staging only: in `ocr` Latin words in Arabic scans, «،», the percent sign, one size per language and a way back when no text is found (D-207); a scan to Word in one place (D-210, `docs/tools/scan-to-word.md`); `pdf-to-excel` (D-211, `docs/tools/pdf-to-excel.md`); `zip` and `unzip` (D-212, D-213, `docs/tools/zip.md`, `docs/tools/unzip.md`), with a study of which program opens which password (`docs/studies/zip-passwords.md`)
- S42: public: `pdf-to-excel` (D-214 to D-216), `zip` and `unzip` with several ZIPs for email and hidden names (D-217, D-218), totals, headings over several columns and upright labels in tables. On staging: PDF to Word keeps the layout, measured page by page with Word itself (D-219, D-220, `docs/tools/pdf-to-word.md`, "How alike the pages are"); `ocr` reads vowelled books and the signs beside numbers (D-223, D-224); 54 public documents in five languages (D-225, `docs/studies/five-languages.md`); 37 icons (D-222, `docs/design/icons.md`); the guide `arabic-text` (D-226). All nine Arabic paragraphs are checked by the owner, and the counts of `repair-arabic` stand
- S43: public: every text of the site plainer, in seven languages (`docs/texts-s43.md`, rules in `docs/LANGUAGES.md`); `zip` writes AES-256 alone (D-229), `unzip` opens the ZIP inside a locked one (D-230); `ocr` and the pages for scans (D-231, D-232); `pdf-to-text` in half the time; contents pages in order (D-234); PDF to Word keeps the layout, and that is chosen (D-236, D-237). On staging: `edit-pdf`, text and the order of pages in one tool (D-235, `docs/tools/edit-pdf.md`). `bench:pages` judges slow computers fairly (D-233)
- S44: public: PDF to Word keeps the number of pages far more often, form W-9 is whole (D-248); `ocr` leaves out one more stray line (D-244); groups of the home page at full width (D-245). Merged, not public yet: forms open in Safari whatever their size (D-249), every stroke of a signature is drawn there, a drawn signature can be saved as a file (D-242). On staging only: `edit-pdf` signs, turns, deletes and fills in forms, in seven languages (D-238 to D-241); tables in scans and `pdf-to-excel/scan` (D-243, `docs/tools/scan-to-excel.md`). Study, nothing built: changing text that is in a file, `docs/studies/edit-text.md`
- S45: public: forms open in Safari whatever their size, every stroke of a signature is drawn there, a drawn signature can be saved as a file; PDF to Word keeps the number of pages in all 55 public files (D-258). Checks: one table for what a change needs, passes that are remembered, a second try alone, no clock in unit tests, every tool with a file of real size (D-253 to D-256). On staging only: `edit-pdf` shows all pages, selects, copies and searches text, draws, stamps and makes QR codes, changes a line of the file, adds pages of other files and saves some (D-251, D-260 to D-262); tables in scans mend single signs by the cells beside them and name a scan in another language (D-259). A study: `docs/studies/builder.md`
- S46: public: the order of numbers in Arabic lines that break (D-273), no words of failure in the HTML (D-274), a limit for noisy pages in `ocr` (D-272), each reader with an engine of its own (D-271). Checks: batches run on Linux before their pull request, an unsteady test needs a cause before a tool goes public, lanes that change one tool are joined early (D-269, D-270, `scripts/lanes/`). On staging only: `edit-pdf` with marks along words and "Comments" (D-275), more options at the save and cropping (D-276), a similar font of ours (D-277), looked at in Acrobat (D-268); dates and a second language in scanned tables (D-278). `ROADMAP.md` rewritten (D-264). Studies: `docs/studies/forms.md`, `docs/studies/edit-images.md`, `docs/studies/printing.md`
- S47: public: `fill-form` never writes a typed password into the file (D-280), draws a chosen Latin entry, and keeps frames and backgrounds (D-281); a key in a grid of pages acts on the page with the focus (D-282); one sentence on tool pages for readers without scripts. On staging only: `edit-pdf` in the look of the owner's design pack, in a window of its own with tools in place of tabs (D-283 to D-287, D-291, D-292), the new home page and its card "Open a file" (D-289, D-290, D-293), a set of parts for every tool with a page that shows them all, `/en/parts/` (D-288, `docs/design/parts.md`)

## Tools against the definition of done

The criteria are those of `SPECS.md` 11.2.

| Tool | Met | Pending |
| --- | --- | --- |
| `merge` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4, corpus pass rate: not run, because the test library is empty.** The tool counts as done only after that |
| `split` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `extract-pages` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `delete-pages` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `reorder` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `rotate` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `compress` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. The corpus run checks every file: never larger, same pages, same text |
| `compress-to-size` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `images-to-pdf` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `pdf-to-images` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `resize-image` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `protect` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `unlock` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `sign` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `add-text` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `fill-form` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `flatten` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `watermark` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `page-numbers` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `header-footer` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `crop` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `metadata` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `repair` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `convert-image` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `compress-image` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `pdf-to-text` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `crop-image` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `bates` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `compare` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `redact` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `inspect` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above |
| `repair-arabic` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. In English and Arabic only. No person has read its Arabic texts yet |
| `ocr` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. Public since S43. Tried on 20 public Arabic scans against readings made by a model |
| `pdf-to-word` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. Its pages for scans and "Keep the layout" are public since S43 |
| `pdf-to-excel` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. Public since S42. Five files of S41 opened in Excel without a complaint, none of S42 was tried yet |
| `zip` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. Public since S42, writes AES-256 alone since S43. Not tried on a Mac, a phone or Windows 11 |
| `unzip` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. Public since S42, in English and Arabic |
| `edit-pdf` | 1, 2, 3, 5, 6, 7, 8, 9, 11 | **4**, as above. On staging only until the owner says otherwise (D-250, D-289). Memory for 200 MB, limit 760: up to 748 MB |

## In progress

Nothing.

## Next up

| Session | Scope |
| --- | --- |
| S48 | What the planning chat finds in the new look. The first step of building forms (`docs/studies/forms.md`) without a tab of its own, with what `inspect` says about sums. Removing images of a file (`docs/studies/edit-images.md`) |

### Candidates from the keyword research

Not tasks yet. See `docs/KEYWORDS.md`.

- Further sizes in pixels seen in suggestions: 200x200, 400x400, 1920x1080.

### Carried to later sessions

- The layout of the editor on a phone for the other tools with a preview, and fifteen smaller points of their look: `docs/studies/other-tools.md`.
- `fill-form`: a drop-down list that takes typed words takes none; a list that is always open shows only the chosen entries; a password field without a place on any page keeps what it held.
- `loadImage` of the engine holds a picture twice. `compress` is mended (`own-image.ts`); the same call stands in `redact/index.ts` and `repair.ts`.
- `inspect` does not report a file that asks to be printed when it opens by the action "Named, Print".
- A service worker, after launch (D-080).
- Look into the spaces that pdf.js drops between Arabic words of the text we write. No date (D-096).
- Test on real phones, with `docs/PHONE_TEST.md`. The mobile limit of 60 MB per job is provisional until then (D-025).
- Results stay in memory. SPECS 5.3 asks for the Origin Private File System for large files; merging 200 MB works without it.
- The grid shows thumbnails for one file only. Merge still shows the first page of each file. A grid of the pages of every file in merge is deferred by the owner.
- Candidate next to that grid: the files of merge as tiles with a large picture of their first page, as `docs/design/mix2-tool.html` shows them. Not built.
- Compression: MozJPEG was measured in S11 and not adopted (D-068). Worth another look only with real photographs from the test library. See `docs/spikes/S11-jpeg-encoder.md`.

## Staging

Deployed from this computer with `pnpm deploy:staging`, which ends with the short checks on GitHub (D-031, D-162). `pnpm test:live`, or the workflow "Live checks" on GitHub, started by hand, checks all of it. Kept out of search engines.

- Shell: https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/
- Tool: https://pdf-tools-staging-tool.pdf-tools-staging.workers.dev/

## Launch checklist

The site went live on 2026-12-24 (S18). What is still open here did not hold the launch, by decision of the owner (D-099).

The steps are in `docs/LAUNCH.md`.

- Done: the owner has approved the privacy page and the terms, in both languages (2026-12-24). By the owner's report, a lawyer they know found both fine. That is the owner's report, not a written legal opinion (D-094).
- **The lawyer confirms the wording of the governing law**, in both languages. Open (D-095).
- Done: name, domain, operator, contact address and governing law are in `scripts/deploy/production.env`.
- The operator stays `unseenkit.com` only while everything is free (D-093).
- "Always Use HTTPS" is on at Cloudflare, which redirects plain http. The files of the site cannot do that. `Strict-Transport-Security` is sent by itself in production.
- Network Error Logging stays on at Cloudflare (D-101). If it is ever turned off, remove the sentence about its reports from the privacy page in the same change, in both languages.
- Done: `pnpm deploy:production --dry-run` passed with the real values on 2026-12-24. The real deployment runs every check again.
- Email obfuscation, automatic web analytics and Rocket Loader are off at Cloudflare. Otherwise the privacy page is not true.
- Done: `pnpm check:zone` said "right" for every setting of the domain on 2026-12-24, just before the launch.
- Done: the live checks of the public site passed on 2026-12-24 (`pnpm test:live:production`, or the workflow "Live checks"). After every deployment the short ones run on GitHub, and all of them once a week.
- Ads: `docs/LAUNCH.md`, "When ads start". The privacy page, the policy and the footer follow from the flag.
- Keyword research with titles and addresses adjusted to it: done in S13, see `docs/KEYWORDS.md`.
- Connect Google Search Console and Bing Webmaster Tools at launch. Done by the owner through a DNS record, not the meta tags. Review the real queries against `docs/KEYWORDS.md` four to six weeks later.

## Owner tasks

| Task | Status |
| --- | --- |
| Collect the test library, see `docs/TEST_LIBRARY.md` | Ready to start: the commands exist |
| Run the competitor test, see `docs/COMPETITOR_TEST.md` | Ready to start with the quick round: `pnpm competitor:kit --quick`, then 40 uploads by hand |
| Test staging on real phones, see `docs/PHONE_TEST.md` | Ready to start |
| Choose the public name and domain | Done: UnseenKit, `unseenkit.com` (D-090, D-091) |
| Have the privacy page and the terms reviewed by a person with legal training | Done by the owner's report: a lawyer they know found both fine. No written legal opinion (D-094) |
| Read and approve the privacy page and the terms | Done on 2026-12-24 (D-094) |
| Have the lawyer confirm the wording of the governing law | Open (D-095) |
| Set the four settings of the domain at Cloudflare, see `docs/LAUNCH.md` step 3 | Done on 2026-12-24, checked with `pnpm check:zone` |
| Add the redirect rule from `unseenkit.com` to `www.unseenkit.com`, see `docs/LAUNCH.md` step 2 | Done, seen working on 2026-12-24 |
| Verify the site with Google and Bing, see `docs/LAUNCH.md` step 10 | Done through a DNS record |
| Apply to Google AdSense | Applied. Google checks `ads.txt` (D-102). No ads are on |
| After approval: Auto ads off, nine ad units, the European message, see `docs/LAUNCH.md` | Waits for Google |
| Decide whether `tool-side-lower` is on from the start | Done: off, to be revisited with real income data (D-107) |
| Try to break `redact` on staging, see `docs/tools/redact.md`, "Trying to break it". Then decide on publishing it (D-114) | Done: nothing found under the boxes, so it is published (D-123) |
| Read the Arabic of the new tools, see `docs/sessions/S22-texts.md` | Done: corrections made in S23 |
| Read the Arabic of `crop`, `crop-image` and `header-footer`, see `docs/sessions/S23-texts.md` | Ready to start |
| Read the new sentences of S24, see `docs/sessions/S24-texts.md` | Ready to start |
| Read the Arabic of S25, see `docs/sessions/S25-texts.md`, with the changes in `docs/sessions/S26-texts.md`. This covers the texts of S23 and S24 too. The About page is approved | Ready to start |
| Install the site once on a phone and on a computer, in both languages | Ready to start |
| Try the new split on a real phone, and read its Arabic, see `docs/sessions/S27-texts.md` | Ready to start |
| Have samples of the Spanish tool pages and interface checked by the planning chat. Then say whether Spanish goes public | Done: public since S30 |
| Have the content folders `pt`, `fr`, `de` and `it` checked by the planning chat, with the unsure sentences in `docs/sessions/S30-report.md`. Then say which of them go public | Done: public since S31 |
| Try the new layout on a real phone, above all the viewer with two fingers | Ready to start |
| Check three Arabic paragraphs again, WHA75, p1ar and pub-450 | Done on 2026-12-30: all nine are right |
| Check the truth for PDF to Word, 21 pages: `arabic-check\truth.html` on the owner's computer | Ready to start |
| Open the Word files in `spike-files\word\s39` and `spike-files\word\s40` in Word | Done by script in S41 for all 70 files: no message, no repair (D-205). A look at how they read is still welcome |
| Mark the lines of 13 scanned pages: `arabic-check\ocr.html` | Read by the owner on 2026-12-30: the words are good, the signs beside numbers were not, and were corrected in S42. No marks file |
| Open the five files in `spike-files\excel\s41` in Excel | Done on 2026-12-30, without a complaint. Four files made since the corrections are in `spike-files\excel\s42`: ready to start |
| Open a ZIP with a password, and one that hides its names, on a Mac, an iPhone, an Android phone and Windows 11: `spike-files\zip\s42`, the password is in `password.txt` there | Opened once by the owner on this computer. Other devices: ready to start |
| Compare Word files of the new layout with their PDFs: eight pairs in `spike-files\word\s43`, made before the publication | Ready to start |
| Read the Arabic of the guide `arabic-text`, on staging | Ready to start |
| Read `docs/texts-s43.md`: every text that changed, before and after, English beside Arabic | Ready to start |
| Look at three Word files of S44 beside their PDFs: form W-9, the growth chart of the CDC, a book of the FAO, in `spike-files\s44-d\after` | Ready to start |
| Look at the pictures of changed text in `spike-files\s44-c`: `cut-2`, `missing-1-word`, `missing-1-line`, `arabic-2`, `arabic-2-ours` | Ready to start |
| Read the texts of the editor in Arabic, Spanish, Portuguese, French, German and Italian, on staging | Ready to start |
| Count the tables in 14 scanned pages: `arabic-check\tables.html`. The button there saves the marks as a file. Then decide whether tables in scans go public | Ready to start |
| Read 50 changed Arabic lines: `arabic-check\lines.html`. The button there saves the answers as a file | Ready to start |
| Look at four Word files before and after S45: `spike-files\s45-e` | Ready to start |
| Compare the new screens with the design pack: `spike-files\s47-ui\index.html` | Ready to start, first of all |
| Try the editor on a real phone: 32 steps in `spike-files\s47-ui\phone-test.md` | Ready to start |
| Read the new texts, before and after, English beside Arabic: `spike-files\s47-ui\texts-s47.md` | Ready to start |
| Put Arabic scans and phone photos into `spike-files\ocr\owner`, some with ٠ to ٩ | Ready to start |
| Decide on libpng and libtiff, inside the Tesseract binary | Done: allowed (D-195) |
| Read the Arabic of the new tool, the new questions and the 12 changed descriptions, see `docs/sessions/S15-texts.md` | Done: approved with four changes, made in S16 (D-096) |
| Choose the operator name, a public contact address and the governing law | Done (D-093, D-095) |

## Open questions

| ID | Question | Resolve by |
| --- | --- | --- |
| Q-001 | MuPDF WASM single-threaded performance at 100 MB and 2,000 pages | Resolved in S03: met on desktop in all three browsers, about 2 seconds at most. Real phones and real files still to be tested. `docs/spikes/S03-mupdf.md` |
| Q-002 | Cross-origin tool frame isolation on Chromium, Firefox and WebKit | Resolved in S03: the frame is sealed in all three. A hostile shell script can still replace the frame with a copy, see P-005. `docs/spikes/S03-isolation.md` |
| Q-003 | Best method for compress-to-size | Resolved in S08: pictures brought down by MuPDF and encoded as JPEG in the worker, a fixed ladder of resolution and quality searched in at most five versions (D-041). `docs/spikes/S08-compress.md` |
| Q-004 | Job gateway language | Phase 2 |
| Q-005 | OCR model selection | Phase 3 |
| Q-007 | Licences inside the MuPDF binary that the policy does not list | Resolved: allowed (D-021, D-022, D-023) |
| Q-006 | Zlib and IJG licences | Resolved: allowed (D-016) |

## Pending owner decisions

See `DECISIONS.md`, section Pending.

## Known issues

- Merge drops the tagged-PDF structure (what screen readers use) and attachments, and may show optional-content layers that were hidden. See `docs/tools/merge.md`.
- `pdfjs-dist` bundles GPL-2.0-only fonts that must not be shipped; see `docs/THIRD_PARTY.md`.
- When the pnpm pin changes, run the install with pnpm 12 or later. An older global pnpm does not record the pin in `pnpm-lock.yaml`, and CI then fails. The owner machine now has pnpm 12.
- Playwright's Windows build of WebKit never moves focus to links with Tab, so the Tab-order test is skipped there. It runs on Linux in CI.
- Security software on the owner computer adds a script to unencrypted pages in Firefox. The zero-network test ignores that host outside CI only. It also intercepts Firefox's https traffic to staging and rewrites its policy, so `pnpm test:live` fails in Firefox there. Firefox is checked against staging on GitHub instead.
- workers.dev also answers plain http, and no setting there redirects it. Browsers never ask for it, since `.dev` names are https-only in them. Playwright's Windows WebKit does not know that, so the live https check skips it.
- For up to two and a half minutes after an upload Cloudflare gives some requests the version before. A page from before still finds its scripts for seven days (S30), and a new page finds its own, which are uploaded first (S31)
- The connection of the owner computer to Cloudflare lost 2 to 7 of 40 requests in S30, while GitHub lost none. Smoke checks from there fail by time limits that change from run to run. They decide nothing: each deployment is checked on GitHub (S31)
- Cloudflare's browser check on workers.dev cannot be turned off and may turn away some automated clients.
- The Windows build of WebKit cannot create OPFS files in tests, so that check finds nothing there to protect.
- Chromium's emulation of a phone's screen density lays out frames of other origins too narrow. The mobile test profile uses density 1. Checked with a real density: not a fault of the site.
- Cloudflare adds `NEL` and `Report-To` headers on workers.dev, so some browsers report failed connections to it. It cannot be turned off there, and stays on for the public site too (D-101). The privacy page says so.
- `pdf-to-text`: small tables without lines can come one column after the other. A few short texts that are drawn twice still come twice (EIA outlook, pages 24 and 29; `cb4474ar`, page 238). «أكثر» on the Jordan page reads «أكب», since the font calls its three dots "ر". See `docs/tools/pdf-to-text.md`.
- `pdf-to-text`: "carrying ou t" in the UN Charter reads worse than before S42, for about 1,900 right spaces elsewhere. Words that a page or column ends in the middle often stay parted. See `docs/studies/five-languages.md`.
- Text recognition: of numbers in ٠ to ٩ about one in four is wrong or missing on clean pages and one in two on poor scans, most of all in dense tables. On 13 real scans 480 of 627 numbers, 16 of 18 percent signs and 59 of 73 decimal numbers are right, held against what a model read, and 67 numbers come out that are not on the page. Small old digits, codes of WHO and stretched letters are read badly. Very pale print is darkened first, and 9 of 224 pictures lose one or two words by that. A page with vowel marks takes three times as long. Pages on their side are not read. No phone photo was tried. See `docs/tools/recognition.md` and `docs/tools/ocr.md`.
- PDF to Word: the check names 34 pages of the public files. A third of the tables without tags are not found. Close columns can come as one. Lists with ١ ٢ ٣ show 1 2 3 in Word and in LibreOffice. See `docs/tools/pdf-to-word.md` and `docs/tools/pdf-to-blocks.md`.
- The editor, on staging: Arabic lines are refused. Where a letter is missing in the font of a line, a similar font of ours takes the line, and Cambria, Garamond, the usual style of Courier New and bold Verdana have none (D-277). No printing, and web links only show their address, since the sandbox of the frame allows neither. Marks along words are not moved (owner). A new signature can land on print, since only placed things count as taken (D-287). Between 768 and 1,023 pixels it is not quite the layout of a desktop: no arrows for pages, and the zoom as a menu only. Nothing was tried on a real phone or with a real pen.
- In Arabic text of `add-text` a number such as "2026-17" can stand as "17-2026" in the middle of a line and the other way round where a line begins. Seen in `shapeText` alone (`packages/pdf-core/src/text/shape.ts`), S45.
- PDF to Word with the layout: all 55 public files keep their number of pages. Still wrong: photos of WIPO 450 keep a white ground and some of its large letters are missing or too dark; a heading of FAO ca9692 (page 318) stands twice; text at an angle is left out (cb4474); charts of a scan behind an unseen text layer are left out by design. Crowded pages are not named before the button (D-237). Tried in Word alone: LibreOffice is not on this computer.
- Scans to Word: on poor Arabic scans almost no headings are found. On the public site few tables stay tables (7 of 24 on clean pages that are not Arabic, 3 of them with the right cells). On staging 33 of 42 tables on real scans are found, 22 with the right rows and columns, counted by a model and with rules made on the same pages. On pages kept aside three things that are no tables came out as tables. Most misread digits stay wrong in the Excel file, above all sums in old Arabic scans. A noisy page can keep the recognition busy for half an hour (`it-entrate-2003`), also in the public `ocr`. Bold, italic and images inside a scan are lost. See `docs/tools/scan-to-word.md` and `docs/tools/scan-to-excel.md`.
- Tables in PDF to Word and PDF to Excel: the name of the first column is in no cell on 15 pages of one file of Jordan, upright names of regions on five pages of FAO ca9692ar. The check names them. It does not name `mcs2024` page 14, where a head that comes again is taken for the header of the page. About 5 of 39 pages that it names for Excel are named without reason. See `docs/tools/pdf-to-blocks.md`.
- PDF to Excel: 12,520 cells with a digit stay text in the public files, 23,489 in S41. Charts with grid lines are read as tables. Tables without lines are often missed. See `docs/tools/pdf-to-excel.md`.
- ZIP: which passwords open on a Mac, on phones and in Windows 11 is not known for sure, see `docs/studies/zip-passwords.md`.
- A copy from `repair-arabic` is a little larger than the file, since the old tables stay in it, unused, and `inspect` names an earlier version there (D-196). It leaves digits alone where the pages write no 4, 5 or 6 with a font, since nothing decides there.
- Cropping hides and does not delete. The pages say so. `redact` deletes.
- Filling in a form of both kinds (AcroForm and XFA) removes its XFA part. A form of XFA alone cannot be filled in. See `docs/tools/signing.md`.
- The engine alone gives Arabic text in the wrong order. `packages/reading` puts it right for `pdf-to-text` and `compare`, measured on made-up files only. What stays wrong is in `docs/tools/pdf-to-text.md`.
- Safari before 16.4 has no canvas in workers. There the page stands still for about 3 seconds while a PNG of 12 megapixels is made.
- Text that our tools write is in reading order in the file, but programs that copy it guess the order anew. In Chrome most words now come out right (S39, `docs/tools/stamps.md`), but not in a watermark that is turned. PDFium also turns brackets around in Arabic lines, pdf.js (Firefox) drops spaces between Arabic words, and MuPDF reverses Arabic-Indic digits. See `docs/spikes/S10-text.md`.
- The white background of `add-text` covers and does not delete. The tool and its page say so.
- Live checks can fail when one request to workers.dev is lost. After S12 part C, one page had no address in its tool frame: the only script of that page had not arrived. S13 reproduced the exact picture on staging by dropping that request, by answering it with a 503 and with the wrong type. Ruled out: a message lost in the handshake (it never began), and a frame that is ready before the page listens (the page listens first, then sets the address; the script of the frame runs before its load event). Visitors now get "Try again" (D-075). Which of the three it was cannot be told: repeating a run on GitHub deletes its recording, so start a new run instead.
- Playwright's WebKit on Windows rarely stops drawing a page for 10 seconds or more, and the test that waits for it fails. Seen once in S10 and three times in S12, always while the test had the browser offline. The recording shows the tool in view, with nothing going on. 320 repeats of the same tests passed, and CI on Linux never showed it, so the cause is not known. Seen again in S14, in the measurement of pictures, which waits for a drawn page for five seconds at most and then goes on. Such a deployment stops and can be started again.
- `pnpm test:live` cannot pass in Firefox on the owner's computer while Kaspersky puts its script into pages: the page never comes to rest (S25). The workflow "Live checks" on GitHub is the one to trust.
- `bench:mobile` is at the edge of its budget for the first thumbnails of 200 pages (820 ms): 792 to 841 ms, the same before and after S25. A run can fail by chance.
- Rarely, a test browser stops drawing for 10 seconds right after a test takes it offline, and the test fails. WebKit on Windows did so again in S23 (a watermark, once in 6,075 tests; 24 repeats passed). Chromium on GitHub does it too, in the tests of `split`: once on 2026-12-24 and twice on `main` in S23, after #71 and #72. The recordings show the last picture within 0.1 seconds of going offline, while the page was scrolling. 40 repeats passed here, before and after S23. The cause is not known. S24: cause still not found. `expectNoNetwork` now checks that the browser draws, tries again, and at last skips the test with a note (D-127). It covers a stall at the moment of going offline, not one that begins later.
- Typing in `add-text`: the 39 to 124 ms measured before were a flood of keys without a pause, for which Chromium holds back timers. At 100 keys a second the longest stall is 24 ms (D-126).
- Real ads and the real consent message were not seen yet: Google shows them only after its approval. Google's consent message has no Arabic.
- Nothing was tested on a real phone. The guide is ready: `docs/PHONE_TEST.md`.
- MuPDF repairs most damaged files, but not one that is cut off inside a dictionary. The other tools refuse such a file and lead to `repair`, which opens it.
- Compression leaves pictures in indexed, Lab, Separation and DeviceN colour, and pictures with colour-key masks, as they are. Their savings come from the structure only. See `docs/tools/compress.md`.
- A file that compression cannot make smaller comes back exactly as it was, so a file that needed a password keeps its own encryption, which may be older than AES-256 (D-043).

## Metrics

Filled in once the test library has files.

| Metric | Value |
| --- | --- |
| Tools done | 0 of 37 built. Each waits for its corpus run |
| Corpus pass rate | n/a |
| E2E pass rate | n/a |
| Arabic extraction CER | n/a |

## Session log

| Session | Date | Branch | Outcome |
| --- | --- | --- | --- |
| S00 | 2026-12-21 | main | Done: public repo created, licence and ignore rules added, documents pushed |
| S01 | 2026-12-21 | s01-scaffold | Done: workspace, config, site, tests, licence check, CI and identity guard in place |
| S02 | 2026-12-21 | s02-shell | Done: bilingual shell, tool registry and generated pages in place, with checks in CI |
| S03 | 2026-12-21 | s03-spikes | Done: tool frame and isolation proven, MuPDF chosen as the only browser engine needed, threat model written |
| S04 | 2026-12-21 | s04-harness | Done: fixtures, golden suite, corpus commands and third-party notices in place |
| S05 | 2026-12-21 | s05-ui-merge | Done: shell policy, ad slots, tools without ads, shared tool interface and merge tool in place. Corpus criterion of merge pending |
| S06 | 2026-12-22 | s06-staging | Done: both sites on Cloudflare staging, served byte for byte with their full headers and checked on three engines |
| S07 | 2026-12-22 | s07-page-tools | Done: standalone mode removed, page grid and five page tools built, staging checked on GitHub. Corpus criterion pending |
| S08 | 2026-12-22 | s08-compress | Done: compress and compress-to-size with six size pages, merge without the bookmarks option, budgets enforced. Corpus criterion pending |
| S09 | 2026-12-22 | s09-split-reorder | Done: split built from parts, reorder by dragging pages, one password rule, All and Clear only, branches cleaned up. Corpus criterion pending |
| S10 | 2026-12-23 | s10a to s10g | Done: speed on phones, 13 tools in seven batches, related tools, home page in groups. Corpus criterion pending |
| S11 | 2026-12-23 | s11-launch-groundwork | Done: WebKit stall fixed, split by file size, drafts of the legal pages, 404 page, production build and deployment ready and tested without going live. Corpus criterion pending |
| S12 | 2026-12-23 | s12-legal-wording, s12a to s12e | Done: design "Dusk" on every page and in the tools, search for tools, places for ads with ads off, legal pages in plain language. Corpus criterion pending |
| S13 | 2026-12-23 | s13a-robustness, s13b-keywords | Done: "Try again" for a tool that does not start, steadier checks, titles and addresses from the keyword research, 14 new pages. Corpus criterion pending |
| S13c | 2026-12-23 | s13c-competitor-kit | Done: competitor test kit. The test itself waits for the owner |
| S14 | 2026-12-24 | s14a-variants, s14b-descriptions, s14c-budgets, s14d-steady-sizes | Done: exact-need pages with measured content, links and search, Arabic descriptions, enforced speed budget. Corpus criterion pending |
| S15 | 2026-12-24 | s15a-add-text, s15b-texts, s15c-checks, s15d-report | Done: tool for adding text, questions of their own for seven tool pages, steadier and faster checks. Corpus criterion pending |
| S16 | 2026-12-24 | s16a-name, s16b-texts, s16c-zone, s16d-report | Done: public name, settings, icons, check of the domain, rehearsal of the launch. Two settings of the domain must still change |
| S17 | 2026-12-24 | s17-bold, s17b-report | Done: bold text in `add-text`, on staging. Corpus criterion pending |
| S18 | 2026-12-24 | s18a-nel, s18b-launch | Done: the public site is live, from commit fdc8cf7 |
| S19 | 2026-12-25 | s19a-ads, s19b-report | Done: Google AdSense prepared, ads off on the public site and in test mode on staging |
| S19c | 2026-12-25 | s19c-side-lower, s19d-report | Done: `tool-side-lower` off, the public site published again with the signing fix, ads off |
| S20 | 2026-12-25 | s20-bold-stamps, s20b-report | Done: bold in `watermark`, `page-numbers` and `header-footer`, public. Corpus criterion pending |
| S21 | 2026-12-25 | s21a-text-only-ci, s21b-browser-phase2, s21c-report | Done: CI skips the heavy jobs for text, study of five Phase 2 tools in the browser |
| S22 | 2026-12-25 to 2026-12-26 | s22a-repair to s22i-report | Done: eight browser tools. Seven are public, `redact` is on staging until the owner has checked it. Corpus criterion pending |
| S23 | 2026-12-26 | s23a to s23g-close | Done: one layout for every tool that shows a page to work on, public. Corpus criterion pending |
| S24 | 2026-12-26 | s24-redact-public, s24a-shell, s24b-close | Done: `redact` public, previews and one layout for every tool. Corpus criterion pending |
| S25 | 2026-12-26 | s25a-texts, s25b-speed, s25c-report | Done: every text rewritten in both languages, going on with another tool, About page, favourites, a way to report a problem. Corpus criterion pending |
| S26 | 2026-12-26 to 2026-12-27 | s26-corrections, s26b-report | Done: corrections to the texts, the site can be installed, one scrollbar beside the page. Corpus criterion pending |
| S27 | 2026-12-26 to 2026-12-27 | s27-split-cuts, s27-report | Done: `split` opens on cuts between pages, its phone layout, "Tap" for a finger, public. Corpus criterion pending |
| S28 | 2026-12-27 | s28-first-visit, s28-report | Done: the other 29 tools gone through as a first-time visitor, public. Corpus criterion pending |
| S27b | 2026-12-27 | s27b-lighter-checks, s27b-report | Done: each check runs once for a change, a weekly run for the rest. Nothing published |
| S29 | 2026-12-27 | s29-ten-languages, s29-spanish, s29-report | Done: ready for ten languages, public. Spanish complete, on staging only. Corpus criterion pending |
| S30 | 2026-12-27 | s30-spanish-public, s30-languages, s30-report | Done: Spanish public. Portuguese (Brazil), French, German and Italian complete, on staging only. Corpus criterion pending |
| S31 | 2026-12-27 | s31-four-languages-public, s31-report | Done: Portuguese (Brazil), French, German and Italian public. Two uploads for a publication, checked on GitHub. Corpus criterion pending |
| S32 | 2026-12-28 | s32-id-photo, s32-report | Done: photos for documents and forms, on staging only. Corpus criterion pending |
| S33 | 2026-12-28 | s33-photo-sizes, s33-report | Done: the pages for ID photos and seven pages of photo sizes public. Corpus criterion pending |
| S34 | 2026-12-28 | s34-corrections, s34-report | Done: corrections and a fix of `metadata` public, a guarded push, a study of hidden data. Corpus criterion pending |
| S35 | 2026-12-28 | s35-inspect, s35-report | Done: `inspect` on staging only, and a check of their own result in sixteen tools, not yet public. Corpus criterion pending |
| S36 | 2026-12-28 | s36-pictures, s36-inspect, s36-report | Done: pictures keep their quality, public. Corrections to `inspect` and `redact`, on staging only. Corpus criterion pending |
| S37 | 2026-12-29 | s37-inspect-public, s37-spacing, s37-guide | Done: `inspect` public, faults in copies corrected, the first guide on staging, a study of broken Arabic text. Corpus criterion pending |
| S38 | 2026-12-29 | s38-guide-public, s38-a-corrections, s38-b-repair-arabic, s38-studies, s38-report | Done: the first guide and two corrections public, `repair-arabic` on staging, three studies. The Arabic that our own tools write waits for the owner. Corpus criterion pending |
| S39 | 2026-12-29 | s39-a-arabic-chrome, s39-b-repair-arabic, s39-zip-west-of-utc, s39-lane-a to s39-lane-e, s39-report | Done: `repair-arabic` and three corrections public, the engines of text recognition and PDF to Word built, a new rule of `repair-arabic` on staging. Corpus criterion pending |
| S40 | 2026-12-29 to 2026-12-30 | s40-0-repair-arabic, s40-lane-a-ocr to s40-lane-e-tables, s40-report | Done: the new rule of `repair-arabic`, "Try again" for files that do not arrive and two rules of `pdf-to-text` public. `ocr` and `pdf-to-word` on staging. Corpus criterion pending |
| S41 | 2026-12-30 | s41-0-word, s41-lane-a-ocr to s41-lane-e-zip, s41-report | Done: `pdf-to-word` and corrections to `pdf-to-text` and `repair-arabic` public. `ocr`, scans to Word, `pdf-to-excel`, `zip` and `unzip` on staging. Corpus criterion pending |
| S42 | 2026-12-30 | s42-tables-zip, s42-layout-ocr-icons, s42-report | Done: `pdf-to-excel`, `zip` and `unzip` public, with corrected tables. PDF to Word that keeps the layout, `ocr` on real scans, five languages, icons and a second guide on staging. Corpus criterion pending |
| S43 | 2026-12-30 to 2026-12-31 | s43-0-public, s43-batch1, s43-batch2, s43-report | Done: plainer texts, `zip` with one kind of password, `ocr` and the pages for scans, PDF to Word that keeps the layout, all public. A first frame of an editor on staging. Corpus criterion pending |
| S44 | 2026-12-31 | s44-batch1, s44-batch2, s44-strokes, s44-weekly, s44-weekly2, s44-report | Done: the layout of Word files, a stray line and the home page public. The editor with four tabs and tables in scans on staging. Forms and signatures in Safari and saved signatures merged, waiting for the owner's word to be public. A study of changing text. Corpus criterion pending |
| S45 | 2026-12-31 to 2027-01-01 | s45-guard, s45-p, s45-e, s45-batch2, s45-report | Done: what S44 left on staging and the layout of Word files public. New rules for checks. The editor as a reader, with drawing, changed lines and added pages, and better tables in scans, on staging. A study of a document builder. Corpus criterion pending |
| S46 | 2027-01-01 to 2027-01-02 | s46-p, s46-batch1, s46-unsteady, s46-batch2, s46-weekly, s46-steady, s46-report | Done: two mends for "Sign PDF", no words of failure in the HTML, numbers in Arabic lines and noisy scans public. The editor with marks, comments, cropping, more options at the save and similar fonts on staging. Batches run on Linux first. `ROADMAP.md` rewritten. Studies of forms, images and printing. Four faults of the public site wait for the owner |
| S47 | 2027-01-02 | s47-b, s47-batch1, s47-batch2, s47-weekly, s47-texts, s47-report, s47-close | Done: three faults of "Fill in PDF form" and plain faults of the look public. The editor, the home page and the parts of every tool rebuilt after the design pack, on staging. Open: **first the speed of the new home page** (main content in 2,004 and 2,044 ms on GitHub, budget 2,000, so a pull request can be red), other tools on a phone in the layout of the editor (`docs/studies/other-tools.md`), and the test on a real phone by the owner |
