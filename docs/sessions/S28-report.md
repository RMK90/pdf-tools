# Session report: S28 the other 29 tools, obvious on the first visit

- Date: 2026-12-27
- Branch: s28-first-visit, s28-report
- PR: https://github.com/RMK90/pdf-tools/pull/86 (merged), and a last one for this text
- Commit range: 02cb26d..b91d537, and the closing pull request

## Summary for owner
- Ten tools now say in one line what to do first, where the page alone does not show it, and the line goes once you have done it (corrected in S27b).
- No tool hands out an unchanged file any more. The button waits and says what is missing.
- Unlock is one step. Compare has two named places with a swap button. Resize has three fields. Watermark offers "Draft", "Confidential" and "Copy".
- On a phone the pages scroll with the page in every tool, three in a row (two in rotate), and what you have to decide comes first.
- On a computer no side panel scrolls any more in the five tools you named.
- "Report a problem" leads to the address on the About page.
- All of this is on the public site since 2026-12-27, 11:44 UTC, with ads off. The full live checks were started on GitHub and not waited for: the link is under "Test results".
- For you to do: read the part about eight more languages below, and try reorder once on a real phone.

## Completed
| Task | Evidence |
| --- | --- |
| Phone layout of split for extract, delete, reorder, rotate, pdf-to-images | `e2e/phone-pages.spec.ts` |
| Reorder: holding and dragging against scrolling | Finding below. A finger is played in `e2e/phone-pages.spec.ts` |
| Split on a phone: a tap on the page enlarges it, no icon | `packages/ui/src/page-grid.tsx` |
| `SPECS.md` 12, the wording for split | As you approved it |
| A1. Short names under "Continue with" | `name` in the content of every tool, `e2e/next-tool.spec.ts` |
| A2. One line for the first action, in the ten tools that need it | `packages/ui/src/first-step.tsx`, `e2e/first-visit.spec.ts` |
| A3. No result from nothing | `packages/ui/src/unchanged.ts` and its test |
| A4. Phone: what has to be decided comes first, buttons for a chosen thing only then | `e2e/first-visit.spec.ts` |
| A5. Chips, one picker for places, no panel scrolls | `packages/ui/src/chips.tsx`. The test measures the five tools at 1280 x 900 |
| B. unlock, compare, resize-image, watermark, redact, reorder | `e2e/protection.spec.ts`, `e2e/compare.spec.ts`, `e2e/pictures.spec.ts`, `e2e/first-visit.spec.ts` |
| B. The file line of a locked file on a phone, every tool | The password stands below the line, tested in three tools at both sizes |
| C. "Report a problem" | `e2e/your-tools.spec.ts` |
| D. Texts | `docs/sessions/S28-texts.md`, old and new |
| The table of SPECS 11.2 #11 | `docs/tools/first-visit.md` |
| E. Eight more languages | Below, nothing built |
| Pictures of unlock, compare, resize-image, watermark, both sizes | In the pull request and `docs/sessions/S28-shots/` |

**Reorder, what I found:** pressing and holding works with a page that scrolls. A finger that moves at once scrolls and moves no page. One that rests first carries the page, and nothing scrolls. Held near the end of the window, it scrolls on. One thing had to change: that end is now measured from above the main button, which covers the bottom.

**`error.cap-reached` and `error.server-busy`:** nothing could show them, so they are deleted. `SPECS.md` 5.2 still names them, for the servers of Phase 2. They come back with those.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| "Copy address" on the About page | Built and taken out again. It needs a script on that page, and in the builds with ads that adds a hash to the content policy, which you ruled out | None. The address can be selected, and is a link |
| A try on a real phone | No test can do it | You try reorder and rotate once |

## Test results
- Unit: 1974/1974, golden files among them
- E2E on GitHub at a02e1cb, the last commit of the pull request, passed and skipped: Chromium 1760 and 8, Firefox 1755 and 13, WebKit 1755 and 13, phone profile 1754 and 14, dark 337 and 5. None failed
- CI on main at b91d537: green, https://github.com/RMK90/pdf-tools/actions/runs/52100257819
- Staging, `live/http.spec.ts` only: 8 passed, 4 skipped, 1 failed and then passed when run alone, see "Risks"
- Live checks of the public site, started and not waited for: https://github.com/RMK90/pdf-tools/actions/runs/52103494911
- `bench:ui`, `bench:pages`, `bench:mobile`: within all budgets, measured before the last changes of styles
- Corpus run: not run

## Dependencies added or changed
None

## Decisions made this session
- D-138 to D-143, from your prompt. D-144, from your message: `--browser-tests-from-ci` for both deployments. Used for staging and for the public site. Tried on a commit that was not on `main`, it refused.
- In every other tool for one file, a locked file has the same view as unlock, with its own "Unlock" button, since the tool still has something to ask afterwards.
- Two files dropped on compare fill both places in their order. One goes to the place under it, or else to the first empty one.
- A box in crop-image that is pulled back over the whole picture counts as unchanged, so the button waits again.
- Three pages in a row made the first screen on a slow phone too slow: 1,110 ms against a budget of 820. Pages are now drawn small first and then sharp, which brings it to 766 to 793. The budget is not changed. The benchmark no longer counts pages hidden behind the main button; before, the box of pages ended above it.
- "Already in this format. Choose another one." is my wording: your list had none for convert-image.

## Questions for owner
### Blocking
None
### Non-blocking
1. Eight languages: who reads each of them before it goes public? Without a reader I would not publish the privacy page and the terms in it.
2. Persian digits: `SPECS.md` 4.2 asks for Western digits everywhere. Keep that for Persian? Proposal: yes, as in Arabic.
3. Which languages first? Proposal: Portuguese and Spanish, as they need no new font and no new rules, then Persian.

## Rule conflicts or risks noticed
- On staging, "serves every file byte for byte" failed once for the site and passed alone in 44 s. The run ended at one minute, the limit of that test, so it probably ran out of time; its message was not kept. The test grows with every page and will need more time with more languages.
- CI skips the browser tests for a commit that changes only text (D-110), and still counts as passed. With the new option, such a commit would be published without browser tests of its own. The code is then the one that was tested before. If you want it stricter, the option can ask for the job `e2e` itself.
- The first CI run of the pull request failed. My runs here had left out the tests of the builds with ads, and the fonts of Linux are wider than those here: three panels scrolled by 4 to 23 px and one row on a 320 px phone was too wide. All of it is fixed, and there is room to spare now.
- One test of watermark in WebKit ran out of time once in the full run here, and passed six times in a row on its own. The cause is not known.
- The longest stall while compressing on the emulated slow phone is at the edge of its budget: 105 and 115 ms in two runs, against 115. Nothing in this session touches compressing.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes, D-138 to D-144

No branch other than `main` and no open PR remains.

## Suggested next session
- Prepare for more languages without adding one: a folder for each language, only the page's language in the frame, the menu for languages, tests that ask the list instead of two names.
- Then one language from start to end, as the model for the others.
- What you find on a real phone.
- First run on the test library, with real Arabic PDFs.

## Eight more languages: what stands in the way (E, nothing built)

Asked for: Spanish, Portuguese (Brazil), French, German, Italian, Simplified Chinese, Persian and Urdu.

### What assumes exactly two languages, or that "not English" means Arabic

What is ready: pages, addresses, links between languages, the sitemap, the manifest, pictures for sharing and most browser tests come from the list in `packages/i18n/src/locales.ts`. The check of the texts asks for every language there. Plural forms follow `Intl.PluralRules`.

| Place | What it assumes |
| --- | --- |
| `packages/i18n/src/content/*.ts` | Both languages stand side by side in one file of each tool. With ten, each file is five times as long. Proposal: one folder for each language |
| `packages/tools/src/*.ts` (`slugs: { en, ar }`) | Two addresses for each tool, in every definition |
| `content/convert-image-pages.ts` 39-47, `content/measured/index.ts` 72 | `locale === 'en' ? … : …`: anything else gets Arabic text, or digits without separators |
| `apps/tool-frame/src/stamping.ts` 68 | Right to left means Arabic: a date in a Persian or Urdu file would be written in Arabic |
| `page-numbers`, choices `words-en` and `words-ar`; `stamp-plan.ts` 44-56 | "Page 1 of 9" exists in two languages, and only `words-ar` runs from right to left |
| `packages/config`: `GOVERNING_LAW_EN`, `GOVERNING_LAW_AR`, default `['en', 'ar']` | One setting for each language, and a default of two |
| The frame's script (350 KB before compression) | Holds the words of every language: 36 KB for English, 56 KB for Arabic. Eight more would about double the script. Only the language of the page should load |
| `page-writing.test.ts`, `page-heads.test.ts` | Banned words, words of privacy and of ads, and the reading of `docs/KEYWORDS.md` ("a row with Arabic letters is Arabic, all others English") exist for two |
| `search.ts` | Takes the Arabic article off words. Persian and Urdu keyboards type ی and ک where Arabic has ي and ك; Chinese has no spaces between words |
| Tests with `['en', 'ar']` written out: `scripts/design`, `scripts/bench/pages.ts`, some end-to-end tests, `packages/tools/src/pages.test.ts` | Two languages by name. They would go on passing, and test only these two |
| `fonts.css`, `heading-font.css` | `[dir='rtl']` means Noto Sans Arabic, everything else Space Grotesk, which has no Chinese |
| `diagnostics/text.ts`, `check.ts` ("only one of the two locales") | Two languages, in a message |
| The switch in the header | One link to the other language. Ten need a menu that works without a script |

### Sentences built from pieces

- `convert-image-pages.ts` builds headings from two names of formats. German needs hyphens (JPG-Datei), French other articles.
- Lists joined with ", " or " · " in `split-files.tsx`, `split-ways.tsx` and `ranges.ts`: Persian and Urdu want «،», Chinese "、". `Intl.ListFormat` or a message of their own would do.
- In `ToolPage.astro` a sentence is followed by a link: "This file is damaged. Repair PDF". It works in all eight as two sentences, not as one.
- Labels are quoted in the page texts by hand. In ten languages a label that changes leaves wrong quotes behind. A test that looks for every quoted text among the labels should come first.
- Values in sentences (`{name}`, `{size}`) are whole things and translate. German and Portuguese need care with cases and genders around `{count} file`; the plural forms cover it.
- Numbers use Western digits everywhere (`SPECS.md` 4.2). Separators come from `Intl`: "1,2 MB" in German is right by itself.

### Persian, Urdu and Chinese

| | Persian | Urdu | Chinese |
| --- | --- | --- | --- |
| Font on the site | Noto Sans Arabic has the letters, no new font | Has the letters, but readers expect Nastaliq. Noto Nastaliq Urdu is large and needs lines nearly twice as high. Proposal: begin with the font there is, and ask readers | None shipped. The fonts of the system are good on every current device. A font of our own would be several MB. Proposal: the system's, with `lang="zh-Hans"` |
| Digits | ۰۱۲۳ are usual. The rule of Western digits holds unless you change it. Fields already read them | Western digits are common | Western digits |
| Line breaking | The half space (U+200C) must stay inside words, and be typed correctly in every text | As Arabic | Breaks between any two characters, but not before 。、）. Browsers do it with the right `lang`. Buttons need `word-break: keep-all` |
| Words of a page (180 at least) | Works | Works | Counts one "word" per sentence, as there are no spaces. Needs characters, about 300, or `Intl.Segmenter` |
| Titles of 60, descriptions of 120 to 155 | Works | Works | Chinese is twice as wide: about 30 and 60 to 78 characters |
| Repetition between pages, "same three words" | Works | Works | Needs `Intl.Segmenter` as well |

German is the longest: labels often take a third more room than in English. The rows of chips fold into lines from 18 letters on, so they are safe; the narrow buttons beside a page at 320 px are not, and need a look.

### Text drawn into PDFs (`watermark`, `page-numbers`, `header-footer`, `add-text`, `bates`, typed signatures)

Checked against the four font files that are shipped:

| Language | Can it be written? |
| --- | --- |
| Spanish, Portuguese, French, German, Italian | Yes, every letter and quotation mark, regular and bold |
| Persian | Every letter, the half space and its digits are in Vazirmatn, regular and bold |
| Urdu | Every letter is in Vazirmatn, but in the straight style, not in Nastaliq |
| Chinese | No, not one character. A font for it (Noto Sans SC, OFL) is 8 to 10 MB. Only the letters used go into the file, but the whole font has to be loaded first, or in parts. Until then the tools must say so |

That the letters exist was checked. How Persian and Urdu join them in a finished file has to be tested with golden cases, as Arabic was.

### Pages and time

125 pages now, 62 for each language and one more. Ten languages make about 625. Astro writes the 125 in 0.8 s, so 5 s; that is not the cost. The browser tests are: they go through every page in every language, in five kinds of browser. Proposal: every page in every language is opened once in one browser; tools are tested in four languages, each for a reason (English, Arabic, German for length, Chinese for writing).

The texts are the larger work: about 22,500 words in English, 16,600 of them for the tools and their pages, for each of eight languages.

### Names of pages and addresses

As `docs/KEYWORDS.md` did it for two:

1. For each language the seed words of the 30 tools, by someone who speaks it, not translated: "unir PDF" and "juntar PDF" are both Spanish.
2. Google's suggestions with the language and one large country each: es (es, mx), pt-BR (br), fr (fr), de (de), it (it), fa (ir), ur (pk). Suggestions only, by hand in the planning chat, as before. For Chinese, Baidu's: Google is hardly used on the mainland.
3. The names that the largest competitors use, as a second source.
4. One phrase for the title and the address, others under "Also cover". Addresses in the language's own letters, as in Arabic; for Chinese better in Pinyin or English, since addresses in characters become very long when they are copied.
5. The table grows one column block for each language, and the test reads the language from a column, not from the letters.
6. Persian and Portuguese first show whether it pays: many people, and few good tools without a login. This is a judgement, not a measurement.

A reader who speaks the language has to approve each one, above all the privacy page and the terms. I can draft all eight, but nobody here can vouch for Urdu or Persian as you can for Arabic.
