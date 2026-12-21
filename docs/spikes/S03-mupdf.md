# S03 spike: MuPDF WebAssembly as the browser engine

Question Q-001: does MuPDF WASM meet the targets of 100 MB and 2,000 pages, single-threaded?

**Answer: yes on a desktop computer, with room to spare.** Opening, showing the first page, merging
two such files and saving takes about 2 seconds or less in total, in all three browsers. The mobile
target of 30 MB is met in a throttled desktop browser. No real phone was tested.

Package: `mupdf` 1.28.6, in a Web Worker, without `SharedArrayBuffer` and without cross-origin
isolation.

## Speed and memory

`pnpm bench`, 2026-12-21. Windows 10, 24 logical cores, 32 GB. Median of 3 runs, a new browser for
each. Runs differed by about 10% or less. Two files of the given size are merged, so "100 MB" handles
200 MB.

| Profile | File (two of each) | load engine (ms) | open (ms) | render page 1 (ms) | merge (ms) | save (ms) | Engine memory (MB) | Process memory (MB) | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chromium | 1 MB | 61 | 4 | 27 | 3 | 4 | 23 | 144 | ok |
| Chromium | 10 MB | 59 | 6 | 42 | 60 | 25 | 84 | 250 | ok |
| Chromium | 100 MB | 52 | 6 | 185 | 567 | 228 | 733 | 1029 | ok |
| Chromium | 2,000 pages | 54 | 6 | 40 | 669 | 36 | 48 | 193 | ok |
| Chromium | 100 MB, 2,000 pages | 54 | 6 | 175 | 1299 | 280 | 826 | 1125 | ok |
| Firefox | 1 MB | 114 | 2 | 15 | 2 | 2 | 23 | n/a | ok |
| Firefox | 10 MB | 112 | 3 | 25 | 54 | 26 | 84 | n/a | ok |
| Firefox | 100 MB | 112 | 3 | 141 | 464 | 204 | 733 | n/a | ok |
| Firefox | 2,000 pages | 117 | 5 | 35 | 565 | 39 | 48 | n/a | ok |
| Firefox | 100 MB, 2,000 pages | 120 | 4 | 151 | 1062 | 251 | 826 | n/a | ok |
| WebKit | 1 MB | 73 | 8 | 31 | 15 | 15 | 23 | n/a | ok |
| WebKit | 10 MB | 70 | 13 | 62 | 73 | 38 | 84 | n/a | ok |
| WebKit | 100 MB | 86 | 8 | 257 | 707 | 312 | 733 | n/a | ok |
| WebKit | 2,000 pages | 74 | 10 | 45 | 570 | 43 | 48 | n/a | ok |
| WebKit | 100 MB, 2,000 pages | 82 | 10 | 260 | 1342 | 358 | 826 | n/a | ok |
| Mobile (Chromium) | 1 MB | 182 | 16 | 118 | 15 | 17 | 23 | 136 | ok |
| Mobile (Chromium) | 10 MB | 165 | 28 | 121 | 84 | 115 | 84 | 248 | ok |
| Mobile (Chromium) | 30 MB | 173 | 55 | 124 | 204 | 212 | 172 | 402 | ok |

- **Engine memory** is the WebAssembly memory. It only ever grows, so its size at the end is its peak.
- **Process memory** is the peak working set of the browser process that runs the page and its worker. Only Chromium tells which process that is.
- **Mobile**: Pixel 7 profile with the processor slowed down 4 times. Browsers refuse to slow down a worker ("Operation is only supported for pages, not workers"), so this profile runs the engine on the page. Its process memory includes both input files, which the worker would read from disk.

### What the numbers mean

- Input is read from disk in pieces and never held as a whole. This keeps opening at a few milliseconds for any size.
- Merging and saving need about 3.7 times the total input as engine memory for large files. The merged document and the finished file are in memory at the same time.
- **Ceiling:** WebAssembly memory ends at 2 GB. In Node, merging 2 x 300 MB worked and 2 x 400 MB failed cleanly with `too-large`.
- Memory returns to the browser only when the worker is stopped.
- The first use downloads 4.8 MB (gzip) or 3.6 MB (Brotli). The table does not show that, because it loads from the same computer.

### Limits of this test

- The files are synthetic: noise images, one simple font, no damage. Real files have more objects, more fonts and stranger structure. The corpus run (S04) has to confirm this.
- Phones differ in memory more than in speed, and iPhones stop pages that use too much. Test on real devices before promising 30 MB there.

### Proposed wording for SPECS 5.3

Keep the targets, count them per job and not per file, and add a limit: "Desktop: up to 200 MB and
4,000 pages of input in total. Mobile: 60 MB in total, to be confirmed on real phones. Above 500 MB
in total a tool refuses with `too-large` before it starts."

## Capability matrix

Proof is the test of that name in `packages/pdf-core/test/capabilities.test.ts`, unless noted.

| Tool | MuPDF WASM | API | Proof and limits |
| --- | --- | --- | --- |
| `merge` | partial | `newGraftMap`, `graftPage` | Pages are complete, but **links, annotations, form fields and bookmarks are lost**. Links and annotations can be copied separately with `graftObject` (tested). Fields and bookmarks need our own code |
| `split` | supported | `rearrangePages`, `loadOutline` | Keeps links and annotations. Splitting by size means saving and measuring |
| `extract-pages`, `delete-pages`, `reorder` | supported | `rearrangePages` | Order and content checked after saving |
| `rotate` | supported | `Rotate` entry of the page | Page size swaps |
| `compress` | supported | `loadImage`, `warp`, `asJPEG`, `writeRawStream`, `garbage=compact`, `subsetFonts` | 1 MB image page to under 100 KB. No ready-made function: we choose and replace images ourselves. `subsetFonts` was not tested |
| `compress-to-size` | supported | The same, in a search loop | Best method is still Q-003 |
| `images-to-pdf` | partial | `Image`, `addImage`, `addPage` | JPEG and PNG work. WebP is refused; the browser has to decode it, and HEIC as well |
| `pdf-to-images` | supported | `toPixmap`, `asPNG`, `asJPEG` | 300 DPI page at exact size |
| `resize-image` | supported | `warp`, `asJPEG` | Exact pixels. The browser's canvas can do this too, without the engine |
| `protect` | supported | `saveToBuffer('encrypt=aes-256,...')` | Passwords and permissions work. **A password must be quoted**: otherwise a comma in it is read as an option |
| `unlock` | supported | `authenticatePassword`, `encrypt=none` | RC4-40, RC4-128, AES-128, AES-256 |
| `watermark`, `page-numbers`, `header-footer` | partial | `addSimpleFont`, `addStream` | Latin works. Arabic: see below |
| `fill-form` | partial | `getWidgets`, `setTextValue` | Text field in Latin tested. Other field types not tested. Arabic: see below |
| `sign` | supported | `createAnnotation('Ink')`, `setStampImage` | Drawn and image signatures. A typed one needs a font we supply |
| `flatten` | supported | `bake` | Fields and annotations become page content |
| `crop` | supported | `setPageBox` | Hides the outside, does not delete it. The interface must say so |
| `metadata` | supported | `getMetaData`, `setMetaData`, trailer | Arabic title kept. XMP metadata not tested |

| Function | MuPDF WASM | Proof |
| --- | --- | --- |
| Encrypt | supported | `protect` |
| Decrypt with the password | supported | `unlock` |
| Repair | supported | A file with its end cut off is rebuilt with all pages |
| Linearise | **not supported** | The engine answers "Linearisation is no longer supported" |

**Writing Arabic.** The engine shapes Arabic correctly when we give it a font, through
`installLoadFontFunction`. Tried by hand with a font of the test computer, and checked by eye: a
text annotation and an HTML page, both with "لا" and digits, had joined letters in the right order.
The binary holds no Arabic font of its own except a basic fallback, so we must ship one. It must be a
TTF or OTF file, since this build cannot read WOFF2.

### Are qpdf and `@cantoo/pdf-lib` needed?

**No, neither.** MuPDF covers every Phase 1 tool. The only thing qpdf adds is linearising, which no
planned tool uses and which only helps files that are viewed from a web server. `pdf-lib` adds
nothing. Leaving both out saves 0.4 MB and 0.25 MB of downloads and two licence audits.

## Arabic text extraction

Findings only. `node scripts/arabic/probe.ts` prints every line. Error rate is the share of characters to fix.

| File | Error rate, whole page |
| --- | --- |
| Synthetic, glyphs map to letters | 32.8% |
| Synthetic, glyphs map to presentation forms | 32.8% (72.1% with `preserve-ligatures`) |
| Printed by Chromium with Noto Sans Arabic | 68.2% |
| Printed by Chromium with Arial, Times New Roman, Tahoma | 46.3%, 46.3%, 47.3% |
| Printed by Chromium with Segoe UI | 43.8% |

| Source | Extracted (synthetic, letters) | Error rate |
| --- | --- | --- |
| هذا نص عربي بسيط للاختبار | `هذا نص عربي بسيط لالختبار` | 8.0% |
| لا يمكن إلغاء الطلب الآن | `َال يمكن إلغاء الطلب اآلن` | 16.7% |
| كَتَبَ مُحَمَّدٌ الرِّسَالَةَ | `كَتَبَ مُحَمَّدٌ الرِّسَالَة` | 3.4% |
| رقم الفاتورة 12345 والمبلغ 1,250.75 دينار | ` دينار1,250.75  والمبلغ12345 رقم الفاتورة` | 73.2% |
| الصفحة ١٢٣ من ٤٥٦ | `الصفحة ٣٢١ من ٦٥٤` | 23.5% |
| افتح ملف PDF باستخدام Chrome الآن | ` اآلنChrome  باستخدامPDF افتح ملف` | 69.7% |
| The word مرحبا means hello | `The word  مرحباmeans hello` | 7.7% |

**The output is not in logical order.** Letters inside a run usually are. Otherwise:

1. **Lines with Arabic and Latin or digits come out with their parts in reverse order**, and spaces move. This does most of the damage.
2. **Arabic-Indic digits are reversed:** ١٢٣ becomes ٣٢١. This is the most dangerous error, because the result looks valid.
3. **Lam-alef is swapped:** لا becomes ال when one glyph maps to two letters. With Segoe UI it was right.
4. **Presentation forms are replaced by plain letters** by default. With `preserve-ligatures` they stay. Keep the default.
5. **Marks can move to a neighbouring line**, or break words apart.
6. **Noto Sans Arabic printed by Chromium is the worst case.** The dots are separate glyphs, and the true letters are given in `ActualText`. The result is reversed and cut into pieces.

Consequence: Arabic extraction needs our own reordering from glyph positions, as SPECS 6.4 plans.
MuPDF gives position and character for every glyph, so this can be built on top of it. No Phase 1 tool extracts text.

## What is inside the binary

Shipped file: `mupdf-wasm.wasm`, 10,416,688 bytes raw, 4,755,360 gzip, 3,613,369 Brotli. Code is
4.1 MB and data 6.1 MB, of which one fallback font is 3.6 MB.

Evidence: the build script and submodule commits of tag 1.28.6, licence files read at those commits,
names in the binary, and font files matched byte for byte against it. The full list with licences is
in `docs/THIRD_PARTY.md`.

## For whoever builds on this

- `asUint8Array` and `getPixels` return views into engine memory. They break when that memory grows, so copy first.
- Do not read `countObjects()` in a loop that adds objects.
- Quote every value that a user can type in an option string: `"` around it, `""` for a quote inside.
- After an unexpected engine error, stop the worker and start a new one.
