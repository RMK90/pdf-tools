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
| D-026 | 2026-12-21 | Architecture A: the tool runs in a frame inside shell pages that will carry ads. Resolves P-005. The conditions below are part of the decision | Owner decision, against the recommendation of S03. One page for tool and text, and ads visible while the tool is used |
| D-027 | 2026-12-21 | The shared tool components in `packages/ui` use Preact | Measured against Svelte, Solid and plain TypeScript, see `docs/spikes/S05-ui-framework.md`. No dependencies of its own, no build plugin, 6 KB |
| D-028 | 2026-12-21 | When merged files use the same name for a form field or a destination, the first file keeps it and later ones get the lowest free `_2`, `_3` | Predictable, and no file overwrites another. Details in `docs/tools/merge.md` |
| D-029 | 2026-12-21 | The shell policy also allows `blob:` in `frame-src` | Firefox and WebKit apply the policy of the shell page when a result is saved in the frame, and refuse it otherwise. Only a script that already runs on the page can make such an address |
| D-030 | 2026-12-22 | A file that opens without a password is processed normally by every tool, whatever its permission flags, with no prompt. Output carries no limits unless the user adds them. A file that needs a password to open still needs the one the user supplies. Supersedes the reading of S05, which asked for the password of such files | Owner decision. Hard rule 12 and SPECS 2 and 12 reworded to match |
| D-031 | 2026-12-22 | Staging is hosted on the Cloudflare free plan, as Workers static assets rather than Pages. Resolves P-004 for the staging site only | Owner chose Cloudflare. Cloudflare now points new direct-upload sites to Workers. The `_headers` and `_redirects` files and a real 404 status are documented for it, and requests for static files are free and unlimited |
| D-032 | 2026-12-22 | Staging addresses: the workers.dev subdomain `pdf-tools-staging`, with the Workers `pdf-tools-staging-shell` and `pdf-tools-staging-tool` | Owner chose the subdomain. One Worker per origin keeps the two origins apart |
| D-033 | 2026-12-22 | `/` on the shell is a 302 redirect of the server to the default locale | A temporary redirect, so the default locale can change later without browsers having cached it |
| D-034 | 2026-12-22 | Standalone mode is removed. Supersedes condition 5 of D-026; conditions 1 to 4 stay in force. The tool origin serves only frame documents, and one opened as a page sends people to the shell page of the same tool and locale | Owner decision. The residual risks of architecture A stay accepted, limited by conditions 1 to 4 |
| D-035 | 2026-12-22 | The grid of pages and the list of results scroll inside boxes of fixed height in the frame | The shell sees the height of the frame. Boxes that grew with their content would tell it how many pages a file has |
| D-036 | 2026-12-22 | Thumbnails are drawn on demand in the worker that holds the file, between the calls of the tool and most urgent first. Each new list of wanted pages drops those that left the view. The worker keeps up to 32 MB of JPEG thumbnails, the page at most 400 picture addresses, and the grid applies turns with CSS | One engine per file keeps memory low. Scrolling 2,000 pages stays smooth in all three engines, see `pnpm bench:pages` |
| D-037 | 2026-12-22 | Results are named on the device from the name of the chosen file and what was done, such as `report-pages-1-3.pdf` or `report-rotated.pdf`. Names lose control and direction characters and are cut at 80 letters. They are never written into the file. `merge` keeps `merged.pdf` | People find their files by name. Nothing of the name reaches the shell or the result's metadata |
| D-038 | 2026-12-22 | Several results also come as one ZIP, made in the worker from the saved files, without compression, with `fflate` 0.8.4 (MIT) | PDF files are compressed already. Made from the saved files, so that the parts need not stay open in the engine |
| D-039 | 2026-12-22 | Tool problems that depend on the document, such as a file without bookmarks to split at, are explained inside the frame and keep the start button waiting. They are not error codes | Every error code reaches the shell. A new one would tell it something about the document |
| D-040 | 2026-12-22 | The merge tool has no bookmarks option: it always keeps the bookmarks of every file, one list after the other. The engine keeps its `nest` and `none` modes and their golden cases, unexposed | Owner decision. One choice fewer for a result that nearly everyone wants |
| D-041 | 2026-12-22 | Compression runs in the worker on MuPDF alone: pictures are found with the size pages show them at, scaled by MuPDF and encoded with its JPEG encoder; files are saved with object streams and duplicate removal. Presets light 220 dpi at 85, balanced 150 at 75, strong 100 at 60. Compress-to-size searches a fixed ladder down to 72 dpi at 40, and turns pages into pictures only on the person's explicit choice. Resolves Q-003 | Measured in `docs/spikes/S08-compress.md`. The same bytes in Node and every browser. Browser JPEG encoders are smaller but differ by browser; a WebAssembly encoder is left for later |
| D-042 | 2026-12-22 | Sizes in compress-to-size count in thousands: 200 KB is 200,000 bytes and 1 MB is 1,000,000, as the interface shows sizes. A compressed file keeps the password of its input. `grayscale` turns pictures grey, not text or drawings | A result is then never above what the page says, and also fits forms that count in 1,024. Removing a password is a separate choice that a compression tool should not make on its own |
| D-043 | 2026-12-22 | One password rule for every tool. A single-file tool whose input needed a password to open saves its results with AES-256, the supplied password as user and owner password, and no limits: split parts, extract, delete, reorder, rotate and compress. Merge output stays unprotected. Files that open without a password give unprotected results (D-030 unchanged). Refines the compress part of D-042; a file that compression cannot make smaller still comes back exactly as it was | Owner decision. Passwords are quoted in MuPDF's option string, so commas and quotes work, which closed the known gap of commas in passwords |
| D-044 | 2026-12-22 | Split is a list of parts that people build. Each part is one file and a page is in at most one part, so neighbouring pages in different parts never run together. Quick starts (every N pages, top-level bookmarks, one file per page) fill a plan that stays editable. Pages in no part are named and left out. Parts are named `<input>-part-<n>.pdf`, padded to the number of parts. The split options `mode` and `every` and the split marks of f066980 are gone | Owner decision on the model. Padding keeps the files in order when sorted by name |
| D-045 | 2026-12-22 | Reorder moves pages directly: a tile is dragged from anywhere by mouse, by a finger held for 450 ms, or at once by its handle; chosen pages move together; buttons move earlier and later, turn and delete; undo, redo (200 steps, of order, turns, deletions and parts; choosing pages is not a step) and reset. The move-to field, the selection toolbar and the range field are not shown in reorder | Owner decision. Removing the range field from reorder is a choice of this session: choosing is by click, tap or keyboard there |
| D-046 | 2026-12-22 | Choosing pages offers All and Clear only. Odd, Even and Invert are gone from every tool; split has no selection toolbar | Owner decision |
| D-047 | 2026-12-22 | Every grid of pages has three sizes, remembered in memory while the frame is open and never stored, and a larger view of a page drawn by the worker at up to 2,000 pixels | A size stored on the device would be a persistent identifier of a kind; memory is enough for a session |
| D-048 | 2026-12-22 | Arabic writes megabyte as «ميجابايت», and the words of sizes come from the catalogue rather than from `Intl` | Owner decision. `Intl` writes «م.ب» in Arabic |

### Conditions of D-026

1. Third-party scripts on shell pages are limited to an explicit allow-list enforced by a shell CSP. The list is empty until an ad provider is chosen by a recorded decision.
2. Only ad setups that render every creative in a cross-origin frame (SafeFrame or equivalent) are eligible. No network or wrapper that injects creatives into the page DOM.
3. Ad slots are fixed, reserved, labelled containers. Never inside or overlapping the tool frame, never within a configured minimum distance of it, no sticky, floating, overlay or interstitial formats.
4. Public wording must be "ads cannot read your file", never "no third-party code on the page". The residual risks in `docs/THREAT_MODEL.md` stay documented as accepted.
5. Standalone mode: the tool origin serves each tool as a page of its own without ads, and every shell tool page links to it. Superseded by D-034.

## Pending

Defaults apply until the owner decides.

| ID | Question | Default | Needed by |
| --- | --- | --- | --- |
| P-001 | Ad type: standard ads with consent banner, or ads without tracking | Standard ads with consent banner | End of Phase 1 |
| P-002 | Monthly GPU budget while traffic is small | USD 50 | Phase 3 |
| P-003 | Public name and domain | Open | Before Phase 1 launch |
| P-004 | Hosting providers for servers and GPU, and for the production site. Staging: D-031 | Decide at first deployment | Phase 2 for servers |
