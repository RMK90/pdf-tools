# ROADMAP.md

Rewritten in S46 by decision of the owner (D-264) to say what is true now. The roadmap of before had six phases, and its phases 2 and 3 were servers and AI of our own. **Every tool that exists runs in the browser. No server and no AI of ours is planned at present.** What became of each item stands below, and nothing was struck without a trace. The old text is in Git: `git show 07421218:ROADMAP.md`.

Two plans go on from here:

- **The editor and the builder:** `docs/EDITOR_PLAN.md`, in eleven phases (D-263). Most new work follows it.
- **The public site:** the gates of Phase 0 and Phase 1 below, which are still open.

## Phase 0: Foundations

**Goal:** a working bilingual skeleton, proven engines, and evidence that the target gaps are real.

S00 to S04: repository, scaffold, site shell in English and Arabic, the spikes for the engine and the frame, and the test harness. All built.

**Gate:** competitor test recorded and showing real gaps; skeleton deployed; Q-001 and Q-002 answered.

**Open:** the competitor test, by the owner (`docs/COMPETITOR_TEST.md`). The rest of the gate is met.

## Phase 1: Browser tools and launch

**Status:** begun in S05 with the owner's approval, while the gate of Phase 0 was open. The site is public since 2026-12-24 (S18), in seven languages since S31. All tools of `SPECS.md` section 12, Phase 1, are built and public.

**Goal:** all tier 1 tools in `SPECS.md` section 12, public launch, ads enabled.

| Batch | State |
| --- | --- |
| 1 to 6: pages, size, images, protection and marks, forms and signing, the rest | Public |
| 7: texts for every tool page | Public, in seven languages |
| 8: legal pages, source link, performance, deployment | Done. The service worker waits (D-080) |
| 9: ads | Built and off on the public site. Waits for Google and for the owner |

**Gate:** every tool meets the definition of done on Chromium, Firefox, WebKit and mobile viewports, with files up to 100 MB on desktop.

**Open:** the corpus run of every tool, which waits for the owner's test library (`docs/TEST_LIBRARY.md`), and ads.

## What became of Phase 2: server tools and Arabic rules, no AI

Its goal was "tier 2 pipeline and the rule-based Arabic layer". The studies S21 and S38 showed that the tools can run on the device, and so they were built there.

| Item | What became of it |
| --- | --- |
| Batch before the gateway: `repair`, `convert-image`, `compress-image`, `pdf-to-text`, `crop-image`, `bates`, `compare`, `redact` | Built in S22 and public, in the browser |
| 1. Gateway, queue, sandboxed CPU worker, proof-of-work, rate limits, deletion guarantees | Not built. Nothing that exists needs it. See "Later" |
| 2. `office-to-pdf` | Not built. Two ways to do it in the browser were studied in S38 (`docs/studies/office-to-pdf.md`) and neither was good enough in Arabic (D-190). Now phase 8 of the editor plan, in the browser |
| 3. Arabic text rules library with ground-truth tests on the corpus | Built: `packages/reading`, used by `pdf-to-text`, `compare`, PDF to Word and PDF to Excel, and `repair-arabic` besides. Measured on public files, since the corpus is empty |
| 4. `pdf-to-word`, `pdf-to-excel` for digital files | Public since S41 and S42, in the browser |
| 5. `edit-text` | A part of the editor and no tool of its own (D-251). On staging since S45, one line at a time. Adding text is public as `add-text` |
| 6. `pdfa` | Not built. Phase 8 of the editor plan |
| 6. `ocr-latin` | Public since S43, in the browser, as a part of `ocr` |
| 7. Public results page comparing Arabic conversion quality against named competitors | Not built. It needs the competitor test of Phase 0 |

**Its gate:** "Arabic digital files convert measurably better than on the top five competitor sites, on the corpus, with results published." Not met and not failed: nobody has measured it, because the corpus and the competitor test are missing.

## What became of Phase 3: own AI, kept private

Its goal was "tier 3 on self-hosted open models".

| Item | What became of it |
| --- | --- |
| 1. OCR model benchmark on the corpus; licence review of each candidate | Done another way: engines that run in the browser were compared on public pages in S38 (`docs/studies/ocr.md`), and Tesseract was chosen (D-191). No model for a GPU was tried |
| 2. GPU worker, scale-to-zero deployment, budget guard | Not built. See "Later" |
| 3. `ocr-arabic` | Public since S43, in the browser, as a part of `ocr`. Numbers in ٠ to ٩ are often misread, and the tool says so |
| 3. `scan-to-word` | Public since S43, as a page of `pdf-to-word` |
| 3. `scan-to-excel` | On staging since S44, as a page of `pdf-to-excel`. Stays there until the owner says otherwise, and waits for a person's count of its tables (D-243) |
| 3. `table-extract` | No tool of its own. Tables with and without lines are found in PDF to Word and PDF to Excel, and those without lines often are not |
| 4. `bank-statement` with templates, fallback and reconciliation | Not built, and not planned. Templates and sums could be done in the browser, the fallback to a model could not. See "Later" |
| 5. External security review | Not done. It costs money. See "Later" |

**Its gate:** "published Arabic OCR accuracy ahead of competitors on the corpus; GPU cost inside the configured budget." The first half has not been measured against others. The second has no object.

## What became of Phase 4: Pro depth

| Item | What became of it |
| --- | --- |
| `edit-full` | Phase 5 of the editor plan. Text that flows on to the next line is not planned |
| `form-builder` | Phase 6 of the editor plan. Studied in S46: `docs/studies/forms.md` |
| `sign-request` | Needs a server that holds a file. See "Later". Signatures with a certificate are phase 7 of the editor plan, on the device |
| `a11y-check`, `a11y-fix` | Phase 9 of the editor plan |
| `batch` | No tool of its own. Several tools take many files at once |
| `preflight` | Not planned, as a tool for print shops (D-263) |

**Its gate:** "tool list matches the main tools of commercial PDF suites; every tool meets the definition of done." It lives on as the goal of the editor: every feature that Acrobat sells, on the device (D-252).

## What became of Phase 5: expansion

| Item | What became of it |
| --- | --- |
| More file types | Images and ZIP files: public. Office files: phase 8 of the editor plan. E-books and scanning with a phone: not begun |
| More languages: Urdu and Persian first | Spanish, Portuguese (Brazil), French, German and Italian came first and are public. Persian is postponed, Urdu not begun |
| Installable offline app, browser extension, desktop app, mobile apps | The site can be installed, without offline use (D-132). The installed app is phase 10 of the editor plan. The others are not begun |
| Paid products: self-hosted business edition, developer API, bulk processing | Not begun. See "Later" |
| Specialist packs: upload portals, legal, accessibility for organisations, e-invoices | Pages for photos and sizes of upload portals are public. The others are not begun |

## Later, for the owner to decide

Each of these needs a server or money, and none is planned. What one of them would bring back into force is named with it.

| What | What it needs | What is affected |
| --- | --- | --- |
| Gateway, queue and CPU workers | Rented servers, and files that leave the device | Hard rules 4 and 5, the privacy page, `docs/THREAT_MODEL.md`. Q-004 |
| Office to PDF with the full LibreOffice | A server. Or 50 MB and 2 GB of memory in the browser | As above. `docs/studies/office-to-pdf.md` |
| GPU worker and models of our own | A GPU by the hour: P-002 names a budget | As above. Q-005 |
| `bank-statement` with a model for unknown banks | The same | As above |
| `sign-request` | A server that holds encrypted files for seven days | The promise that no file leaves the device |
| External security review | Money | |
| Paid products | The operator must be named (D-093), and terms of their own | D-003, D-093 |
