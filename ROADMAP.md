# ROADMAP.md

Six phases. Each ends at a quality gate, not on a date. A phase opens only when the one before it passes its gate.

## Phase 0: Foundations

**Goal:** a working bilingual skeleton, proven engines, and evidence that the target gaps are real.

| Session | Scope | Output |
| --- | --- | --- |
| S00 | Repo bootstrap | Public repo with documents, licence, ignore rules |
| S01 | Scaffold | pnpm monorepo, TypeScript strict, lint, format, Vitest, Playwright, CI on GitHub-hosted runners, licence check script, stack validated with versions pinned and licences recorded |
| S02 | Shell | Astro site, `en` and `ar` routing, RTL layout, i18n catalogues with missing-key check, tool registry, generated tool pages and sitemap, placeholder tool |
| S03 | Spikes | MuPDF WASM in a worker: open, render, merge, save at 1, 10, 100 MB with time and memory measured. Cross-origin tool frame with strict CSP, plus a test proving shell scripts cannot read tool-frame data |
| S04 | Test harness | Fixture generators (synthetic EN and AR PDFs, forms, images, encrypted files), golden-file helpers, `corpus:run` with pass-rate report |

Owner tasks in parallel: collect the test library; run the competitor test.

**Gate:** competitor test recorded and showing real gaps; skeleton deployed; Q-001 and Q-002 answered.

## Phase 1: Browser tools and launch

**Status:** begun in S05 with the owner's approval, while the gate of Phase 0 is still open: the competitor test is missing. The skeleton was deployed to staging in S06. Batch 1 is built: `merge` in S05, and `split`, `extract-pages`, `delete-pages`, `reorder` and `rotate` in S07. Batch 2 is built: `compress` and `compress-to-size` with six size pages in S08. In S09, split was rebuilt around parts that people build, reorder around dragging the pages themselves, and every single-file tool keeps the password of its input. In S10, batches 3 to 6 were built, so all 21 browser tools of `SPECS.md` section 12 are on staging, with related tools linked and the home page in groups. S11 did most of batch 8: drafts of the privacy page and the terms, a 404 page, and the way to production, tested but not used. S12 gave the site and the tools their visual design and prepared the places for ads of batch 9, with ads off. The corpus criterion of every tool is pending. S13 finished batch 7 with titles and addresses from the keyword research, and S14 gave each page for an exact need content of its own, measured with the tools. S15 added a 22nd browser tool, `add-text`, by decision of the owner (D-084). S16 set the public name, UnseenKit, its domain and the operator, and recorded the owner's approval of the legal pages. Open are the rest of batch 8 (going live; the service worker follows after launch, D-080) and the rest of batch 9: the provider, consent and turning ads on.

**Goal:** all tier 1 tools in `SPECS.md` section 12, public launch, ads enabled.

Suggested batches, one or two sessions each:

1. Page operations: `merge`, `split`, `extract-pages`, `delete-pages`, `reorder`, `rotate`
2. Size: `compress`, `compress-to-size` with variants
3. Images: `images-to-pdf`, `pdf-to-images`, `resize-image`
4. Protection and marks: `protect`, `unlock`, `watermark`, `page-numbers`, `header-footer`
5. Forms and signing: `fill-form`, `sign`, `flatten`, `add-text`
6. Remaining: `crop`, `metadata`
7. Content: how-to and FAQ text for every tool page in EN and AR
8. Launch: privacy page, terms, source link, performance pass, deployment. Service worker caching after launch (D-080)
9. Ads: consent flow and ad placements on the shell origin

**Gate:** every tool meets the definition of done on Chromium, Firefox, WebKit and mobile viewports, with files up to 100 MB on desktop.

## Phase 2: Server tools and Arabic rules, no AI

**Goal:** tier 2 pipeline and the rule-based Arabic layer.

**Batch before the gateway: browser tools (D-111, D-112).** Built in S22 while the gates of Phase 0 and Phase 1 are still open, since they need no server: `repair`; `convert-image` and `compress-image`; the Arabic text library and `pdf-to-text`; `crop-image`; `bates`; `compare`; `redact`, which stays on staging until the owner has checked it (D-114).

1. Gateway, queue, sandboxed CPU worker, proof-of-work, rate limits, deletion guarantees
2. `office-to-pdf`
3. Arabic text rules library with ground-truth tests on the corpus (the library itself: see the batch above)
4. `pdf-to-word`, `pdf-to-excel` for digital files
5. `edit-text`
6. `pdfa`, `ocr-latin`
7. Public results page comparing Arabic conversion quality against named competitors

**Gate:** Arabic digital files convert measurably better than on the top five competitor sites, on the corpus, with results published.

## Phase 3: Own AI, kept private

**Goal:** tier 3 on self-hosted open models.

1. OCR model benchmark on the corpus; licence review of each candidate
2. GPU worker, scale-to-zero deployment, budget guard
3. `ocr-arabic`, `scan-to-word`, `scan-to-excel`, `table-extract`
4. `bank-statement` with templates, fallback and reconciliation
5. External security review

**Gate:** published Arabic OCR accuracy ahead of competitors on the corpus; GPU cost inside the configured budget.

## Phase 4: Pro depth

`edit-full`, `form-builder`, `sign-request`, `a11y-check`, `a11y-fix`, `batch`, `preflight`.

**Gate:** tool list matches the main tools of commercial PDF suites; every tool meets the definition of done.

## Phase 5: Expansion

Ongoing. Order decided later.

- More file types: image tools, Office file tools, e-book formats, phone scan-to-PDF
- More languages: Urdu and Persian first, then others
- More surfaces: installable offline app, browser extension, desktop app, mobile apps
- Paid products beside the free site: self-hosted business edition, developer API, bulk processing
- Specialist packs: upload-portal helper, legal pack, accessibility for organisations, e-invoices
