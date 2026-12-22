# S08 spike: making PDF files smaller in the browser

Question Q-003: how should `compress` and `compress-to-size` work, with MuPDF as the only engine?

**Answer: our own pipeline on MuPDF, in the worker.** Find every picture with the size its pages
show it at, bring it down with MuPDF's own scaler, encode it with MuPDF's JPEG encoder, and write it
back; then save with object streams and duplicate removal. Compress-to-size searches a fixed ladder of
resolutions and qualities. No new dependency. Decided in D-041.

Measured with `node scripts/spikes/compress.ts` (about 40 s), 2026-12-22, on the fixtures of
`fixtures/compress.ts` and a few older ones. Similarity is the structural similarity (SSIM) of the
lightness of each page drawn at 100 dots per inch, `packages/golden/src/ssim.ts`. Times are in Node;
browsers take about as long (`pnpm bench:compress`).

## What the WebAssembly build offers

- **(a) Save options:** `garbage` (to `deduplicate`), `compress`, `compress-images`, `compress-fonts`,
  `compression-effort`, `clean`, `sanitize`, `objstms`, `linearize`. And `subsetFonts()`.
- **No image rewriting.** MuPDF's `pdf_rewrite_images` is not exposed in the JavaScript build. What
  is there: `loadImage`, `Image.toPixmap`, `Pixmap.asJPEG(quality)`, `DrawDevice` (which scales with
  MuPDF's filters when it draws a picture smaller), `writeRawStream`, and a `Device` with callbacks.
- **Where a picture is shown:** running a page through a `Device` gives each picture with its
  transform. The engine hands every use the one image it loaded, so its pointer tells which object it
  is. That gives the resolution of the largest place a page shows it.

## Measurements

### (a) Save options alone, sizes in KB

| Fixture | Input | Saved as it is | garbage=compact,compress | + objstms | + deduplicate, compress-fonts | + subsetFonts |
| --- | --- | --- | --- | --- | --- | --- |
| photos | 2443.4 | 2443.3 | 2443.4 | 2443.2 | 2443.2 | 2443.2 |
| scan-colour | 331.6 | 331.6 | 331.6 | 331.4 | 331.4 | 331.4 |
| mixed | 614.3 | 614.2 | 614.2 | 614.2 | 614.2 | 614.2 |
| optimised | 5.3 | 5.3 | 5.3 | 5.3 | 5.3 | 5.3 |
| masks | 3450.8 | 3450.8 | 3450.7 | 3450.7 | 3450.7 | 3450.7 |
| scanned | 3.6 | 3.6 | 3.6 | 3.4 | 3.4 | 3.4 |
| plain | 60.2 | 60.2 | 57.2 | 56.8 | 56.8 | 56.8 |
| structure | 4.2 | 3.9 | 4.0 | 2.4 | 2.4 | 2.4 |
| forms | 2.8 | 2.6 | 2.7 | 1.5 | 1.5 | 1.5 |

### (b) The pipeline: pictures found, brought down by MuPDF and encoded as JPEG

| Fixture | Input (KB) | Preset | Output (KB) | Saved | Lowest similarity (SSIM) | Time (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| photos | 2443.4 | light | 163.3 | 93% | 0.998 | 334 |
| photos | 2443.4 | balanced | 26.0 | 99% | 0.997 | 248 |
| photos | 2443.4 | strong | 9.9 | 100% | 0.997 | 210 |
| scan-colour | 331.6 | light | 172.5 | 48% | 1.000 | 677 |
| scan-colour | 331.6 | balanced | 75.6 | 77% | 0.999 | 430 |
| scan-colour | 331.6 | strong | 31.6 | 90% | 0.997 | 312 |
| mixed | 614.3 | light | 46.2 | 92% | 0.999 | 84 |
| mixed | 614.3 | balanced | 10.3 | 98% | 0.999 | 68 |
| mixed | 614.3 | strong | 4.6 | 99% | 0.998 | 74 |
| optimised | 5.3 | light | 5.3 | 0% | 1.000 | 7 |
| optimised | 5.3 | balanced | 5.3 | 0% | 1.000 | 7 |
| optimised | 5.3 | strong | 5.3 | 0% | 1.000 | 7 |
| masks | 3450.8 | light | 108.2 | 97% | 0.999 | 117 |
| masks | 3450.8 | balanced | 24.7 | 99% | 0.999 | 85 |
| masks | 3450.8 | strong | 10.8 | 100% | 0.999 | 73 |
| scanned | 3.6 | light | 3.4 | 5% | 1.000 | 1 |
| scanned | 3.6 | balanced | 3.4 | 5% | 1.000 | 1 |
| scanned | 3.6 | strong | 3.4 | 5% | 1.000 | 1 |
| plain | 60.2 | light | 45.9 | 24% | 0.999 | 7 |
| plain | 60.2 | balanced | 38.7 | 36% | 0.997 | 6 |
| plain | 60.2 | strong | 32.4 | 46% | 0.992 | 7 |
| structure | 4.2 | light | 2.4 | 43% | 1.000 | 3 |
| structure | 4.2 | balanced | 2.4 | 43% | 1.000 | 2 |
| structure | 4.2 | strong | 2.4 | 43% | 1.000 | 2 |
| forms | 2.8 | light | 1.5 | 47% | 1.000 | 6 |
| forms | 2.8 | balanced | 1.5 | 47% | 1.000 | 5 |
| forms | 2.8 | strong | 1.5 | 47% | 1.000 | 5 |

### (b') JPEG encoders on the same 900 by 600 photograph

| Quality | MuPDF (KB) | MuPDF SSIM | Chromium canvas (KB) | Canvas SSIM |
| --- | --- | --- | --- | --- |
| 85 | 27.6 | 0.982 | 18.9 | 0.982 |
| 75 | 13.5 | 0.981 | 8.8 | 0.981 |
| 60 | 9.0 | 0.979 | 6.0 | 0.979 |
| 40 | 8.1 | 0.977 | 5.2 | 0.977 |

## What they mean

- **(a) alone saves almost nothing on pictures.** Object streams and duplicate removal take 40 to 50%
  off files that are mostly structure (`structure`, `forms`), and 5% off text. `subsetFonts` gained
  nothing on these files and can break form fields that need letters the subset drops, so it is not
  used.
- **(b) does the work.** Photographs lose 93 to 100%, colour scans 48 to 90%, the masked and CMYK
  pictures 97 to 100%. The lowest similarity of any page in any preset was 0.992.
- **Files that are small already stay as they are.** `optimised` comes back byte for byte: no picture
  got smaller, and the rule "never larger than the input" returns the input.
- **1-bit pictures are not touched.** `scanned` saves 5% from the structure only.
- **(b') Browser encoders make smaller JPEGs at the same lightness similarity**, about a third smaller
  in Chromium. Most of that is chroma subsampling, which a lightness measure does not see: MuPDF keeps
  full colour resolution. Browser encoders differ from one browser to the next, so the same file would
  give different bytes in each browser and in Node, and compress-to-size would not be repeatable. Not
  chosen. A WebAssembly encoder such as mozjpeg (BSD and IJG licences) could give both; it is a
  dependency of about 200 KB and would need its own licence check. Suggested for later.
- **(c) Structure:** page thumbnails (`/Thumb`) are removed; unused objects go with `garbage`.

## Decision (D-041)

| Choice | Why |
| --- | --- |
| Pictures: find, scale and encode with MuPDF in the worker | Works the same in Node and in every browser, so results are repeatable and golden files hold in all engines |
| Save with `garbage=deduplicate,compress,compress-fonts,objstms` | 40 to 50% off structure-heavy files, at no cost |
| No `subsetFonts`, no `clean`, no `sanitize` | No gain measured; each can change what fields, content streams or scripts do |
| Presets by resolution and quality: light 220 dpi and 85, balanced 150 and 75, strong 100 and 60 | Similarity stays above 0.99 on every fixture |
| Bring a picture down only above 1.25 times the preset's resolution | Just above it, a smaller copy saves little and costs sharpness |
| Keep a picture whose new data is not smaller; return the input when the file is not smaller | The rules of the session prompt |

## In browsers

`pnpm bench:compress`, in a worker as the tools run it, on pages of photographs:

| Browser | File | Balanced (s) | To 1 MB (s) | Versions | Engine memory (MB) | Longest stall (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium | 10 MB | 1.1 | 3.1 | 5 | 237 | 22 |
| Chromium | 100 MB | 10.5 | | | 357 | 2 |
| Firefox | 10 MB | 1.2 | 3.4 | 5 | 197 | 2 |
| Firefox | 100 MB | 12.3 | | | 357 | 3 |
| WebKit | 10 MB | 1.2 | 3.2 | 5 | 197 | 15 |
| WebKit | 100 MB | 11.1 | | | 298 | 16 |

All within the budgets of SPECS 5.3: engine memory under 1.2 GB, no stall over 100 ms.

## Limits

- The fixtures are synthetic. Real scans and phone photos have more texture: the corpus run must
  confirm the savings and the similarity.
- Pictures inside patterns that repeat are measured at one repetition.
- A picture that no page shows (in an unused resource) is left as it is; `garbage` removes it if
  nothing refers to it.
