# Third-party dependencies

Licence policy and register. The project licence is AGPL-3.0-or-later.

## Policy

A dependency may be added only if its licence is compatible with AGPL-3.0-or-later and permits commercial use in a hosted service. This applies to code, model weights, fonts, datasets and container base images.

| Status | Licences |
| --- | --- |
| Allowed | MIT, 0BSD, BlueOak-1.0.0, BSD-2-Clause, BSD-3-Clause, ISC, Zlib, IJG, FTL, MIT-Modern-Variant, Unicode-3.0, Unicode-DFS-2016, Apache-2.0 (also WITH LLVM-exception), MPL-2.0, LGPL-2.1-or-later, LGPL-3.0, GPL-3.0, GPL-2.0-or-later, AGPL-3.0, SIL OFL-1.1 (fonts), CC0, CC-BY-4.0 (data and docs) |
| Not allowed | Proprietary, SSPL, BUSL, Elastic Licence, any non-commercial or no-derivatives licence, GPL-2.0-only, model licences with revenue caps or use restrictions |
| Ask first | Anything not listed, dual-licensed packages where the open option is unclear, model weights with a custom licence |

## Procedure

1. Read the licence in the package's own repository, not only the registry metadata.
2. Check transitive dependencies with `pnpm licences:check` (and the Python equivalent). The allow-list it uses is `scripts/licences/policy.json`; keep it in step with the table above. The check reads declared licences only, so also look for bundled fonts, WASM libraries and data files inside the package.
3. Add a row to the register with the date verified.
4. Keep required notices: the build generates `THIRD_PARTY_NOTICES` from the register and lockfiles.
5. If a licence demands a credit line, add it under "Credit lines" below.
6. If a package contains a compiled binary, audit the binary and list its parts in a table, with the texts to ship under `docs/notices/`. A part whose licence has no SPDX id needs an entry under `components` in `policy.json` that points to its text. The licence check reads both.

`pnpm notices:build` writes `THIRD_PARTY_NOTICES` from this file, `docs/notices/` and the lockfile. `pnpm build` runs it, and both sites publish the result.

## Credit lines

Shown at the top of `THIRD_PARTY_NOTICES`, word for word. Change the year when FreeType in MuPDF is updated.

From the IJG licence, for libjpeg:

> This software is based in part on the work of the Independent JPEG Group.

From the FreeType licence, with the year of the version in use:

> Portions of this software are copyright © 2026 The FreeType Project (https://freetype.org). All rights reserved.

## Register

Status values: `proposed` (named in the plan, not yet verified), `verified` (licence read and confirmed), `rejected`.

| Name | Used for | Package and version | Licence (expected) | Status | Verified at | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Astro | Static site | `astro` 7.5.2 | MIT | verified | 2026-12-21 | Installed |
| Tailwind CSS | Styling | `tailwindcss` 4.3.5, `@tailwindcss/vite` 4.3.5 | MIT | verified | 2026-12-21 | Installed |
| MuPDF WASM (`mupdf`) | Browser PDF engine | `mupdf` 1.28.6 | AGPL-3.0-or-later | verified | 2026-12-21 | Installed. Source headers confirm "or any later version". Contents of the binary: see below. The audit covers this version only |
| qpdf (WASM build) | Not used | `@neslinesli93/qpdf-wasm` 0.3.1 | ISC (wrapper), Apache-2.0 (qpdf), Zlib (zlib), IJG AND BSD-3-Clause AND Zlib (libjpeg-turbo) | verified | 2026-12-21 | Dropped from the browser: MuPDF is the only PDF engine there (D-024). qpdf on the server is a separate choice |
| pdf.js | Tests only: the reader of Firefox, for Arabic text | `pdfjs-dist` 6.5.438 | Apache-2.0 (code) | verified | 2026-12-21 | Not shipped, and no engine of the site (D-024). Installed by hand in `scripts/spikes/arabic-text/`, without its optional parts. **If it ever returns: never ship `standard_fonts/LiberationSans-*.ttf`.** See "Fonts in pdf.js" below |
| pdf-lib (fork) | Not used | `@cantoo/pdf-lib` 2.11.1 | MIT | verified | 2026-12-21 | Dropped (D-024) |
| Tesseract.js core | Text recognition in the browser | `tesseract.js-core` 7.0.0 | Apache-2.0 | verified | 2026-12-29 | One of its six binaries is used, `tesseract-core-simd-lstm`, with its loader, from our own origin. What is inside: "Contents of the Tesseract binary". Its wrapper `tesseract.js` is not installed: by default it loads from cdn.jsdelivr.net (hard rule 9) |
| Tesseract language data | Arabic, English, Spanish, German, Italian, French, Portuguese | `@tesseract.js-data/ara`, `eng`, `spa`, `deu`, `ita`, `fra`, `por` 1.0.0, folder `4.0.0_best_int` | MIT in the packages, Apache-2.0 in their repository and in `tesseract-ocr/tessdata_best` | verified | 2026-12-29 | Whole numbers made from "tessdata best". No page that was read says what they were trained on |
| Zod | Options validation | `zod` 4.6.7 | MIT | verified | 2026-12-21 | Installed. Runs while building only, not on any page |
| Preact | Components of the tools | `preact` 11.3.0 | MIT | verified | 2026-12-21 | Installed. No dependencies of its own. See D-027 |
| MozJPEG (WASM) | Not used | `@jsquash/jpeg` 1.6.0 | Apache-2.0 (package), IJG AND BSD-3-Clause (MozJPEG 3.3.1) | verified | 2026-12-23 | Not installed. Measured for compression and not adopted (D-068). Its binary was not audited |
| fflate | ZIP of the results of split, and the parts of Word files, built in the worker | `fflate` 0.8.4 | MIT | verified | 2026-12-22 | Installed in `packages/pdf-core`, and at the root for tests that open the ZIP. No dependencies. `zipSync` is used without compression, `deflateSync` and `unzipSync` for Word files, `Deflate` and `Inflate` for the ZIP tools (S41). Released 2026-12-07. See D-038 |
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
| Vazirmatn Regular | Arabic text written into documents, and the letters embedded there | `@expo-google-fonts/vazirmatn` 0.4.1 | OFL-1.1 (font), MIT (package) | verified | 2026-12-22 | Installed. 124 KB, loaded only by tools that write text. No reserved font name. Its licence allows embedding in documents. The tool origin publishes it at `/licences/vazirmatn.txt`. Chosen over the Noto Arabic fonts, see `docs/spikes/S10-text.md` |
| Vazirmatn Bold | Bold Arabic text in `add-text`, `watermark`, `page-numbers` and `header-footer` | `@expo-google-fonts/vazirmatn` 0.4.1 | OFL-1.1 (font), MIT (package) | verified | 2026-12-24 | Installed. 127 KB, version 33.003 as Regular, loaded only by these four tools (D-109). The font file names the OFL and allows embedding, no reserved font name. Same licence text as Regular |
| Noto Sans Regular | Latin, Greek and Cyrillic text written into documents | `@expo-google-fonts/noto-sans` 0.4.2 | OFL-1.1 (font), MIT (package) | verified | 2026-12-22 | Installed. 629 KB, loaded with the font above. Licence text at `/licences/noto-sans.txt` |
| Noto Sans Bold | Bold Latin, Greek and Cyrillic text in `add-text`, `watermark`, `page-numbers` and `header-footer` | `@expo-google-fonts/noto-sans` 0.4.2 | OFL-1.1 (font), MIT (package) | verified | 2026-12-24 | Installed. 631 KB, version 2.015 as Regular, loaded only by these four tools (D-109). The font file names the OFL and allows embedding, no reserved font name. Same licence text as Regular |
| Carlito, cut down and renamed "Even Line Sans" | A changed line of `edit-pdf` whose own font lacks a letter, in place of one like Calibri | `@expo-google-fonts/carlito` 0.4.1 | OFL-1.1 (font), MIT (package) | verified | 2027-01-01 | Installed. Version 1.104, four styles. **"Carlito" is a Reserved Font Name**, so the changed files carry another name inside and outside. Embedding is allowed (`fsType` 0). Made by `scripts/fonts/line-fonts.ts`: 555 letters, no hinting. Loaded by the editor alone. Licence text at `/licences/carlito.txt` |
| Gelasio, cut down and renamed "Even Line Serif" | The same, in place of one like Georgia | `@expo-google-fonts/gelasio` 0.4.1 | OFL-1.1 (font), MIT (package) | verified | 2027-01-01 | Installed. Version 1.008, four styles, no reserved font name, `fsType` 0. Together with the one above 386 KB, 206 KB with Brotli. Licence text at `/licences/gelasio.txt` |
| Nimbus Sans, Roman and Mono PS | The same, in place of ones like Arial, Times New Roman and Courier New | Inside `mupdf` 1.28.6 | OFL-1.1 | verified | 2027-01-01 | Nothing to load. No reserved font name. Listed with the parts of MuPDF below |
| Noto Sans Arabic | Arabic text of the site | `@fontsource-variable/noto-sans-arabic` 5.3.1 | OFL-1.1 | verified | 2026-12-21 | Installed. Only the Arabic subset is shipped (166 KB). Both sites publish the licence text at `/licences/noto-sans-arabic.txt` |
| Space Grotesk | Headings of the English site | `@fontsource-variable/space-grotesk` 5.3.1 | OFL-1.1 | verified | 2026-12-23 | Installed. Only the Latin subset is shipped (22 KB), and only by the shell. No reserved font name. Licence text at `/licences/space-grotesk.txt` |

### Development tooling

Licences read in the upstream repositories on 2026-12-21.

| Name | Used for | Package and version | Licence | Status | Verified at | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Node.js | Runtime for scripts and builds | `node` 26.15.1 | MIT | verified | 2026-12-21 | Active LTS. pnpm downloads it |
| pnpm | Package manager | `pnpm` 12.30.1 | MIT | verified | 2026-12-21 | |
| TypeScript | Type checking | `typescript` 6.0.3 | Apache-2.0 | verified | 2026-12-21 | See D-014 |
| Node.js types | Type definitions | `@types/node` 26.6.12 | MIT | verified | 2026-12-21 | |
| Astro check | Type-checks `.astro` files | `@astrojs/check` 0.9.12 | MIT | verified | 2026-12-21 | Lives in the Astro repository, under its licence |
| Vite | Builds the tool frame | `vite` 8.4.4 | MIT | verified | 2026-12-21 | The version Astro already uses |
| ESLint | Lint | `eslint` 10.17.0, `@eslint/js` 10.0.1 | MIT | verified | 2026-12-21 | |
| typescript-eslint | Type-aware lint rules | `typescript-eslint` 8.76.0 | MIT | verified | 2026-12-21 | |
| eslint-config-prettier | Turns off lint rules that clash with Prettier | `eslint-config-prettier` 10.2.0 | MIT | verified | 2026-12-21 | |
| Prettier | Formatting | `prettier` 3.10.3 | MIT | verified | 2026-12-21 | |
| Prettier for Astro | Formats `.astro` files | `prettier-plugin-astro` 1.1.2 | MIT | verified | 2026-12-21 | |
| eslint-plugin-astro | Lints `.astro` files | `eslint-plugin-astro` 3.2.3 | MIT | verified | 2026-12-21 | |
| axe-core for Playwright | Accessibility checks in browser tests | `@axe-core/playwright` 4.14.1 | MPL-2.0 | verified | 2026-12-21 | Tests only, not shipped |
| PostCSS | Parses CSS for the direction lint | `postcss` 8.5.35 | MIT | verified | 2026-12-21 | |
| yaml | Reads the lockfile for the licence check | `yaml` 2.9.1 | ISC | verified | 2026-12-21 | |
| pixelmatch | Compares pictures in tests | `pixelmatch` 8.0.0, with `pngjs` 7.0.0 | ISC, MIT | verified | 2026-12-21 | Tests only, not shipped |
| Reamkit | Study only: held against our writer of Word files | `reamkit` 1.40.1 | MIT | verified | 2026-12-29 | Not used and not shipped (D-193). Installed outside of the repository for `scripts/spikes/word/reamkit.ts` |
| Cairo | Tests only: a page as Chrome prints it, `fixtures/printed-page.ts` | `@expo-google-fonts/cairo` 0.4.2 | OFL-1.1 (font), MIT (package) | verified | 2026-12-29 | Installed at the root, for development. Not shipped |
| Amiri, Cairo, Noto Naskh Arabic | Study only: Arabic pages that browsers print | `@expo-google-fonts/amiri` 0.4.1, `cairo` 0.4.2, `noto-naskh-arabic` 0.4.5, and the same three of `@fontsource`, 6.0.0 | OFL-1.1 (fonts), MIT (packages) | verified | 2026-12-29 | Not shipped. Installed by hand in `scripts/spikes/arabic-printed/` |
| 34 fonts of Google Fonts, among them Amiri, Cairo, Noto Naskh Arabic and Vazirmatn | Study only: pictures of numbers. The reader of ٠ to ٩ (`digit-weights.ts`, our own, AGPL-3.0-or-later) was made from pictures drawn with 28 of them | `@expo-google-fonts/<name>`, each with its version in `docs/studies/arabic-digits.md` | OFL-1.1 (fonts), MIT (packages) | verified | 2026-12-29 | Not shipped. Installed by hand in `scripts/spikes/digits/` |
| Amiri, Caladea, Cairo, IBM Plex Sans Arabic, Markazi Text, Noto Naskh Arabic, Noto Sans, Noto Serif, Scheherazade New, Source Serif 4, Tajawal, Vazirmatn | Study only: letters and invoices | 12 packages `@expo-google-fonts/<name>`, each with its version in `scripts/spikes/builder/package.json` | OFL-1.1 (fonts), MIT (packages) | verified | 2026-12-31 | Not shipped. Installed by hand in `scripts/spikes/builder/` |
| ONNX Runtime Web, js-yaml | Study only: runs PP-OCRv5 | `onnxruntime-web` 1.31.1, `js-yaml` 4.1.1 | MIT | verified | 2026-12-29 | Not used and not shipped. Installed by hand in `scripts/spikes/digits/` |
| PP-OCRv5 Arabic recogniser, other Tesseract data (`script/Arabic`, `ara` best) | Study only: held against our reader of ٠ to ٩ | addresses and versions in `docs/studies/arabic-digits.md` | Apache-2.0 | verified | 2026-12-29 | Not used and not shipped, kept outside of Git |
| simple-git-hooks | Installs the Git identity hook | `simple-git-hooks` 2.14.0 | MIT | verified | 2026-12-21 | |
| Wrangler | Uploads the staging sites to Cloudflare | `wrangler` 4.176.0 | MIT OR Apache-2.0 | verified | 2026-12-22 | Run from this computer only, never in CI. Its install scripts stay off (`esbuild`, `workerd` in `allowBuilds`). It pulls in `workerd` (Apache-2.0) and the `cloudflare` client, all passed by `licences:check`. Usage reports are turned off by the deploy script |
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

What is compiled into the Tesseract binary is listed below, under "Contents of the Tesseract binary".

## Contents of the MuPDF binary

`mupdf-wasm.wasm` from `mupdf` 1.28.6, audited 2026-12-21. Evidence: build script and submodule commits
of tag 1.28.6, licence files at those commits, and names and font bytes found in the binary. Repeat the
audit when the version changes.

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| MuPDF | `AGPL-3.0-or-later` | `LICENSE` | Source headers |
| jbig2dec | `AGPL-3.0-or-later` | `docs/notices/mupdf/jbig2dec.txt` | `LICENSE` |
| FreeType | `FTL`, chosen over GPL-2.0-or-later | `docs/notices/mupdf/freetype.txt` | `LICENSE.TXT`, `docs/FTL.TXT`. The BDF and PCF drivers are not built in |
| HarfBuzz | `MIT-Modern-Variant` | `docs/notices/mupdf/harfbuzz.txt` | `COPYING` |
| libjpeg | `IJG` | `docs/notices/mupdf/libjpeg.txt` | `README` |
| Little CMS (Artifex fork) | `MIT` | `docs/notices/mupdf/lcms2.txt` | `LICENSE` |
| OpenJPEG | `BSD-2-Clause` | `docs/notices/mupdf/openjpeg.txt` | `LICENSE` |
| zlib | `Zlib` | `docs/notices/mupdf/zlib.txt` | `LICENSE` |
| Gumbo | `Apache-2.0` | `docs/notices/mupdf/gumbo.txt` | `COPYING` |
| cmark-gfm | `BSD-2-Clause AND MIT` | `docs/notices/mupdf/cmark-gfm.txt` | `COPYING` |
| ucdn | `ISC` | `docs/notices/mupdf/ucdn.txt` | Source header |
| AES code | `BSD-3-Clause` | `docs/notices/mupdf/crypt-aes.txt` | Source header |
| RC4 code | `LicenseRef-Kaukonen-RC4` | `docs/notices/mupdf/crypt-arc4.txt` | Header of `crypt-arc4.c`. Override in the policy |
| MD5 code | `LicenseRef-Peslyak-MD5` | `docs/notices/mupdf/crypt-md5.txt` | Header of `crypt-md5.c`. Override in the policy |
| SHA-2 code | `LicenseRef-Public-Domain` | `docs/notices/mupdf/crypt-sha2.txt` | Header of `crypt-sha2.c`. Override in the policy |
| Bidirectional text code | `Unicode-3.0` | `docs/notices/mupdf/bidi.txt` | `bidi-std.c` line 230 and `bidi-imp.h` line 16: "Distributed under the Terms of Use in http://www.unicode.org/copyright.html". Those terms place Unicode software under Unicode-3.0 (read 2026-12-21). See the note below |
| Unicode character tables | `Unicode-3.0` | `docs/notices/mupdf/unicode.txt` | Generated from Unicode 16.0.0 (`ucdn_db.h`) and 17.0.0 (`hb-ucd-table.hh`) |
| Adobe character maps | `BSD-3-Clause` | `docs/notices/mupdf/cmaps.txt` | File headers. Some shortened files carry no notice |
| Nimbus fonts, Standard Symbols, Dingbats (14 fonts) | `OFL-1.1` | `docs/notices/mupdf/fonts-urw.txt` | `OFL.txt`; every font found byte for byte |
| Droid Sans Fallback | `Apache-2.0` | `docs/notices/mupdf/fonts-droid.txt` | `NOTICE`; found in full |
| Emscripten run time | `MIT`, chosen over NCSA | `docs/notices/mupdf/emscripten.txt` | Emscripten 4.0.8, used by the build script |
| musl | `MIT` | `docs/notices/mupdf/musl.txt` | Emscripten 4.0.8, `COPYRIGHT` |
| dlmalloc | `CC0-1.0` | `docs/notices/mupdf/dlmalloc.txt` | Default allocator of Emscripten 4.0.8. Assumed: it leaves no trace in the binary |
| LLVM compiler-rt | `Apache-2.0 WITH LLVM-exception` | `docs/notices/mupdf/compiler-rt.txt` | Emscripten 4.0.8, `LICENSE.TXT` |

Not in the binary: Brotli, MuJS, extract, the XPS and SVG readers, Tesseract, Leptonica, the Noto and
Charis fonts, Droid Sans Fallback Full.

**Bidirectional text code.** The two files with the Unicode algorithm carry the Unicode terms. A third
file, `bidi.c`, is the part that calls them. Its header names Picsel (2004) and the 1999 Unicode
reference code with "All Rights Reserved" and gives no terms of its own. Artifex publishes that file as
part of MuPDF under the AGPL.

## Contents of the Tesseract binary

`tesseract-core-simd-lstm.wasm` from `tesseract.js-core` 7.0.0, audited 2026-12-29. Evidence: build
scripts and submodule commits of tag v7.0.0 (`acffef2`), licence files at those commits, and what the
binary says of itself. Repeat the audit when the version changes.

The owner allowed libpng and libtiff in S40, with their texts in the notices. Both licences are short and
permissive: use, change and sale are free if the notice stays, and libtiff forbids advertising with the
names of its authors.

| Part | Licence | Notices | Evidence |
| --- | --- | --- | --- |
| Tesseract, fork of Balearica | `Apache-2.0` | `docs/notices/tesseract/tesseract.txt` | Commit `2a9c1c4`. "5.1.0-288-g2a9c1" |
| Leptonica | `BSD-2-Clause` | `docs/notices/tesseract/leptonica.txt` | Commit `4af068b`. Names of its functions |
| libjpeg 9a | `IJG` | `docs/notices/tesseract/libjpeg.txt` | Commit `6c0fcb8`. "Copyright (C) 2014, Thomas G. Lane, Guido Vollbeding" |
| libpng 1.6.38 | `libpng-2.0`. Override in the policy | `docs/notices/tesseract/libpng.txt` | Commit `a37d483`, `LICENSE`. "1.6.38.git" |
| libtiff 4.3.0 | `libtiff`. Override in the policy | `docs/notices/tesseract/libtiff.txt` | Commit `b51bb15`, `COPYRIGHT`. Its messages |
| libwebp | `BSD-3-Clause`, with a patent grant | `docs/notices/tesseract/libwebp.txt` | Commit `20ef03e`. Messages about WebP |
| zlib 1.2.12 | `Zlib` | `docs/notices/tesseract/zlib.txt` | Commit `21767c6`, `README`. "1.2.12" |
| giflib | `MIT` | `docs/notices/tesseract/giflib.txt` | Commit `fa37672`. No trace found. The build script links it |
| OpenLibm | `MIT AND ISC AND BSD-2-Clause`, and the notice of FDLIBM | `docs/notices/tesseract/openlibm.txt` | Commit `ae2d916`. No trace found. The build script makes it. Its tests are LGPL and not built in |
| Emscripten run time | `MIT`, chosen over NCSA | `docs/notices/mupdf/emscripten.txt` | Emscripten 4.0.15, by the build script |
| musl | `MIT` | `docs/notices/mupdf/musl.txt` | Emscripten 4.0.15, assumed |
| dlmalloc | `CC0-1.0` | `docs/notices/mupdf/dlmalloc.txt` | Emscripten 4.0.15, assumed |
| LLVM libraries (compiler-rt, libc++, libc++abi) | `Apache-2.0 WITH LLVM-exception` | `docs/notices/mupdf/compiler-rt.txt` | Emscripten 4.0.15. A path of libc++abi, the others are assumed |

## Fonts in pdf.js

Read in `pdfjs-dist` 6.5.438, folder `standard_fonts`. Not shipped.

| Files | Licence file | Licence |
| --- | --- | --- |
| `Foxit*.pfb` (10) | `LICENSE_FOXIT`: "Copyright 2014 PDFium Authors. All rights reserved. Redistribution and use in source and binary forms, with or without modification, are permitted [...]" with three conditions | BSD-3-Clause |
| `LiberationSans-*.ttf` (4, version 1.07.4) | `LICENSE_LIBERATION`: "Red Hat, Inc. grants to the user a license to this work pursuant to the GNU General Public License v.2 with the exceptions set forth below and such other terms as are set forth in this End User License Agreement" | No SPDX id fits. In substance GPL-2.0-only with a document-embedding exception and an extra condition on physical products |

There is no "or any later version" for the Liberation fonts, so hard rule 6 excludes them. The Foxit
fonts are allowed. `Font-exception-2.0` does not describe the Liberation text exactly, because of the
extra condition and the surrounding agreement; use `LicenseRef-Liberation-1` if an id is ever needed.
The next pdf.js release may not need these fonts: a change of 2026-10-31 generates standard fonts another way.
