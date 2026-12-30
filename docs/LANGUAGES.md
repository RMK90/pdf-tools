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
| Rules for its texts: banned words, words about privacy, limits, and `plain` (see "How a text sounds") | `apps/web/src/lib/writing-rules.ts` |
| Titles, addresses and phrases that people search for | A table in `docs/KEYWORDS.md`, with the code in the column `Language` |
| Picture for sharing | `pnpm pictures:build` |
| Diagnostics of the tool frame, for staging | `apps/tool-frame/src/diagnostics/text.ts` |

- The privacy page and the terms stay in English and Arabic (D-152). The language gets one line in its footer that says so.
- Digits are Western in every language (`SPECS.md` 4.2). Separators come from `Intl`.
- Write each text in the language, from the model pages `merge` and `compress`, not sentence by sentence.
- Then add it to `SITE_LOCALES` of staging in `scripts/deploy/targets.ts`. The public site follows when the owner says so,
  in `scripts/deploy/production.env`.
- What it costs in browser tests: `docs/TESTING.md`, "A language more".

## How a text sounds

Since S43, in every language. **Never take the wording of a prompt or a brief into a text for visitors.** A prompt says what a
text has to say, in the words of the people who build the tool. Write the sentence anew, in the words of the person who
uses it, and read it aloud.

1. **A summary is the action, in one short sentence:** "Split a PDF into several files." No condition, no reassurance, no
   names of languages, no "you can". At most 60 characters.
2. **A heading and the line under it never say the same thing.** On the home page a row is the `name` of the tool and its
   summary.
3. **An intro has two sentences at most:** what the tool does, and the one thing that sets it apart. No question, no "in one
   click", no search phrase woven in ("This free PDF editor…"). Search phrases stand in the title, the description, the
   heading, a question and `keywords`.
4. **"Nothing is uploaded" is read once on a page,** in the line under the file field (`files.promise`). Beside that it stands
   in the description and in one question, and once on the home page. Never in an intro, a step or a label.
5. **A language is named only where it is a limit or a difference:** `repair-arabic`, `ocr`, and "Works with Arabic" for Word
   and Excel.
6. **No sayings,** and no sentence that repeats its heading. A sentence that nobody would miss goes out.
7. **Short forms as people write them,** in a language that has them (can't, doesn't, isn't), the same on every page.
8. **The ordinary word of the trade,** which is what other programs in that language call the thing: "Wrong password", not "The
   password doesn't fit"; "extract", not "take out"; "characters" and "symbols", not "signs"; "sideways", not "on its side";
   "duplicate names", not "equal names"; "Header rows are frozen", not "stay in view"; "No text to convert", not "no text to
   take". The Arabic, German or French word is looked up the same way, never translated from the English one.

What a tool never says (`docs/KEYWORDS.md`) and what must be true (D-087) stand above these rules: a limit that a visitor
needs is not left out to make a text shorter.

`apps/web/src/lib/plain-texts.test.ts` checks them, as far as a pattern can, with `plain` of the language in
`apps/web/src/lib/writing-rules.ts`:

| Field | What it finds |
| --- | --- |
| `woven` | In an intro: a question, "in one click", "this PDF editor" |
| `uploads` | That nothing is uploaded. It must find `files.promise`, and nothing else that is on a page beside the description and the questions |
| `languages` | The names of languages in a title, description, heading, intro or summary |
| `stiff` | The words that rule 8 replaces, in this language |
| `longForms` | Long forms, where people write short ones. Left out in other languages |

A new language has these filled in before its texts are written. One with `plain: OPEN` is not checked, and must stand in
`notYet` of the test.

`node scripts/i18n/text-changes.ts <commit> docs/texts-s<NN>.md` writes every text that differs from that commit, before and
after: English beside Arabic, then each other language.
