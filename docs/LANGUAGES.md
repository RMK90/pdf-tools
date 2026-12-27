# A language more

What a language of the site consists of. Adding it to `locales` in `packages/i18n/src/locales.ts` makes the type check
name nearly everything below, and the unit tests the rest.

| What | Where |
| --- | --- |
| Name, direction, code for sharing | `packages/i18n/src/locales.ts` |
| Words of the interface, with every plural form of the language | `packages/i18n/src/messages/<locale>.ts` |
| Pages, labels, short names and search words of the tools, and the pages for an exact need | `packages/i18n/src/content/<locale>/` |
| Addresses: ASCII, or the letters of the language | `packages/tools/src/addresses/<locale>.ts` |
| About page, and the terms of the ads state | `packages/i18n/src/legal/about/<locale>.ts` |
| Units and separators of measured figures | `figures` in `packages/i18n/src/content/measured/index.ts` |
| Words drawn into a PDF: "Page 1 of 9" | `packages/i18n/src/drawn.ts` |
| Words for "last" in a typed range | `packages/i18n/src/typed.ts` |
| Rules for its texts: banned words, words about privacy, limits | `apps/web/src/lib/writing-rules.ts` |
| Titles, addresses and phrases that people search for | A table in `docs/KEYWORDS.md`, with the code in the column `Language` |
| Picture for sharing | `pnpm pictures:build` |
| Diagnostics of the tool frame, for staging | `apps/tool-frame/src/diagnostics/text.ts` |

- The privacy page and the terms stay in English and Arabic (D-152). The language gets one line in its footer that says so.
- Digits are Western in every language (`SPECS.md` 4.2). Separators come from `Intl`.
- Write each text in the language, from the model pages `merge` and `compress`, not sentence by sentence.
- Then add it to `SITE_LOCALES` of staging in `scripts/deploy/targets.ts`. The public site follows when the owner says so,
  in `scripts/deploy/production.env`.
- What it costs in browser tests: `docs/TESTING.md`, "A language more".
