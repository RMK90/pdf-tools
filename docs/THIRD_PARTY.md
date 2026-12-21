# Third-party dependencies

Licence policy and register. The project licence is AGPL-3.0-or-later.

## Policy

A dependency may be added only if its licence is compatible with AGPL-3.0-or-later and permits commercial use in a hosted service. This applies to code, model weights, fonts, datasets and container base images.

| Status | Licences |
| --- | --- |
| Allowed | MIT, 0BSD, BlueOak-1.0.0, BSD-2-Clause, BSD-3-Clause, ISC, Zlib, IJG, Apache-2.0, MPL-2.0, LGPL-2.1-or-later, LGPL-3.0, GPL-3.0, GPL-2.0-or-later, AGPL-3.0, SIL OFL-1.1 (fonts), CC0, CC-BY-4.0 (data and docs) |
| Not allowed | Proprietary, SSPL, BUSL, Elastic Licence, any non-commercial or no-derivatives licence, GPL-2.0-only, model licences with revenue caps or use restrictions |
| Ask first | Anything not listed, dual-licensed packages where the open option is unclear, model weights with a custom licence |

## Procedure

1. Read the licence in the package's own repository, not only the registry metadata.
2. Check transitive dependencies with `pnpm licences:check` (and the Python equivalent). The allow-list it uses is `scripts/licences/policy.json`; keep it in step with the table above. The check reads declared licences only, so also look for bundled fonts, WASM libraries and data files inside the package.
3. Add a row to the register with the date verified.
4. Keep required notices: the build generates `THIRD_PARTY_NOTICES` from the register and lockfiles.
5. IJG licence (libjpeg-turbo): anything we ship that contains it must carry this line in its notices: "This software is based in part on the work of the Independent JPEG Group."

## Register

Status values: `proposed` (named in the plan, not yet verified), `verified` (licence read and confirmed), `rejected`.

| Name | Used for | Package and version | Licence (expected) | Status | Verified at | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Astro | Static site | `astro` 7.5.2 | MIT | verified | 2026-12-21 | Installed |
| Tailwind CSS | Styling | `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5 | MIT | verified | 2026-12-21 | Installed |
| MuPDF WASM (`mupdf`) | Browser PDF engine | `mupdf` 1.28.6 | AGPL-3.0-or-later | verified | 2026-12-21 | Not installed; S03. Source headers confirm "or any later version" |
| qpdf (WASM build) | Encrypt, decrypt, repair | `@neslinesli93/qpdf-wasm` 0.3.1 | ISC (wrapper), Apache-2.0 (qpdf), Zlib (zlib), IJG AND BSD-3-Clause AND Zlib (libjpeg-turbo) | verified | 2026-12-21 | Not installed. Zlib and IJG allowed by D-016; shipping it needs the IJG line above. S03 first checks whether MuPDF covers this role |
| pdf.js | Rendering fallback | `pdfjs-dist` 6.5.438 | Apache-2.0 (code) | verified | 2026-12-21 | Not installed. **Condition: never ship `standard_fonts/LiberationSans-*.ttf`.** They are GPL-2.0-only with a font exception, which hard rule 6 does not allow. The npm metadata does not show this. `standardFontDataUrl` is optional |
| pdf-lib (fork) | Page assembly | `@cantoo/pdf-lib` 2.11.1 | MIT | verified | 2026-12-21 | Not installed. Approved candidate (D-017), only if S03 shows that MuPDF cannot cover the need. Replaces `pdf-lib` 1.17.1, last released 2021-11-06 |
| Tesseract.js | Latin OCR in browser | `tesseract.js` 7.0.0 | Apache-2.0 | verified | 2026-12-21 | Not installed. By default it downloads its worker, core and language data from cdn.jsdelivr.net: self-host all three (hard rule 9) |
| Zod | Options validation | `zod` 4.6.7 | MIT | verified | 2026-12-21 | Installed |
| Vitest | Unit tests | `vitest` 5.1.2 | MIT | verified | 2026-12-21 | Installed |
| Playwright | E2E tests | `@playwright/test` 1.66.1 | Apache-2.0 | verified | 2026-12-21 | Installed |
| LibreOffice | Office conversion | | MPL-2.0 | proposed | | Phase 2 |
| PyMuPDF | Server PDF engine | | AGPL-3.0 | proposed | | Phase 2 |
| OCRmyPDF | Searchable PDF | | MPL-2.0 | proposed | | Phase 2 |
| Tesseract | OCR engine | | Apache-2.0 | proposed | | Phase 2 |
| Ghostscript | PDF/A, compression | | AGPL-3.0 | proposed | | Phase 2 |
| veraPDF | PDF/A and PDF/UA validation | | GPL-3.0-or-later or MPL-2.0 | proposed | | Phase 2 |
| HarfBuzz | Arabic shaping | | MIT-style | proposed | | Phase 2 |
| Valkey | Queue | | BSD-3-Clause | proposed | | Phase 2 |
| vLLM | Model serving | | Apache-2.0 | proposed | | Phase 3 |
| OCR model weights | Arabic OCR | | To be determined | proposed | | Phase 3; chosen by benchmark and licence review |
| Noto Arabic fonts | Writing Arabic into PDFs | | OFL-1.1 | proposed | | |
| Noto Sans Arabic | Arabic text of the site | `@fontsource-variable/noto-sans-arabic` 5.3.1 | OFL-1.1 | verified | 2026-12-21 | Installed. Only the Arabic subset is shipped (166 KB). The licence text is published at `/licences/noto-sans-arabic.txt` |

### Development tooling

Licences read in the upstream repositories on 2026-12-21.

| Name | Used for | Package and version | Licence | Status | Verified at | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Node.js | Runtime for scripts and builds | `node` 26.15.1 | MIT | verified | 2026-12-21 | Active LTS. pnpm downloads it |
| pnpm | Package manager | `pnpm` 12.30.1 | MIT | verified | 2026-12-21 | |
| TypeScript | Type checking | `typescript` 6.0.3 | Apache-2.0 | verified | 2026-12-21 | See D-014 |
| Node.js types | Type definitions | `@types/node` 26.6.12 | MIT | verified | 2026-12-21 | |
| Astro check | Type-checks `.astro` files | `@astrojs/check` 0.9.12 | MIT | verified | 2026-12-21 | Lives in the Astro repository, under its licence |
| ESLint | Lint | `eslint` 10.17.0, `@eslint/js` 10.0.1 | MIT | verified | 2026-12-21 | |
| typescript-eslint | Type-aware lint rules | `typescript-eslint` 8.76.0 | MIT | verified | 2026-12-21 | |
| eslint-config-prettier | Turns off lint rules that clash with Prettier | `eslint-config-prettier` 10.2.0 | MIT | verified | 2026-12-21 | |
| Prettier | Formatting | `prettier` 3.10.3 | MIT | verified | 2026-12-21 | |
| Prettier for Astro | Formats `.astro` files | `prettier-plugin-astro` 1.1.2 | MIT | verified | 2026-12-21 | |
| eslint-plugin-astro | Lints `.astro` files | `eslint-plugin-astro` 3.2.3 | MIT | verified | 2026-12-21 | |
| axe-core for Playwright | Accessibility checks in browser tests | `@axe-core/playwright` 4.14.1 | MPL-2.0 | verified | 2026-12-21 | Tests only, not shipped |
| PostCSS | Parses CSS for the direction lint | `postcss` 8.5.35 | MIT | verified | 2026-12-21 | |
| yaml | Reads the lockfile for the licence check | `yaml` 2.9.1 | ISC | verified | 2026-12-21 | |
| simple-git-hooks | Installs the Git identity hook | `simple-git-hooks` 2.14.0 | MIT | verified | 2026-12-21 | |
| GitHub Actions | CI steps | `actions/checkout` 7.0.1, `actions/setup-node` 7.2.0, `actions/cache` 6.1.0, `actions/upload-artifact` 7.0.2, `pnpm/action-setup` 6.1.1 | MIT | verified | 2026-12-21 | Pinned by commit SHA |

## Browser engine assessment

Researched 2026-12-21 from the published packages and upstream repositories; nothing was installed in the project. Sizes are uncompressed, then gzip.

| Engine | Last release | Maintenance | Single-threaded, no `SharedArrayBuffer` | Size | Alternatives |
| --- | --- | --- | --- | --- | --- |
| `mupdf` 1.28.6 | 2026-11-09 | Active, by Artifex | Yes. WASM memory is not shared; created, saved and reopened a one-page PDF in Node | WASM 10.4 MB / 4.7 MB (3.6 MB Brotli), JS 0.13 MB | None with the same scope and an open licence |
| `@neslinesli93/qpdf-wasm` 0.3.1 | 2026-11-03 | One maintainer, small project. Embeds qpdf 12.2.0; upstream is 12.4.4 (2026-12-20) | Yes. WASM memory is not shared, no thread imports | WASM 1.33 MB / 0.44 MB, JS 0.04 MB | `qpdf-wasm` 0.1.0 (2025-07-26, also qpdf 12.2.0), `@jspawn/qpdf-wasm` 0.0.2 (2022, qpdf 11.0.0, stale), or our own build from upstream |
| `pdfjs-dist` 6.5.438 | 2026-11-01 | Very active, by Mozilla | Expected yes: plain JS plus one worker. The code mentions `SharedArrayBuffer`; confirm in S03 | JS 0.47 MB + worker 1.27 MB / 0.14 + 0.38 MB, optional WASM decoders 0.9 MB | MuPDF rendering |
| `pdf-lib` 1.17.1 | 2021-11-06 | Stale: no commits on the default branch since 2021-11, 320 open issues and pull requests | Yes. Plain JS | JS 0.52 MB / 0.21 MB | `@cantoo/pdf-lib` 2.11.1 (2026-09-15, active): JS 0.61 MB / 0.25 MB |
| `tesseract.js` 7.0.0 with `tesseract.js-core` 7.0.0 | 2025-12-15 | Slow but alive: last commit 2026-05-17 | Yes. WASM memory is not shared; `SharedArrayBuffer` appears only in feature detection and type checks | WASM 2.9 MB / 1.1 MB (LSTM build), JS 0.17 MB plus loader 0.09 MB, plus language data | None maintained with the same scope found |

Not audited: libraries compiled into the MuPDF and Tesseract WASM files. Their publishers release the combined packages under the licences above.
