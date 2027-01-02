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

The pages, the list, the links from the footer and the tools, the sitemap and the `Article` data follow. Tests: `apps/web/src/lib/guides.test.ts`, `e2e/guides.spec.ts`. The line on the page of a tool that leads to a guide is `fromTool` in the text of that guide.

## The guides

| Id | Address | Figures from |
| --- | --- | --- |
| `pdf-metadata` | `what-metadata-does-a-pdf-have`, `ما-هي-البيانات-الوصفية-لملف-pdf` | `docs/tools/inspect.md`, "Real files" |
| `arabic-text` (S42, on staging only) | `why-arabic-copied-from-pdf-is-wrong`, `لماذا-تظهر-الحروف-العربية-مقلوبة-عند-النسخ-من-pdf` | `docs/studies/arabic-text.md`, "What "broken" is" and "The tool in three readers"; for the page printed by a browser `docs/studies/arabic-printed.md` |
| `how-we-test` (S47, comes with the new home page) | `how-we-test`, `كيف-نختبر` | `docs/tools/inspect.md`, "Real files"; `docs/tools/pdf-to-word.md`, "How alike the pages are"; `docs/studies/arabic-text.md`, "The tool in three readers"; `docs/tools/recognition.md`. The home page shows three of its figures (`docs/tools/open-file.md`) |

### Why Arabic copied from a PDF comes out wrong

Its page and that of `repair-arabic` must not compete for one search. The tool has what people type to have it done, the guide what they type to understand it. Seen as Google autocomplete suggestions on 2026-12-30 (`hl=ar gl=sa`, `hl=en gl=us`), with the limits that `docs/KEYWORDS.md` names:

| Page | Searches it is for |
| --- | --- |
| `repair-arabic` | copy arabic text from pdf; copy arabic text from pdf to word; حل مشكلة نسخ النص العربي من pdf؛ النسخ من ملف pdf يطلع رموز؛ البحث في ملف pdf عربي |
| The guide | can't copy arabic text from pdf; arabic text backwards; copy text from pdf is gibberish; why is pdf not copying correctly; الحروف العربية مقلوبة في pdf؛ النص العربي معكوس؛ مشكلة ظهور الحروف العربية مفككة pdf؛ حل مشكلة الحروف العربية المتقطعة في pdf؛ الكتابة العربية بحروف غريبة |

- "Why" itself was suggested for almost nothing, in either language. The words behind it were: مقلوبة, معكوس, متقطعة, رموز, backwards, gibberish.
- The guide never says that a text is right after repair. It names what stays wrong under a heading of its own.
