# Guides

Articles built on what we measured ourselves, since S37 (D-186). They stand under `/en/guides/` and `/ar/أدلة/`. The first is public since S38, after the planning chat read it in both languages.

## Rules

- Every figure comes from a document of this repository, and a test compares it. No other source, and no body or file is named.
- The table with the result stands on the first screen, at 1280 and at 390 px. No introduction on why the subject matters.
- Each question that people search for has a heading of its own, and its answer begins right below.
- 600 to 900 words, table included. The guide says how we looked and what we cannot find.
- The words that `inspect` never says are not said here either (`docs/KEYWORDS.md`, "What this tool never says"). One heading alone speaks of viruses.
- No date in the address and no author. "Last checked" is the day on which the figures were counted last, `checked` in the registry.
- English and Arabic first. Another language follows when a guide has proven itself. A language without guides has no link to them.

## Adding one

1. Its text: `packages/i18n/src/guides/<locale>/<guide>.ts`, listed in `index.ts` there.
2. Its addresses: `guides/<id>` in `packages/tools/src/addresses/`.
3. Its entry in `packages/tools/src/guides.ts`: the tools that lead to it, `checked`, and `stagingOnly` until the planning chat has read it. Without that line it is public, and with the first public guide the list and its link in the footer are too.

The pages, the list, the links from the footer and the tools, the sitemap and the `Article` data follow. Tests: `apps/web/src/lib/guides.test.ts`, `e2e/guides.spec.ts`. On the public site, `fromTool` in `words.ts` is one line for all guides, and names the 56 files: a second guide needs its own.

## The guides

| Id | Address | Figures from |
| --- | --- | --- |
| `pdf-metadata` | `what-metadata-does-a-pdf-have`, `ما-هي-البيانات-الوصفية-لملف-pdf` | `docs/tools/inspect.md`, "Real files" |
