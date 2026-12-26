# SPECS.md

Product and technical specification. Public name: UnseenKit (D-090). Codename and repository: `pdf-tools`. Changes to sections 1, 7 and 11 need owner approval.

## 1. Product promises

These three are fixed and override every other consideration.

1. **Free.** Every tool is free. Tier 1 tools have no usage limits. Tier 2 and 3 tools have fair-use caps.
2. **No logins.** No accounts, no email capture, no persistent identifiers.
3. **Private.** Documents are never shared with or sent to third-party services. Tier 1 tools never upload the file at all.

Supporting goals:

- English and Arabic from the first release, with correct RTL layout and correct Arabic text handling inside PDFs.
- Feature parity, over time, with the main tools of commercial PDF suites.
- Open source under AGPL-3.0-or-later.

## 2. Non-goals

- User accounts, cloud storage of documents, document history.
- Password cracking or guessing. A file that needs a password to open is processed only with the password the user supplies. Files that open without a password are processed normally, whatever their permission flags.
- Any feature that needs a third-party document or AI API.
- Native mobile apps before Phase 5.

## 3. Architecture

### 3.1 Tiers

| Tier | Runs on | Used for | File leaves device |
| --- | --- | --- | --- |
| 1 | Browser: WASM in Web Workers | Page operations, compression, protection, signing, forms, images, simple edits, repair, text of digital files, compare, redaction (D-112) | No |
| 2 | CPU servers operated by the project | Office conversions, PDF to Word or Excel for digital files, Latin OCR, PDF/A | Yes, ephemeral |
| 3 | GPU servers operated by the project | Arabic OCR on scans, scanned PDF to Word or Excel, complex tables | Yes, ephemeral |

A tool always runs at the lowest tier that meets its quality bar and performance budget.

### 3.2 Routing rule: sort first, AI last

For any tool that may need OCR or layout analysis:

1. Detect per page whether a usable text layer exists.
2. Text layer present: rule-based path. No OCR, no AI.
3. No text layer, Latin script: classic OCR engine (tier 1 or 2).
4. Everything else: tier 3 model.

The routing decision is logged as an anonymous counter (section 10) so tier 3 load can be measured.

### 3.3 Components

```
[shell origin]  apps/web        static pages, SEO, i18n, ads (behind a flag, Google AdSense only)
      | embeds (iframe)
[tool origin]   apps/tool-frame tool UI, workers, WASM engines; no third-party scripts
      | HTTPS (tier 2 and 3 only)
[api origin]    services/gateway  job intake, status, result, rate limits, proof-of-work
      | queue (Valkey)
                services/worker-cpu   sandboxed CPU jobs
                services/worker-gpu   sandboxed GPU jobs (Phase 3)
```

The tool runs in a frame inside a shell page (architecture A, D-026). The tool origin serves only the documents of that frame, at the same paths as the tool pages. Opened as a page, a frame document sends people to the shell page of the same tool (D-034).

## 4. Frontend

### 4.1 Site

- Astro, static output. No server rendering at request time.
- Routes: `/<locale>/` home, `/<locale>/<tool-slug>/` one page per tool, `/<locale>/<tool-slug>/<variant>/` for exact-need variants (for example compress to 200 KB).
- Locales at launch: `en`, `ar`. Locale list is config-driven so more can be added without code changes.
- Every page: canonical URL, `hreflang` alternates for all locales, Open Graph tags with a picture for sharing in the language of the page, icons, JSON-LD (`WebApplication`, plus `HowTo` or `FAQPage` where the page has that content), entry in a generated sitemap.
- Slugs are translated per locale (Arabic pages use Arabic slugs), mapped in the tool registry.
- Design "Dusk" (D-069), built from the tokens in `packages/ui/src/tokens.css`. A top zone (header, hero of the home page, title band of a tool) is dark in every colour scheme; the body follows the scheme of the browser, and so does the tool frame. Every group of tools has a colour of its own.
- Home: hero with the promise card and the search for tools, then one panel per group, then three points. Tool page: title band with breadcrumb and, for tier 1, "Runs on your device"; the tool; at most three steps, three to five questions, a short list "Good to know", the other tools of the group, and related tools of other groups.
- The search filters the tools of the home page by name, description and a list of other words per tool and language (`keywords` in `packages/i18n`). It runs on the device and sends nothing. Arabic matches without diacritics and tatweel, and alef forms, ya and alef maqsura, ta marbuta and ha count as equal. Without JavaScript there is no field, and every tool shows.

### 4.2 i18n and RTL

- All strings come from catalogues in `packages/i18n`. A build check fails if any key is missing in any locale.
- `dir` and `lang` set on `<html>` per locale. CSS uses logical properties only; a lint rule bans physical direction properties.
- Numbers: Western digits by default in both locales; user-facing option for Arabic-Indic digits is out of scope until requested.
- Icons that imply direction (arrows, progress) mirror in RTL.

### 4.3 Budgets and accessibility

- Tool page JavaScript before engine load: 150 KB gzipped or less.
- Engines (WASM) never delay the page: they load once the tool is in view and the page is idle, or at the first interaction if that comes sooner. With Save-Data or a 2G connection they wait for the interaction. Browsers keep them for good, as their names change with their content; a service worker follows later.
- Largest Contentful Paint under 2.5 s on a mid-range phone on 4G.
- Colours are checked in pairs by `scripts/design/tokens.test.ts`: 4.5:1 for text, 3:1 for borders of controls, marks and focus.
- WCAG 2.2 AA: full keyboard operation, visible focus, screen-reader labels, colour contrast, reduced-motion support.
- The site must work fully with ads blocked.
- A tool that has not started after 10 seconds is said so in its place, with a "Try again" button. This also works when the script of the page itself was lost (D-075).

## 5. Tool framework

### 5.1 Registry

Each tool is one declarative entry in `packages/tools`:

```ts
interface ToolDefinition {
  id: string;                    // stable, e.g. "merge"
  tier: 1 | 2 | 3;
  phase: 0 | 1 | 2 | 3 | 4 | 5;
  slugs: Record<Locale, string>;
  accepts: MimePattern[];
  multiFile: boolean;
  options: ZodSchema;            // validated options
  limits: { maxBytes: number; maxPages?: number; maxFiles?: number };
  run: ToolRunner;               // worker entry (tier 1) or job spec (tier 2, 3)
  variants?: VariantDefinition[]; // exact-need pages
}
```

Pages, navigation, sitemap entries and tests are generated from the registry. Adding a tool must not need page boilerplate.

### 5.2 Uniform flow

Drop or pick files, set options, process, preview, download. The same components serve every tool. Errors use a fixed taxonomy: `unsupported-file`, `encrypted-needs-password`, `too-large`, `corrupt`, `engine-failure`, `cap-reached`, `server-busy`.

### 5.3 Tier 1 processing

- All engine work runs in Web Workers. The main thread never blocks.
- Limits per job, counted over all input files together:
  - Desktop: up to 200 MB and 4,000 pages.
  - Mobile: up to 60 MB. Provisional until tested on real devices.
  - Above 500 MB a tool refuses the job with a clear `too-large` message.
- Budgets on desktop, enforced by the benchmarks, which fail when one is exceeded:
  - Peak engine memory: 1.2 GB for a job of 200 MB.
  - Longest stall of the main thread: 100 ms.
  - First screen of thumbnails: 1 s for 2,000 pages.
  - Frames over 50 ms while scrolling the pages: at most 5%.
  - Splitting 2,000 pages into 2,000 files: 15 s.
- Budgets on phones, enforced by `pnpm bench:mobile` under its 4x profile: slow 4G (1.6 Mbit/s, 150 ms), page and engine 4 times slower. **Provisional** until the owner's numbers from real phones (`docs/PHONE_TEST.md`):
  - Tool frame ready to take a file, nothing cached: 2.8 s.
  - File open after choosing it at once, nothing cached: 35 s, nearly all of it the download of the engine.
  - The same with the engine in the browser's cache: 330 ms.
  - First screen of thumbnails: 820 ms for 200 pages.
  - Longest stall of the main thread: 115 ms.
- Largest Contentful Paint of the home page and a tool page, in both languages: 2.0 s on a first visit under the same 4x profile, median of five visits. Enforced by `pnpm bench:pages`, and on every change in CI by `pnpm bench:pages --paint` (D-082).
- A benchmark that finds a stall over its budget saves a trace of that run in `bench-traces/`.
- Large files use streams and the Origin Private File System where available.
- **No dependency on `SharedArrayBuffer` or cross-origin isolation.** WASM builds must run single-threaded per worker. Parallelism comes from multiple workers.

## 6. Engines

### 6.1 Browser

| Need | Engine (proposed) |
| --- | --- |
| Everything on PDF files: parse, render, edit, redact, extract text, encrypt, decrypt, repair, save | MuPDF WASM, the only browser PDF engine |
| Latin OCR | Tesseract.js |
| Image decode and encode | Browser codecs, WASM codecs as fallback |

All engines sit behind one internal interface in `packages/pdf-core` so an engine can be swapped without touching tools.

### 6.2 CPU server

LibreOffice headless (Office to PDF), MuPDF or PyMuPDF (extraction, editing), OCRmyPDF with Tesseract (Latin OCR, searchable PDF), qpdf, Ghostscript (PDF/A, heavy compression), veraPDF (PDF/A and PDF/UA validation).

### 6.3 GPU server

An open vision-language OCR model served with vLLM. The model is chosen in Phase 3 by benchmark on the corpus. Candidates must pass the licence rule in `CLAUDE.md`; model weights are dependencies and are recorded in `docs/THIRD_PARTY.md`.

### 6.4 Arabic text rules

These apply wherever text is extracted, converted, searched or edited.

- Reorder visual-order glyph runs into logical order using the Unicode Bidirectional Algorithm (UAX #9).
- Map Arabic presentation forms (U+FB50 to U+FDFF, U+FE70 to U+FEFF) back to base letters. Decompose lam-alef ligatures.
- Preserve diacritics (tashkeel) and tatweel unless the user asks to strip them.
- Handle mixed-direction lines (Arabic with Latin words and numbers) and keep number order intact.
- When writing Arabic into a PDF: shape with HarfBuzz, embed and subset an Arabic-capable font with an open licence.
- When converting to Word or Excel: set paragraph and table direction to RTL where the source is RTL.
- Quality metric for extraction and OCR: character error rate and word error rate against corpus ground truth.

## 7. Privacy and security

### 7.1 Origin isolation

Third-party ad scripts must not be able to read document data.

- The tool UI and all document handling run on a dedicated **tool origin**, embedded in shell pages as a sandboxed cross-origin iframe.
- The tool origin loads no third-party scripts, fonts, pixels or frames. Its Content Security Policy allows only its own origin, `blob:` and `wasm-unsafe-eval`, plus `connect-src` to the api origin.
- Ads, consent tooling and any other third-party code load only on the shell origin.
- The only third-party script admitted on shell pages is the AdSense loader, and trust extends to what it loads (D-026, condition 1, as reworded in D-103). With ads off, the Content Security Policy of the shell admits scripts and frames of this project only. With ads on, it trusts scripts by hash and what they load, and admits frames of any https address, since Google supports no list of origins.
- `frame-ancestors` lets only the shell embed the tool origin. There is no page of a tool without the shell (D-034).
- Public wording: "ads cannot read your file". Never "no third-party code on the page". The accepted residual risks are in `docs/THREAT_MODEL.md`.
- S03 includes a spike that proves a script on the shell origin cannot read files, canvases or downloads of the tool frame, on Chromium, Firefox and WebKit.

### 7.2 Server jobs (tier 2 and 3)

- Upload streams to tmpfs. Nothing is written to persistent disk.
- Each job runs in its own sandbox: non-root, read-only root filesystem, no network egress, CPU, memory, time and output-size limits.
- Files and results are deleted on completion of download or at TTL, whichever is first. TTL is 15 minutes maximum.
- Job IDs are 128-bit random values. There is no listing endpoint. A result can be fetched only with the job ID and a per-job secret held by the browser.
- Validate uploads: magic bytes, declared and actual size, page-count cap, nesting-depth and decompression-bomb guards.

### 7.3 Data that may be recorded

Allowed: tool id, tier, outcome code, duration bucket, size bucket, page-count bucket, locale, routing decision. Nothing else.

Never recorded: IP addresses at rest, filenames, document text, thumbnails, hashes of documents, user agents beyond a coarse browser family.

### 7.4 Abuse control without identity

- Rate limits use an in-memory, salted hash of the client network address. The salt rotates daily. Nothing is persisted.
- Before a tier 2 or 3 job is accepted, the browser solves a self-hosted proof-of-work challenge.
- Fair-use caps (starting values, config-driven): tier 3, 30 pages per file and 100 pages per day per client; tier 2, 50 jobs per day per client.
- A queue with a fixed worker pool. When full, the client sees its queue position. Capacity never autoscales beyond the configured budget.

### 7.5 Platform security

- Strict CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy: no-referrer` on the tool and api origins.
- Dependency audit and licence check in CI.
- An external security review is required before Phase 3 goes live.

### 7.6 AGPL compliance

Every page footer links to the exact source revision running in production (AGPL section 13).

## 8. Job API (Phase 2)

```
POST   /v1/pow/challenge                  -> challenge
POST   /v1/jobs            (multipart)    -> { id, secret, position }
GET    /v1/jobs/:id/events (SSE)          -> queued | running | done | failed
GET    /v1/jobs/:id/result                -> bytes, one download, then deleted
DELETE /v1/jobs/:id                       -> immediate deletion
```

All job routes require the per-job secret. Responses carry `Cache-Control: no-store`.

## 9. Ads and consent

- Ads come from Google AdSense (D-103), behind the flag `FEATURE_ADS`, which is off by default. Standard, personalised ads (D-104).
- Ad code loads on the shell origin only, after the page is drawn. In the EEA, the UK and Switzerland, Google's own message asks for consent before personalised ads. Where it applies, "Privacy settings" in the footer opens it again.
- Only ad setups that render every creative in a cross-origin frame (SafeFrame or equivalent) are eligible. No network or wrapper that puts creatives into the page itself.
- Ad slots are fixed, reserved and labelled containers. They never sit inside or over the tool frame, and never closer to it than `adMinDistancePx` in the site config.
- The places and their sizes are in `ads.slots` of the site config, each with its own `enabled`. `AD_SLOTS` enables a list of them, or `all`, for a build. A place without a size for a kind of screen is absent there. Phones: below 48rem. Desktop: from 72rem.

| Slot | Desktop | Tablet | Phone | Default |
| --- | --- | --- | --- | --- |
| `home-top`, under the hero | 970x90 | 728x90 | 320x100 | on |
| `home-side`, beside the groups | 300x600 | - | - | on |
| `home-side-lower`, below it | 300x250 | - | - | on |
| `home-feed`, between rows of groups | 728x90 | 728x90 | 300x250 | on |
| `home-end`, before the footer | 970x250 | 728x90 | 300x250 | on |
| `tool-top`, above the title band | 970x90 | 728x90 | - | off for launch, D-074 |
| `tool-beside`, beside the tool | 300x600 | - | - | off for launch, D-074 |
| `tool-below`, under the tool | 728x90 | 728x90 | 300x250 | on |
| `tool-content`, between steps and questions | 336x280 | 336x280 | 300x250 | on |
| `tool-side`, beside the reading content | 300x250 | - | - | on |
| `tool-side-lower`, below it | 300x600 | - | - | off for the start, D-107 |
| `tool-end`, before the footer | 970x250 | 728x90 | 300x250 | on |

- Each place has its own ad unit, in `AD_UNITS`. A place without one has no ad and takes no room. Manual units only, never Auto ads. The build for staging asks for test ads.
- The privacy page, the terms and the 404 page have no ads.
- No page shows more than three ads on a phone. The config refuses a set that would.
- `tool-beside` is dropped where the distance cannot be kept, never shrunk. Without ads, a page has no empty column and no reserved gap.
- No sticky, floating, overlay or interstitial formats.
- No ad sits adjacent to, or styled like, a primary action or download button.
- No interstitials, no ad-gated downloads, no incentives to view or click ads.
- There is no version of a tool page without ads (D-034). The tool works fully with ads blocked (4.3).

## 10. Analytics

Self-hosted and cookieless. Events are the counters allowed in 7.3, sent from the tool frame to the api origin. No third-party analytics.

## 11. Quality and definition of done

### 11.1 Test layers

| Layer | Tool | Scope |
| --- | --- | --- |
| Unit | Vitest, pytest | Pure logic, options validation, Arabic text rules |
| Golden file | Vitest plus fixtures | Each tool on synthetic fixtures; compare structure, page count, text, rasterised pages within tolerance |
| Corpus run | `pnpm corpus:run` | Each tool across the private corpus; produces pass rate, failures by category, CER and WER for Arabic |
| E2E | Playwright | Full flow per tool on Chromium, Firefox, WebKit, plus mobile viewports, in EN and AR |
| Performance | Scripted benchmarks | Time and peak memory at 1, 10 and 100 MB; Largest Contentful Paint |
| Site | Playwright, Vitest | Every indexable page within two clicks of its home page, and equal to the sitemap; no page repeats the text of another; figures on exact-need pages measured again |

Tests are written red then green. Corpus runs are local only; CI uses committed fixtures.

### 11.2 Definition of done for a tool

1. Registry entry complete, with EN and AR strings and slugs.
2. Unit and golden-file tests pass.
3. E2E passes on all three engines in EN and AR.
4. Corpus pass rate at or above 98% for the tool's applicable categories, with every failure triaged.
5. Performance within the budgets in sections 4.3 and 5.3.
6. Accessibility checks pass (automated axe run plus keyboard walkthrough).
7. No new dependency without a `docs/THIRD_PARTY.md` entry.
8. Page content present in both locales: title, description, how-to steps, FAQ, and the list "Good to know", written by the rules in `docs/KEYWORDS.md`, "Writing".
9. Tier 1 tools pass the zero-network test (`expectNoNetwork`) in EN and AR on all three engines.
10. Each exact-need page has facts and questions of its own in both locales, with figures from measured data only, and is linked from its tool and its siblings (D-081). What such a page says of measured results is typical, not promised: its description says "usually", or what the size suits (D-087). No question is asked on more than two tools, apart from the one on privacy, and a main tool page shares at most 60% of its text with any (D-086).
11. Usable at a glance: after a file is chosen, a recognisable view of it and the main control are inside the first window at 1280x900 and 390x844, and the person can look at the result before downloading it, where a look is possible (D-125).

## 12. Tool catalogue

### Phase 1, tier 1

All built (S05 to S10, `add-text` in S15). Each waits for its corpus run, see 11.2. Variants are pages of their own for an exact need. Titles and addresses follow `docs/KEYWORDS.md` (D-076). Each variant says what was measured for it, see `docs/tools/measured-sizes.md`, and the tool and its variants link to one another (D-081).

| ID | Function |
| --- | --- |
| `merge` | Combine files, reorder before merging |
| `split` | By parts that people build: page by page, by ranges, every N pages, at top-level bookmarks, one file per page, or files of at most a given size |
| `extract-pages` | Keep selected pages, in one file or one file per page |
| `delete-pages` | Remove selected pages |
| `reorder` | Drag-and-drop page order, with turning and deleting |
| `rotate` | Per page or all pages |
| `compress` | Preset levels |
| `compress-to-size` | Reach a target byte size by searching image scale and quality; report clearly when the target is unreachable. Variants: 100 KB, 200 KB, 300 KB, 500 KB, 1 MB, 2 MB, 3 MB, 5 MB, 10 MB |
| `images-to-pdf` | JPG, PNG, WebP, and others such as HEIC where the browser decodes them; page size and margins. Variants: JPG, PNG, WebP |
| `pdf-to-images` | PNG or JPG at chosen DPI, all or chosen pages. Variants: JPG, PNG |
| `resize-image` | Photo or signature to exact pixel size and byte limit for upload portals. Variants: 20 KB, 50 KB, 100 KB, 200 KB, 500 KB, 1 MB, 2 MB, and 480 x 640 pixels |
| `protect` | Add password and permissions |
| `unlock` | Remove protection. A file that needs a password to open: with the password the user supplies. A file that opens without one: its permission flags are removed |
| `watermark` | Text (regular or bold, D-109) or image, over or under the page |
| `page-numbers` | Position, format, start number, Western or Arabic-Indic digits, regular or bold (D-109), RTL-aware |
| `header-footer` | Text with tokens for page, pages and date, all regular or all bold (D-109) |
| `fill-form` | AcroForm fields, in Arabic and Latin |
| `sign` | Drawn, typed or image signature |
| `add-text` | Type text (regular or bold, D-098), marks and the date anywhere on a page, in Arabic and Latin. Adds only: cannot change or remove what is in the file (D-084) |
| `flatten` | Forms and annotations |
| `crop` | Margins, a drawn box, or trimmed to the content. Hides, does not delete |
| `metadata` | View and edit title, author, subject and keywords, or strip all metadata |

### Browser tools of Phase 2, tier 1

Built before the gateway by decision of the owner (D-111, D-112), in this order. What each can and cannot do is in `docs/spikes/S21-browser-phase2.md` and, once built, in `docs/tools/`.

| ID | Function |
| --- | --- |
| `repair` | Bring back the pages of damaged files, and say what is missing |
| `convert-image` | Pictures to JPG or PNG, several at once. Pages for pairs of formats |
| `compress-image` | JPG and PNG files smaller at a chosen quality, with the same number of pixels |
| `pdf-to-text` | Logical-order text, Arabic rules applied |
| `crop-image` | A drawn box, fixed ratios, an exact size in pixels or centimetres, or a circle |
| `bates` | One sequence of numbers over several files |
| `compare` | Text and visual differences between two files |
| `redact` | Remove content under redaction areas, not just cover it; verify by re-extraction. Checked by the owner and public (D-114, D-123) |

### Phase 2, tier 2, no AI

| ID | Function |
| --- | --- |
| `office-to-pdf` | DOCX, XLSX, PPTX, ODF to PDF |
| `pdf-to-word` | Digital PDFs: paragraphs, fonts, simple tables, images, RTL-aware |
| `pdf-to-excel` | Digital PDFs: ruled and simple unruled tables |
| `edit-text` | Replace text in a line, add text and images |
| `pdfa` | Convert and validate |
| `ocr-latin` | Searchable PDF for Latin-script scans |

### Phase 3, tier 3

| ID | Function |
| --- | --- |
| `ocr-arabic` | Searchable PDF and text for Arabic scans and photos |
| `scan-to-word` | Scanned PDF to DOCX |
| `scan-to-excel` | Scanned tables to XLSX |
| `table-extract` | Complex and unruled tables |
| `bank-statement` | Statement to XLSX: per-bank templates first, model fallback, balance reconciliation check on every file |

### Phase 4

| ID | Function |
| --- | --- |
| `edit-full` | Paragraph reflow, fonts, images, links |
| `form-builder` | Create fillable fields |
| `sign-request` | Signature by link without accounts. The document is encrypted in the browser, the key travels only in the URL fragment, the server stores ciphertext with a 7-day TTL |
| `a11y-check` | PDF/UA and WCAG checks with a report |
| `a11y-fix` | Automatic tagging for simple documents |
| `batch` | One action across many files |
| `preflight` | Print checks and optimisation |

## 13. Configuration and deployment

- All limits, caps, TTLs, locales, feature flags and the site name live in one typed config with environment overrides.
- Static site: CDN hosting with per-origin headers. Shell and tool frame deploy as separate sites on separate origins.
- Services: Docker Compose on rented servers; images built in CI; no secrets in the repo.
- GPU workers start as scale-to-zero, pay-per-second instances and move to a dedicated server when the monthly bill justifies it. The budget is a config value.

## 14. Open technical questions

Tracked in `PROJECT_STATE.md` and resolved by spikes in Phase 0.

1. Does MuPDF WASM meet the 100 MB and 2,000 page targets single-threaded? (S03)
2. Does the cross-origin tool frame fully isolate documents from shell-origin scripts on all three browser engines, including downloads? (S03)
3. Which engine gives the best compress-to-size results in the browser? (Phase 1)
4. Job gateway language. (Phase 2)
5. OCR model selection. (Phase 3)
