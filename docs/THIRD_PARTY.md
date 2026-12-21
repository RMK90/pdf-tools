# Third-party dependencies

Licence policy and register. The project licence is AGPL-3.0-or-later.

## Policy

A dependency may be added only if its licence is compatible with AGPL-3.0-or-later and permits commercial use in a hosted service. This applies to code, model weights, fonts, datasets and container base images.

| Status | Licences |
| --- | --- |
| Allowed | MIT, BSD-2-Clause, BSD-3-Clause, ISC, Apache-2.0, MPL-2.0, LGPL-2.1-or-later, LGPL-3.0, GPL-3.0, GPL-2.0-or-later, AGPL-3.0, SIL OFL-1.1 (fonts), CC0, CC-BY-4.0 (data and docs) |
| Not allowed | Proprietary, SSPL, BUSL, Elastic Licence, any non-commercial or no-derivatives licence, GPL-2.0-only, model licences with revenue caps or use restrictions |
| Ask first | Anything not listed, dual-licensed packages where the open option is unclear, model weights with a custom licence |

## Procedure

1. Read the licence in the package's own repository, not only the registry metadata.
2. Check transitive dependencies with `pnpm licences:check` (and the Python equivalent).
3. Add a row to the register with the date verified.
4. Keep required notices: the build generates `THIRD_PARTY_NOTICES` from the register and lockfiles.

## Register

Status values: `proposed` (named in the plan, not yet verified), `verified` (licence read and confirmed), `rejected`.

| Name | Used for | Licence (expected) | Status | Verified at | Notes |
| --- | --- | --- | --- | --- | --- |
| Astro | Static site | MIT | proposed | | |
| Tailwind CSS | Styling | MIT | proposed | | |
| MuPDF WASM (`mupdf`) | Browser PDF engine | AGPL-3.0 | proposed | | |
| qpdf (WASM build) | Encrypt, decrypt, repair | Apache-2.0 | proposed | | Confirm the licence of the chosen WASM build |
| pdf.js | Rendering fallback | Apache-2.0 | proposed | | |
| pdf-lib | Page assembly | MIT | proposed | | Check maintenance status; consider a maintained fork |
| Tesseract.js | Latin OCR in browser | Apache-2.0 | proposed | | |
| Zod | Options validation | MIT | proposed | | |
| Vitest | Unit tests | MIT | proposed | | |
| Playwright | E2E tests | Apache-2.0 | proposed | | |
| LibreOffice | Office conversion | MPL-2.0 | proposed | | Phase 2 |
| PyMuPDF | Server PDF engine | AGPL-3.0 | proposed | | Phase 2 |
| OCRmyPDF | Searchable PDF | MPL-2.0 | proposed | | Phase 2 |
| Tesseract | OCR engine | Apache-2.0 | proposed | | Phase 2 |
| Ghostscript | PDF/A, compression | AGPL-3.0 | proposed | | Phase 2 |
| veraPDF | PDF/A and PDF/UA validation | GPL-3.0-or-later or MPL-2.0 | proposed | | Phase 2 |
| HarfBuzz | Arabic shaping | MIT-style | proposed | | Phase 2 |
| Valkey | Queue | BSD-3-Clause | proposed | | Phase 2 |
| vLLM | Model serving | Apache-2.0 | proposed | | Phase 3 |
| OCR model weights | Arabic OCR | To be determined | proposed | | Phase 3; chosen by benchmark and licence review |
| Noto Arabic fonts | Writing Arabic into PDFs | OFL-1.1 | proposed | | |
