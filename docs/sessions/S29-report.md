# Session report: S29 ready for ten languages, and Spanish on staging

- Date: 2026-12-27
- Branch: s29-ten-languages, s29-spanish, s29-report
- PR: https://github.com/RMK90/pdf-tools/pull/90 (merged), https://github.com/RMK90/pdf-tools/pull/91 (merged), and a last one for this text
- Commit range: 3969a50..0b5e8c8, and the closing pull request

## Summary for owner
- The site can now take more languages. This groundwork is on the public site since 14:29 UTC, with ads off, in English and Arabic as before.
- Spanish is complete, on staging only: 30 tools, 27 pages for an exact need, the home page, the About page and every button.
- With three languages the switch in the header is a menu. The public site, with two, keeps its one link.
- The privacy page and the terms stay in English and Arabic. The Spanish pages lead to the English ones and say so.
- From "work finished" to live and checked took 26 minutes for the public site.
- In the first seconds after publishing, some visitors can still get the old version, and a tool may need a reload. It settled within a minute.
- For you to do: have the planning chat check the Spanish samples (addresses below, all texts in `docs/sessions/S29-texts.md`), then say whether Spanish goes public.

## Completed
| Task | Evidence |
| --- | --- |
| A1. One folder of content and one list of addresses per language | `packages/i18n/src/content/<locale>/`, `packages/tools/src/addresses/` |
| A2. The frame loads the words of its page only | `e2e/frame-words.spec.ts`. 41 KB in English and 64 KB in Arabic |
| A3. No "English, or else Arabic". Words drawn into a PDF for each language | `packages/i18n/src/drawn.ts`, `apps/tool-frame/src/stamping.test.ts`, `stamp-plan.test.ts` |
| A4. No sentence built from pieces | One message with `{page}`, or `Intl.ListFormat` |
| A5. A test finds every quoted label | `apps/web/src/lib/page-writing.test.ts`. It found stale quotes on five pages, now corrected, see below |
| A6. A menu without a script. hreflang, sitemap, manifest and share pictures follow `SITE_LOCALES` | `LanguageSwitcher.astro`, `e2e/pages.spec.ts` |
| A7. Search without accents, "also cover" words for each language | `e2e/shell.spec.ts`, and a unit test for every phrase |
| A8. Tests and scripts ask the list. Rules for each language | `apps/web/src/lib/writing-rules.ts` |
| A9. What runs when, with more languages | `docs/TESTING.md`, "A language more", and `docs/LANGUAGES.md` |
| A10. `convert-image` starts with JPG, or PNG when every file is a JPG. Never WebP | Tested |
| B. Spanish, complete | `pnpm i18n:check`: all text is complete in en, ar, es |
| B. Labels at 320 pixels, every tool with a file and with its result | `e2e/new-language.spec.ts`. It found one fault: long buttons squeezed the field of pages to 42 pixels. They now go below it |
| B. Texts side by side, and where Spanish needed another structure | `docs/sessions/S29-texts.md` |
| B. Names file merged into `docs/KEYWORDS.md`, the test reads the language from a column | `docs/KEYWORDS.md`, "Spanish" |
| Session log rows for S27 and S28 | `PROJECT_STATE.md` |

**Spanish on staging, five pages to look at:**
- https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/
- https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/comprimir-pdf/
- https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/comprimir-pdf-a-un-tamano/comprimir-pdf-a-1mb/
- https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/quitar-contrasena-pdf/
- https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/es/encabezado-y-pie-de-pagina-pdf/

**Real minutes, the first measured publication since S27b.** Part A, from the last commit to the public site checked: 26 minutes (18:04:36 to 18:30:38, local time).

| Step | Minutes |
| --- | --- |
| `pnpm test:changed`, all of Chromium, because the texts are in every page | 9 |
| CI of the pull request | 10.5 |
| Staging: deployment, smoke check, one check repeated | 3.5 |
| Public site: deployment, smoke check, and once more | 2.5 |

Part B took 28 minutes to staging, because CI failed once. From the fix on it was 14.

**What a language adds:** 139 tests in Chromium, 51 in the phone profile, 12 each in Firefox and WebKit, one in dark. That is about two minutes of machine time, and 0.1 to 0.3 minutes of waiting. My estimate for ten languages is under 15 minutes for a pull request.

**Banned Spanish words, proposed:**
- They sell: fácil, fácilmente, simplemente, sencillamente, cómodamente, rápidamente, sin esfuerzo, sin complicaciones, en segundos, al instante, potente, intuitivo, perfecto, de forma sencilla, de forma rápida
- One side of the ocean only: ordenador, computador, computadora, móvil, celular, fichero, vosotros, pulse, pincha, cliquea
- Not "tú": usted, ustedes, haga clic, seleccione

**Changed for visitors of the public site in Part A:** quoted button names corrected on four Arabic pages (compress, crop, extract pages, rotate) and on the page for 480 x 640 in both languages, and the starting format of `convert-image`.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| A reader of Spanish | Nobody here reads it. I proofread it, which is no second pair of eyes | The planning chat checks samples |

## Test results
- Last weekly run: green, https://github.com/RMK90/pdf-tools/actions/runs/52112895093
- Before the push, `pnpm test:changed`. Part A: unit 2016, browser tests 1640, 8 skipped. Part B: unit 2038, browser tests 1776, 8 skipped, 2 failed because they expected one language link; corrected, and that file run alone
- CI of part A: https://github.com/RMK90/pdf-tools/actions/runs/52121078786, browser tests 4185, 31 skipped
- CI of part B: https://github.com/RMK90/pdf-tools/actions/runs/52125998841, browser tests 4399, 31 skipped. The run before it failed on the Largest Contentful Paint, see "Risks"
- Smoke, part A: staging 32 passed and 1 failed, which then passed three times alone. Public site: 26 passed and 8 failed at once after the deployment, 34 passed half a minute later
- Smoke, part B: staging 36 passed
- Largest Contentful Paint on this computer: 1180 to 1368 ms for 12 pages, budget 2000

## Dependencies added or changed
None

## Decisions made this session
- D-151 to D-155 in `DECISIONS.md`. The first three are yours. Mine: one link for two languages and a menu for more (D-154), and the details of what a new language is tested for (D-155)
- `SITE_LOCALES` is written out for the public site, so that a new language never gets there by a default
- The paint of pages is measured eight at a time, however many languages there are
- Decimal commas in Spanish, and no separator in four digits (4000), because `Intl` writes it so

## Questions for owner
### Blocking
- Does Spanish go public, after the samples are checked?
### Non-blocking
- Is the list of banned Spanish words right?
- `page-numbers` offers "Page 1 of 9" in every language of the site, one line each. With ten languages that is a long list. Show the language of the page and English first, and the rest folded away?

## Rule conflicts or risks noticed
- **A mixed version for some seconds after a publication.** Cloudflare gave some requests the old page and some the new one. The old page asks for files that the new version no longer has, so a tool opened in those seconds may not start until it is loaded again. It is in "Known issues"
- **CI failed once on the Largest Contentful Paint**, 2140 ms for the Arabic home page. The script measured all pages at the same moment, and the third language made that 12 on two processors, so everything looked 40% slower. The same commit took 1412 ms here. The budget is unchanged
- **A smoke check on staging hung once**, on a page with Google's test ads that never came to rest
- I pushed the Spanish branch once before `pnpm test:changed` had finished, and it then failed. No pull request was open. It was opened after the corrections
- Once Spanish is public, `header-footer` shows an option for the language of the date. Its English and Arabic answers, "English, or Arabic if the document direction is right to left", must change in the same step

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open pull request remains.

## Suggested next session
- Corrections from the check of the Spanish samples, then Spanish on the public site with the changed answer of `header-footer`
- Portuguese (Brazil), French, German and Italian together, after the model of Spanish. German has the longest words, so its labels first
- Keep the files of the previous version on the tool origin for some minutes after a publication, so that nobody meets a mixed version
- A smoke check that waits until the new version is everywhere
