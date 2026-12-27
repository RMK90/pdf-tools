# What the pages for exact sizes and formats say, and where it comes from

Every page for an exact need (`compress-to-size/5mb`, `resize-image/50kb`, `pdf-to-images/png`) has
facts and questions of its own. Every figure on such a page comes from data in the repo, and the
data comes from measuring the tools themselves.

| What | Where |
| --- | --- |
| Test files, all synthetic | `fixtures/everyday.ts` |
| Which files, targets and tolerances | `scripts/sizes/plan.ts` |
| Measuring documents, in Node | `scripts/sizes/documents.ts` |
| Measuring pictures, on the built tool pages | `scripts/sizes/pictures.ts` |
| The data | `packages/i18n/src/content/measured/*.json` |
| Figures as text, for the pages | `packages/i18n/src/content/measured/index.ts` |
| The pages | `compress-sizes.ts`, `picture-sizes.ts`, `format-facts.ts` in `packages/i18n/src/content/` |

## Test files

- **Typed**: pages of text with their fonts and no picture, 1 to 1,000 pages.
- **Scan**: A4 in colour at 300 dots per inch, with the grain of paper, about 1.5 MB a page.
- **Photos**: 12-megapixel photos as a phone takes them, one on a page.
- **Pictures**: two upright 12-megapixel photos, one with much detail and one calm.

They are made to have the statistics of real files, but they are not real files. The pages say so.

## When a tool changes

`pnpm test:sizes` measures the documents again, and `e2e/sizes.spec.ts` the pictures, in Chromium,
Firefox and WebKit. Both compare with the data and fail outside the tolerance: 5% of the size and 3
dots per inch for documents, 20% and 12 steps of quality for pictures, because each browser has an
encoder of its own.

If a change is wanted:

1. `pnpm build`, then `pnpm sizes:measure`. It takes one to two minutes.
2. **Read the pages again, in both languages.** The figures change by themselves; the words around
   them ("just fits", "three quarters") were chosen for the old ones. A text that calls a document
   fitting or missing stops the build when that is no longer so.

## Rules for these texts

- No figure that is not in the data. `apps/web/src/lib/page-bodies.test.ts` checks it.
- A page names only what the test photographs show. They are drawn shapes, so today that is nothing:
  no leaves, hair or bricks. `photoShows` in `packages/i18n/src/content/measured/index.ts` lists what is on
  them, `apps/web/src/lib/scene-words.ts` has the words of every language, and a test compares.
- Nothing about the limits of a named organisation, portal or authority.
- At most 40% of the text of a page may be on another page of the locale, with numbers counted as
  alike. The same test checks it. Write each page anew instead of changing the number.
- `next` leads to the next larger size, or to the tool itself from the largest.
