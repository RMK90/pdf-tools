# DECISIONS.md

Decision log. Append only. Decided items change only with owner approval, recorded as a new entry that supersedes the old one.

## Decided

| ID | Date | Decision | Reason |
| --- | --- | --- | --- |
| D-001 | 2026-12-21 | Open source under AGPL-3.0-or-later | Allows the strongest PDF engines, lets anyone verify the privacy promise, earns developer links |
| D-002 | 2026-12-21 | Public name undecided. Codename `pdf-tools`. Brand comes from config only | Name can change without code changes |
| D-003 | 2026-12-21 | Three fixed promises: free, no logins, documents never shared with third parties | Core positioning |
| D-004 | 2026-12-21 | Features that competitors charge for are free here. Tier 1 unlimited; tier 2 and 3 under fair-use caps | Positioning, with cost control |
| D-005 | 2026-12-21 | English and Arabic from the first release | Arabic quality is the main differentiator |
| D-006 | 2026-12-21 | AI only through self-hosted open models. Routing is sort first, AI last | Privacy promise and cost |
| D-007 | 2026-12-21 | Workflow: a planning chat writes session prompts; the owner relays; Claude Code returns session reports | Owner's established process |
| D-008 | 2026-12-21 | Tests are written red then green. No planted defects or probe tests | Owner preference |
| D-009 | 2026-12-21 | CI runs on GitHub-hosted runners only | Public repo: self-hosted runners would let fork pull requests run code on the owner's machine |
| D-010 | 2026-12-21 | Repo is public from the first commit | Free CI for public repos, open-source credibility, nothing secret in it. Reversible |
| D-011 | 2026-12-21 | Tool UI runs on a separate origin from ad-bearing pages; no dependency on `SharedArrayBuffer` | Ad scripts must not be able to read documents |
| D-012 | 2026-12-21 | No paid APIs anywhere, including tests and benchmarks | Owner constraint |
| D-013 | 2026-12-21 | BlueOak-1.0.0 and 0BSD added to the allowed licences | Owner approved in S01. Both are permissive; Astro and ESLint need packages under them |
| D-014 | 2026-12-21 | TypeScript 6.0.3, not 7.x | typescript-eslint 8.76.0 supports only TypeScript below 6.1. Revisit when it supports 7 |
| D-015 | 2026-12-21 | Node 26 (Active LTS), downloaded by pnpm through `devEngines.runtime` | Same Node version on every machine and in CI, with nothing to install by hand |
| D-016 | 2026-12-21 | Zlib and IJG added to the allowed licences | Owner approved. zlib and libjpeg-turbo are inside every current qpdf WASM build. IJG needs an acknowledgement line in shipped notices |
| D-017 | 2026-12-21 | `@cantoo/pdf-lib` replaces `pdf-lib` as the candidate for page assembly | Owner approved. The original is unmaintained. Adopt only if MuPDF cannot cover the need |
| D-018 | 2026-12-21 | Translations use a small formatter on `Intl.PluralRules`, not an ICU library | Named placeholders and CLDR plurals are all that is needed. Keys and placeholders are type-checked, with no dependency |
| D-019 | 2026-12-21 | `x-default` points to the default-locale version of the same page | `/` only redirects, and a tool page has no language-neutral version |
| D-020 | 2026-12-21 | FTL (FreeType License) added to the allowed licences | Owner approved. FreeType is inside the MuPDF binary. It needs a credit line in shipped notices, see `docs/THIRD_PARTY.md` |
| D-021 | 2026-12-21 | MIT-Modern-Variant, Unicode-3.0, Unicode-DFS-2016 and Apache-2.0 WITH LLVM-exception added to the allowed licences | Owner approved. All are permissive and are inside the MuPDF binary |
| D-022 | 2026-12-21 | Compiled-in parts whose licence has no SPDX id are allowed one by one, with the text of their header as evidence: the RC4, MD5 and SHA-2 code in MuPDF | Owner approved. The entries are under `components` in `scripts/licences/policy.json` |
| D-023 | 2026-12-21 | The bidirectional text code in MuPDF is recorded under Unicode-3.0 | Checked in MuPDF 1.28.6: `bidi-std.c` and `bidi-imp.h` say "Distributed under the Terms of Use in http://www.unicode.org/copyright.html" |
| D-024 | 2026-12-21 | MuPDF WASM is the only browser PDF engine. qpdf, pdf-lib and pdf.js are not used in the browser | Owner approved after the S03 spike. One engine covers every Phase 1 tool |
| D-025 | 2026-12-21 | Limits count per job, not per file: desktop 200 MB and 4,000 pages, mobile 60 MB (provisional), refusal above 500 MB | Owner approved. Memory grows with the total input |

## Pending

Defaults apply until the owner decides.

| ID | Question | Default | Needed by |
| --- | --- | --- | --- |
| P-001 | Ad type: standard ads with consent banner, or ads without tracking | Standard ads with consent banner | End of Phase 1 |
| P-002 | Monthly GPU budget while traffic is small | USD 50 | Phase 3 |
| P-003 | Public name and domain | Open | Before Phase 1 launch |
| P-004 | Hosting providers for static site, servers and GPU | Decide at first deployment | S02 for static, Phase 2 for servers |
| P-005 | Where the tool runs: A, in a frame inside a shell page that carries ads, or B, as its own page on the tool origin without third-party code, with ads only on shell pages. Recommended: B on a subdomain, see `docs/THREAT_MODEL.md` | A as built, with no third-party scripts on tool pages | Before the Phase 1 tool interface, and at the latest before the first ad script |
