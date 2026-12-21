# PROJECT_STATE.md

Living status file. Claude Code updates it at the end of every session. Read it first.

Last updated: 2026-12-21 (after S03)

## Current position

- **Phase:** 0, Foundations
- **Last session:** S03, tool frame, isolation proof, MuPDF spike (done)
- **Next session:** S04, fixture generators and corpus runner
- **Gate for this phase:** competitor test shows real gaps, and the bilingual skeleton is live

## Done

- Business plan written (kept outside the repo)
- Project documents drafted: `CLAUDE.md`, `SPECS.md`, `ROADMAP.md`, `DECISIONS.md`, `README.md`, `docs/SESSION_REPORT_TEMPLATE.md`, `docs/TEST_LIBRARY.md`, `docs/THIRD_PARTY.md`
- S00: public repo created at https://github.com/RMK90/pdf-tools with the documents, AGPL-3.0 licence, ignore rules and line-ending rules
- S01: pnpm workspace, typed site config, minimal Astro site, unit and browser tests, licence check, CI, Git identity guard; browser engines researched and licence-checked
- S02: English and Arabic site shell, translations with checks, tool registry, generated pages, sitemap, direction lint, JavaScript budget, accessibility and layout tests
- S03: tool frame on its own origin, message protocol, isolation and zero-network tests on three engines, MuPDF in a worker, a bare merge tool in both languages, benchmarks, capability matrix, threat model

## In progress

Nothing.

## Next up

| Session | Scope |
| --- | --- |
| S04 | Fixture generators and corpus runner |

### Carried to later sessions

- Before the first deployment: settle the licences in the MuPDF binary that the policy does not list, and generate `THIRD_PARTY_NOTICES` with the IJG and FreeType credit lines.
- Real merge tool: links, annotations, form fields and bookmarks are lost by a plain page copy. See the matrix in `docs/spikes/S03-mupdf.md`.
- Ship an Arabic font as TTF or OTF for watermark, page numbers, forms and typed signatures.
- Arabic extraction needs its own reordering from glyph positions (SPECS 6.4).
- Test memory on real phones before promising 30 MB there.

## Owner tasks

| Task | Status |
| --- | --- |
| Collect the test library, see `docs/TEST_LIBRARY.md` | Not started |
| Run the competitor test, see `docs/TEST_LIBRARY.md` | Not started |
| Choose the public name and domain | Open |

## Open questions

| ID | Question | Resolve by |
| --- | --- | --- |
| Q-001 | MuPDF WASM single-threaded performance at 100 MB and 2,000 pages | Resolved in S03: met on desktop in all three browsers, about 2 seconds at most. Real phones and real files still to be tested. `docs/spikes/S03-mupdf.md` |
| Q-002 | Cross-origin tool frame isolation on Chromium, Firefox and WebKit | Resolved in S03: the frame is sealed in all three. A hostile shell script can still replace the frame with a copy, see P-005. `docs/spikes/S03-isolation.md` |
| Q-003 | Best method for compress-to-size. The engine is MuPDF, which can replace images; the open part is how to search scale and quality | Phase 1 |
| Q-004 | Job gateway language | Phase 2 |
| Q-005 | OCR model selection | Phase 3 |
| Q-007 | Licences inside the MuPDF binary that the policy does not list | Before first deployment |
| Q-006 | Zlib and IJG licences | Resolved: allowed (D-016) |

## Pending owner decisions

See `DECISIONS.md`, section Pending.

## Known issues

- `pdfjs-dist` bundles GPL-2.0-only fonts that must not be shipped; see `docs/THIRD_PARTY.md`.
- When the pnpm pin changes, run the install with pnpm 12 or later. An older global pnpm does not record the pin in `pnpm-lock.yaml`, and CI then fails. The owner machine now has pnpm 12.
- Playwright's Windows build of WebKit never moves focus to links with Tab, so the Tab-order test is skipped there. It runs on Linux in CI.
- Security software on the owner computer adds a script to unencrypted pages in Firefox. The zero-network test ignores that host outside CI only.
- The Windows build of WebKit cannot create OPFS files in tests, so that check finds nothing there to protect.
- The merge tool of S03 is a bare test tool on the placeholder page. It is not the Phase 1 merge tool.

## Metrics

Filled in once the corpus runner exists.

| Metric | Value |
| --- | --- |
| Tools done | 0 |
| Corpus pass rate | n/a |
| E2E pass rate | n/a |
| Arabic extraction CER | n/a |

## Session log

| Session | Date | Branch | Outcome |
| --- | --- | --- | --- |
| S00 | 2026-12-21 | main | Done: public repo created, licence and ignore rules added, documents pushed |
| S01 | 2026-12-21 | s01-scaffold | Done: workspace, config, site, tests, licence check, CI and identity guard in place |
| S02 | 2026-12-21 | s02-shell | Done: bilingual shell, tool registry and generated pages in place, with checks in CI |
| S03 | 2026-12-21 | s03-spikes | Done: tool frame and isolation proven, MuPDF chosen as the only browser engine needed, threat model written |
