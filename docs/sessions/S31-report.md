# Session report: S31 Four languages public, and a calmer publication

- Date: 2026-12-27 to 2026-12-28
- Branch: s31-four-languages-public, s31-report
- PR: https://github.com/RMK90/pdf-tools/pull/96 (merged), https://github.com/RMK90/pdf-tools/pull/97 (merged)
- Commit range: 57c8c7a..0c04268, and the commits of the last pull request

## Summary for owner
- Portuguese (Brazil), French, German and Italian are public at www.unseenkit.com, with your corrections and without ads. The site now has seven languages.
- German "flatten" is now "PDF glätten", with your address, title and questions.
- A publication now uploads the new scripts first and the new pages about two and a half minutes later. So a new page always finds its script.
- After each publication GitHub checks the site, and the command waits for the answer. If staging is red, the public site cannot be published.
- Both checks were green at the first try. Your computer's connection no longer decides anything.
- The known failure of the weekly run is gone: all live checks of the public site passed.
- One thing to decide: some picture pages, in every language, describe leaves, hair or grass that our test pictures do not show. See "Questions".

## Completed
| Task | Evidence |
| --- | --- |
| A1 to A5. Corrections | `packages/i18n/src/content`, `messages`, `legal/about`. Those done differently are listed below |
| A1. Google's own titles, also in Spanish | Read from Google's page with `hl=` for each language on 2026-12-27 |
| A3. "PDF glätten" | `content/de/flatten.ts`, address `pdf-glaetten`, `docs/KEYWORDS.md` and the names file |
| A3. No heading breaks inside "PDF-Tools" | `HeadingText.astro`, also in the tool. Test on four pages at 320, 768 and 1280 px |
| Banned words approved | The rule is written down (D-164). "Simplement" for "only" passes the test, and one text now says "Einfache Tabellen" |
| B. Four languages public | Commit 0c04268, `SITE_LOCALES=en,ar,es,pt,fr,de,it`, `FEATURE_ADS=false` |
| C. New scripts before new pages | `scripts/deploy/new-files.ts`, `answers.ts`, with unit tests. On the public site 242 files went first, and the old version still answered some requests 13 seconds later |
| C. Smoke check on GitHub | `scripts/deploy/github-check.ts`, `live.yml`. Part of `pnpm deploy:staging` and `pnpm deploy:production`. `pnpm check:deployed staging` or `production` runs it again |
| C. Red stops the publication | `deploy:production` refuses a version whose check of staging is missing, unfinished or red (unit tests) |
| C. Weekly live checks | Every page in Chromium. Firefox and WebKit open each tool once, and the home and About pages in every language: `live/sample.ts` |
| C. WebKit test that counted the engine file twice | It happened again in the last pull request, in `rotate`, so I looked into it. The fault was in the test: it clicked through to a tool page and then opened the same page once more. The page loads the engine by itself when idle, so sometimes both copies asked for it. With a pause in between, 15 of 15 failed, and after the correction 15 of 15 passed. The site was right all along, so no line in "Known issues" is needed |

**Real minutes, from finished work to public:** 35, and 38 until GitHub had checked it. The tests before the push took 9, CI 12, staging with its check 8, the public site 8 with its check. Of these, each publication waits 2.5 minutes for the new scripts.

**Weekly live checks with seven languages:** 8 minutes, 22 before.

### Public addresses
All start with `https://www.unseenkit.com`

| Language | Addresses |
| --- | --- |
| pt | `/pt/`, `/pt/juntar-pdf/`, `/pt/comprimir-pdf/`, `/pt/achatar-pdf/`, `/pt/redimensionar-imagem/comprimir-imagem-para-70kb/` |
| fr | `/fr/`, `/fr/fusionner-pdf/`, `/fr/compresser-pdf/`, `/fr/proteger-pdf-mot-de-passe/`, `/fr/caviarder-pdf/` |
| de | `/de/`, `/de/pdf-zusammenfuegen/`, `/de/pdf-glaetten/`, `/de/pdf-in-bild/`, `/de/pdf-seitenzahlen-einfuegen/` |
| it | `/it/`, `/it/unire-pdf/`, `/it/comprimere-pdf/`, `/it/firmare-pdf/`, `/it/numerare-pagine-pdf/` |

### Corrections done differently, or with more than you asked
| Where | What | Reason |
| --- | --- | --- |
| Google's title, all | The titles are in, but no visitor sees them yet | The link stands only on the privacy page with ads, which exists in English and Arabic. Those two keep their approved text. The French and German titles say "we", as Google does |
| de `flatten` | "Kann ich das rückgängig machen?" is gone. Its answer joined the one about a PDF editor | A page has as many questions as the English one, and yours are two |
| de `flatten` | "PDF glätten für den Druck?" also says that transparencies and layers stay as they are | In printing, the word can mean flattening transparencies, which the tool does not do |
| pt `resize-image/70kb` | Numbers only | I opened both results. The test pictures show nothing but coloured circles |
| pt About | The link text changed, not the sentence | "a partir desta versão do código-fonte" |
| de, fr phrases for searches | Five no longer stand in a sentence, but the search on the home page finds them | They fitted only when bent: two in German, three in French |
| fr | "écartée" became "exclue" as well | The same word, in what a screen reader says |
| it `picture-sizes` | "La foto tranquilla" also changed in three more lines. The heading and the note above the figures are shorter | The label was gone. The pages were one point too alike for our own test |
| it `compress-sizes` | "I due lati del documento", not "del foglio" | There "carta" was the identity card |
| it `pdf-to-text`, de `pdf-to-text` | "Headings in two languages" is gone from "Good to know" | It came from the English page beside Arabic too. You named it for German |
| it `watermark` | "Livello" stays for above or below the page | You named only the label above "Leggera / Bilanciata / Forte" |

## Not completed or deferred
None

## Test results
- Last weekly run: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093
- Before the push, `pnpm test:changed`: browser tests 2315 passed, 8 skipped, 25 failed. See "Risks"
- CI of the pull request: https://github.com/RMK90/pdf-tools/actions/runs/52159230063, browser tests 5265 passed, 31 skipped
- Smoke on GitHub, staging: green, https://github.com/RMK90/pdf-tools/actions/runs/52161255321
- Smoke on GitHub, public site: green, https://github.com/RMK90/pdf-tools/actions/runs/52162203825
- All live checks of the public site: 845 passed, 9 skipped, https://github.com/RMK90/pdf-tools/actions/runs/52162538437

## Dependencies added or changed
None

## Decisions made this session
- D-161 to D-165 in `DECISIONS.md`. The details in them are mine: the live version is built again from its commit and compared with its published digests, the new scripts get 2.5 minutes at least, and the weekly sample
- The time limit of the live checks went from 45 minutes to 30

## Questions for owner
### Blocking
None
### Non-blocking
- The page for images to 20 KB says in all seven languages that leaves and hair run together. The one for 500 KB says in most of them that you must look closely at grass or fabric. Our test pictures are made by a program and show only circles. The numbers are measured, these words are not. Shall I reduce them to what was measured, or do you have two photos of your own for the measurement?

## Rule conflicts or risks noticed
- **I pushed the branch before noticing that the local run had failed.** All 25 failures were one test, which compares the commit named on the page with the current one, and I had committed documents while it ran. After a new build that test file passed, 148 of 148, and CI passed in full before the merge
- For some seconds after a publication a new page can still show the older tool. It has its own scripts, so it starts

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains.

## Suggested next session
- The words on the picture pages, as you decide above
- Persian, the second language from right to left
- Look at Search Console for the new languages after four to six weeks, first at "PDF glätten"
