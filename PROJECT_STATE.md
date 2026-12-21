# PROJECT_STATE.md

Living status file. Claude Code updates it at the end of every session. Read it first.

Last updated: 2026-12-21 (after S00)

## Current position

- **Phase:** 0, Foundations
- **Last session:** S00, repo bootstrap (done)
- **Next session:** S01, monorepo scaffold, tooling, CI, licence check, stack validation
- **Gate for this phase:** competitor test shows real gaps, and the bilingual skeleton is live

## Done

- Business plan written (kept outside the repo)
- Project documents drafted: `CLAUDE.md`, `SPECS.md`, `ROADMAP.md`, `DECISIONS.md`, `README.md`, `docs/SESSION_REPORT_TEMPLATE.md`, `docs/TEST_LIBRARY.md`, `docs/THIRD_PARTY.md`
- S00: public repo created at https://github.com/RMK90/pdf-tools with the documents, AGPL-3.0 licence, ignore rules and line-ending rules

## In progress

Nothing.

## Next up

| Session | Scope |
| --- | --- |
| S01 | Monorepo scaffold, tooling, CI, licence check, stack validation |
| S02 | i18n, RTL shell, tool registry, page generation |
| S03 | Engine spike and origin-isolation spike |
| S04 | Fixture generators and corpus runner |

## Owner tasks

| Task | Status |
| --- | --- |
| Collect the test library, see `docs/TEST_LIBRARY.md` | Not started |
| Run the competitor test, see `docs/TEST_LIBRARY.md` | Not started |
| Choose the public name and domain | Open |

## Open questions

| ID | Question | Resolve by |
| --- | --- | --- |
| Q-001 | MuPDF WASM single-threaded performance at 100 MB and 2,000 pages | S03 |
| Q-002 | Cross-origin tool frame isolation on Chromium, Firefox and WebKit | S03 |
| Q-003 | Best browser engine for compress-to-size | Phase 1 |
| Q-004 | Job gateway language | Phase 2 |
| Q-005 | OCR model selection | Phase 3 |

## Pending owner decisions

See `DECISIONS.md`, section Pending.

## Known issues

None.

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
