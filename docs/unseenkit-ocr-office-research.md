# UnseenKit: OCR and Office conversion, research

Written by the planning chat on 29 December 2026. Outside research plus quick probes in the planning chat's own workspace. Nothing here was measured on the project's browsers or phones: that is Claude Code's part (section 7).

Marks: **[read]** = I read it on the source's own page. **[probe]** = I ran it myself (2-core Linux box, synthetic files). **[not checked]** = I could not verify it.

## 1. Bottom line

| Area | Can it run fully in the browser, free? | Are we first? | Where we can stand out |
| --- | --- | --- | --- |
| OCR (searchable PDF, image to text) | Yes. Tesseract is small, fast and needs no special headers | No. BentoPDF and others ship Tesseract | Arabic done properly: a text layer whose numbers and English words search the right way round, a check of our own result, honest limits |
| Word, Excel, PowerPoint to PDF | Yes, with LibreOffice compiled to WebAssembly, about 50 MB compressed | No. BentoPDF, PDF Freely, MiOffice ship it | Fonts (use the visitor's own Calibri where the browser allows), Arabic documents, saying what was substituted |
| PDF to Word | No free engine does Arabic. The open one says "left to right language" only, Adobe says it does not support right to left | **Yes, for Arabic** | Our own reconstruction on MuPDF, Arabic first. This is the largest opening found |
| PDF to Excel | Yes, by our own table detection | Partly | Arabic tables, columns in the right order |

Recommended order after the Arabic text study of S37: **OCR, then PDF to Word, then Office to PDF, then PDF to Excel.**

## 2. What the project's own rules mean here

- Nothing leaves the device, no paid API: every engine must be WebAssembly or a local model. Rules out every cloud OCR and commercial SDK.
- AGPL-3.0-or-later project: Apache-2.0, MIT, BSD, MPL-2.0 and AGPL parts fit. Model licences that forbid commercial use do not (the site carries ads).
- No third-party script on the tool origin: engines and language data are self-hosted, version-pinned.
- "No network from the tool once a file is open": OCR language data (1.6 to 21 MB) and a 50 MB office engine are fetched on demand. **Needs an owner decision**: either such files may be fetched from the tool origin after a file is open (never with file data), or the language is chosen and loaded before the file is opened.
- Ads live on the shell page. Threaded WebAssembly needs cross-origin isolation, which classic headers on the shell would break ads (section 4.2).

## 3. OCR

### 3.1 Engines

| Engine | Licence | Download | Needs isolation | Arabic | Notes |
| --- | --- | --- | --- | --- | --- |
| Tesseract via tesseract.js 7.0.0 | Apache-2.0 | core 2.9 MB (LSTM) or 3.5 MB; Arabic data 1.6 MB, English 2.9 MB (gz) [probe] | No (parallel = several workers) | Yes, own model | v7 adds a relaxed-SIMD build, 15-35% faster than v6; v6 fixed the memory leak [read]. No PDF in or out |
| Scribe.js | AGPL-3.0 | "multiple megabytes" more | No | Says nothing about right to left [read] | Built on a Tesseract fork; combines two Tesseract models; reads and writes PDFs; quality mode costs 40-90% more time; gives no accuracy numbers [read] |
| PaddleOCR PP-OCRv5 Arabic recogniser + a detector, on ONNX Runtime Web | Apache-2.0 (code and models) | Arabic recogniser 7.6 MB as ONNX; PP-OCRv6 small detector 9.9 MB, small recogniser 21.2 MB [read, probe] | Threads need it; single thread works without | `arabic_PP-OCRv5_mobile_rec`: Arabic, Persian, Urdu | Official browser SDK exists: `@paddleocr/paddleocr-js` 0.4.2, models can be self-hosted [read]. **PP-OCRv6 (June 2026) has no Arabic**: one model for Chinese, English, Japanese and 46 Latin-script languages [read] |
| Vision-language models in the browser (LightOnOCR-3 0.8B, Granite-Docling 258M, PaddleOCR-VL 0.9B) | Apache-2.0 | hundreds of MB to over 1 GB | WebGPU | Varies, unproven for Arabic in a browser | LightOnOCR-3 already runs in a browser on WebGPU [read]. Far more accurate than classic engines on hard pages, but desktop GPUs only. Not for now |
| Surya | Licence [not checked] | large | - | - | Scored worst on Arabic in KITAB-Bench (CER 4.95). Out |
| Browser's own text detection | - | 0 | - | - | Not available to web pages in a usable form. Out |

### 3.2 Accuracy: what is published

- **KITAB-Bench** (MBZUAI, ACL Findings 2025; 3,760 Arabic image-to-text samples) [read]. Average character error rate: Tesseract 0.54, EasyOCR 0.58, PaddleOCR 0.79 (an old version), Surya 4.95; Gemini-2.0-Flash 0.13, AIN-7B 0.20, GPT-4o 0.31. Tesseract per set: clean print 0.01 (ArabicOCR), 0.14 (PATS), 0.31 (Hindawi, ISI-PPT); historical print 0.72; handwriting 0.6 to 1.0. Lesson: classic engines are fine on clean modern print and collapse on handwriting and old books.
- **PP-OCRv5 Arabic, re-scored on KITAB-Bench images** by a community model author [read]: PATS 11.8% CER (Tesseract 14%), ISI-PPT 17.0% (Tesseract 31%), historical print 51.8%. A community fine-tune on the v6 architecture gets 10.2%, 13.5%, 50.3%; it is Apache-2.0, trained on synthetic print, has no ONNX file on its page, and lists gaps: diacritics, Nastaliq, degraded print.
- Paddle's own number for the PP-OCRv5 Arabic model: 81.27% on its 2,676-image set, 22.83 points above the previous generation [read].
- **Open OCR benchmark, November 2026** (English, French, German, Latin; no Arabic) [read]. Mean accuracy: Tesseract 5 67.8 (old books 95.7, modern PDFs 50.7, handwriting 43.9), PaddleOCR with PP-OCRv6 medium 71.9 (books 84.3, handwriting 85.9), RapidOCR with v6 small 66.2; the vision-language models 91 to 95. The author's advice for CPU-only use is Tesseract; it also handles two-column pages, which PaddleOCR and RapidOCR fail.

### 3.3 Accuracy and speed: my probe

Ten paragraphs of ordinary Arabic prose (about 150 words, with numbers, a date, a percentage and one English word), rendered by Chromium in four fonts, as a 200 dpi PNG ("clean") and degraded ("bad": rotated 1.2 degrees, about 120 dpi, blur, noise, JPEG 55). Tesseract.js 7 in Node, the same WebAssembly the browser runs. CER = characters wrong, WER = words wrong.

| Font | Clean CER / WER | Bad CER / WER | Time per page |
| --- | --- | --- | --- |
| Amiri | 3.5% / 13.8% | 4.0% / 13.8% | 1.6 s, 0.9 s |
| Noto Naskh Arabic | 1.3% / 2.0% | 1.6% / 3.3% | 1.3 s, 1.4 s |
| Noto Sans Arabic | 3.6% / 7.9% | 3.4% / 10.5% | 1.6 s, 1.4 s |
| Cairo | 2.6% / 5.9% | 2.1% / 5.3% | 1.6 s, 1.2 s |
| English, serif | 0.0% / 0.0% | 0.0% / 0.0% | 1.4 s, 0.9 s |

- Arabic and English together (`ara+eng`): slower (2.3 to 2.5 s) and not better (Naskh 1.9% / 3.3%, Amiri 4.9% / 13.8%).
- Typical Arabic errors: "12.5%" read as "9612.5", the Arabic comma read as "»".
- PP-OCRv6 small through native ONNX Runtime on the same box: English 0.0% / 0.0%, 5.3 s for the first page and 2.6 s for the second. Slower than Tesseract's WebAssembly, and 31 MB of models.
- **PP-OCRv5 Arabic: not tested by me.** Its model is not in the package I could reach.
- These are synthetic pages in modern fonts. Real scans, stamps, tables, two columns, older typewriter fonts and phone photos are not covered.

### 3.4 The searchable PDF for Arabic is a trap [probe]

Tesseract 5.3.4's own searchable PDF of the Naskh page: Arabic phrases are found in reading order, but **numbers are reversed in the text layer** ("2014" comes out as "4102", "15/06/2026" as "6202/60/51") and the English word "Finance" is not found. Adobe forum users report the same of Tesseract-made Arabic PDFs.

So the text layer for right-to-left lines must be written by our own code, with left-to-right runs (numbers, Latin words) in their own direction, and then tested by search and copy in Chromium's viewer, Firefox's, Safari's and Acrobat. This is also where the S35 rule fits: the tool reads its own result back and compares it with what was recognised.

### 3.5 Rivals

- iLovePDF: OCR is in the paid plan. Smallpdf: two tasks a day with an account. Adobe online: sign in to download. PDF24: free, on their server (offline only in the Windows app). i2OCR: one page per request [read, from comparison articles, not from each vendor's page].
- BentoPDF (open source, in the browser): OCR with tesseract.js 7.0.0, searchable PDF out, English by default [read].
- Nobody found claims a correct Arabic text layer.

### 3.6 What people search (Google autocomplete, 29 Dec)

- en: ocr pdf to word / free / online / to text / to excel; make pdf searchable (free, online); image to text (converter, free); arabic ocr (online, pdf, pdf to word, free).
- ar: تحويل الصورة الى نص (مكتوب، word، مجانًا، بنفس التنسيق); استخراج النص من pdf (مجانا، عربي، ممسوح ضوئيًا، مصور); تحويل ملف pdf ممسوح ضوئياً إلى word (مجانًا، أون لاين).

### 3.7 Recommendation

1. **Tesseract first**, through tesseract.js, with our own page pipeline on MuPDF (render, recognise, write the text layer). Small, fast, no header changes, works on phones, the best classic engine on printed pages.
2. **Measure PP-OCRv5 Arabic as a second engine** for photos and poor scans. Add it only if it clearly wins on real Arabic pages; it costs about 20 to 30 MB and is weaker on columns.
3. **No vision-language model now.** Revisit as "best quality on this computer" for desktops with WebGPU.
4. Three tools from one engine: OCR PDF (searchable), image to text, and later scanned PDF to Word.
5. Stand out by: the Arabic text layer of 3.4; a result that is checked; words of low confidence shown before saving; the size of a language shown before it is downloaded, then kept for next time; no limits; the page says what it cannot read (handwriting, old print, diacritics, Nastaliq).

## 4. Word, Excel, PowerPoint to PDF

### 4.1 Options

| Option | Licence | Fidelity | Cost | Verdict |
| --- | --- | --- | --- | --- |
| LibreOffice as WebAssembly (ZetaOffice build, `zetajs` wrapper) | wrapper MIT; LibreOffice MPL-2.0 [licence of the build not checked] | The real LibreOffice engine; full right-to-left support | About 50 MB compressed, about 250 MB unpacked; needs SharedArrayBuffer [read]. Phones [not checked] | **The candidate** |
| OnlyOffice `x2t` as WebAssembly (CryptPad's build) + the editor's layout code | AGPL-3.0 | High for Word files; right-to-left only "better" since version 9.0 (June 2025), complaints continue [read] | Engine 6.5 MB + fonts 7 MB, but PDF needs the editor code to lay pages out [read]; isolation need [not checked] | Second candidate, measure |
| MuPDF reading the .docx itself | already shipped | Text only [probe] | 0 | Out |
| .docx to HTML, then print | MIT/BSD | Low, and the visitor gets a print dialog | small | Out |
| Commercial browser SDKs | paid | high | paid | Out |

Probe of MuPDF 1.28.6 reading my test .docx (heading, bold, italic, colour, bullets, numbering, table, picture, an Arabic line, two pages): done in 38 ms, but the page became A5, the table one cell per line, no bullets, no bold, no picture, the Arabic line missing. LibreOffice rendered the same file faithfully, with Carlito, Caladea, Liberation and DejaVu in place of Calibri, Cambria, Times New Roman and the Arabic font.

### 4.2 Isolation and ads

- Threaded WebAssembly needs a cross-origin isolated page.
- Classic way: two headers on the top page, and every embedded thing must opt in. Third-party ads do not.
- `Document-Isolation-Policy: isolate-and-credentialless`: one document, also an iframe, isolates itself without its parent. Chrome and Edge 137 on desktop (May 2025), Chrome 146 on Android; Firefox has an implementation bug open since August 2026; Safari no [read]. WordPress uses it for its editor. Its explainer names ad-funded web apps as the reason it exists.
- Plan to measure: the tool frame sends that header; the shell and its ads stay as they are. For Firefox and Safari: the converter opens as a page of its own on the tool origin with the classic headers (no ads on that page), or the tool says which browsers it works in. **Owner decision after the measurement.**
- [not checked] Whether this works inside our sandboxed frame, and whether `x2t` needs isolation at all.

### 4.3 Fonts

- Office files name Calibri, Cambria, Arial, Times New Roman. Free fonts with the same letter widths exist (Carlito, Caladea, Liberation), so line and page breaks stay. LibreOffice used them in my probe.
- Arabic Office fonts (Traditional Arabic, Simplified Arabic, Arabic Typesetting, Sakkal Majalla): no same-width free twins that I could confirm. LibreOffice fell back to DejaVu Sans here. We ship Amiri, Noto Naskh Arabic, Noto Sans Arabic and map to the nearest.
- **Stand-out:** the Local Font Access API lets a page read the visitor's installed fonts after a permission prompt. Chrome and Edge 103+ on desktop only; not Firefox, not Safari [read]. With it, Calibri stays Calibri and Traditional Arabic stays itself, with nothing uploaded. Searches show the need: "word to pdf without changing font", «تحويل word الى pdf بدون تغيير الخط», «... يدعم العربية بدون اخطاء».
- The result says which fonts were replaced.

### 4.4 Recommendation

LibreOffice WebAssembly, self-hosted, loaded only when the tool is used, with a clear download size. It is parity with rivals, so it comes after the two areas where we can lead.

## 5. PDF to Word, Excel, PowerPoint

### 5.1 What exists

| Option | Result |
| --- | --- |
| MuPDF's own DOCX writer | Exists since 1.19, "experimental", "limited support for detecting tables" [read]. **Not in the WebAssembly we ship**: `DocumentWriter(..., 'docx')` gives "unknown output document format", `'odt'` gives "DOCX/ODT writer not enabled" [probe]. Would need our own MuPDF build |
| pdf2docx (what BentoPDF's PyMuPDF module uses) | README limits: text-based PDFs, "Left to right language", one or two columns, lists and headers "TODO". No longer maintained by Artifex, relicensed MIT [read] |
| Adobe Acrobat | Its former principal scientist, on Adobe's forum: export to Office formats does not support right-to-left languages. Users still report reversed, disjointed Arabic with Acrobat Pro 2025 [read] |
| LibreOffice PDF import | Makes drawing objects, not a document. Out |
| Layout models (Paddle's PP-DocLayout, Docling) | For scans and complex pages later; tens to hundreds of MB |

### 5.2 Probe of pdf2docx 0.5

- English, Word-like PDF: heading, bold, italic, colour, bordered table and picture kept. Bullets and numbering broken into a table-like block.
- Arabic PDF (heading, two paragraphs with numbers, an English word and a date, a 3x3 table, bullets): heading size lost; pieces of sentences in the wrong order; "الأول" written "األول"; **no right-to-left property on any paragraph or run**; table columns mirrored and running off the page; bullets broken. Not usable.

### 5.3 What people search

«تحويل pdf الى word يدعم اللغة العربية كامل مجاني», «... يدعم العربية بدون اخطاء مجانا», «... قابل للتعديل»; «تحويل pdf الى excel يدعم العربية بدون اخطاء»; en: "arabic pdf to word (converter online free editable, ocr)", "pdf to word converter free no sign up", "... free offline". Arabic users ask for exactly the thing nobody free delivers.

### 5.4 Recommendation

Build our own PDF to Word on MuPDF's structured text, writing the .docx ourselves, **Arabic first**:

- First version: text-based PDFs; paragraphs with size, bold, italic, colour; headings by size; pictures; ruled tables; simple lists; one and two columns; right-to-left paragraphs with numbers and Latin words in their own runs; page breaks.
- It builds on what exists: `letters.ts`, the comparison of pages, and the Arabic text study of S37 (order of a line, presentation forms, ToUnicode).
- Check: convert the .docx back to PDF (LibreOffice on the build computer, as a test tool only) and compare text order and look with the source. In the product: the tool reads its .docx back and compares the text with the PDF's.
- Honest limits on the page: complex layouts, scans (until OCR feeds it), forms.
- PDF to Excel next, reusing the table code: ruled tables from the page's lines, others from columns of text; Arabic column order right.
- PDF to PowerPoint: low demand in the searches seen, later.

## 6. Order and size of the work

| Step | What | Sessions (guess) |
| --- | --- | --- |
| 0 | S37 Arabic text study (running) | - |
| 1 | OCR study: measure section 7 | 1 |
| 2 | OCR PDF and image to text, seven languages | 2 |
| 3 | PDF to Word: study, engine, interface | 3 to 4 |
| 4 | Office to PDF: isolation and size study, then the tool | 2 to 3 |
| 5 | PDF to Excel | 1 to 2 |
| 6 | Scanned PDF to Word (OCR into step 3) | 1 |

## 7. What Claude Code must measure before anything is built

OCR
- Tesseract.js 7 in the three browsers and the phone profile: seconds per page at 150, 200, 300 dpi; memory for 50 and 200 pages; one worker against several.
- Arabic on real pages: the Arabic public PDFs rendered to pictures (their own text is the reference), plus scans and phone photos the owner supplies. Character and word error.
- PP-OCRv5 Arabic recogniser with a v5 or v6 detector through `@paddleocr/paddleocr-js` or ONNX Runtime Web directly: the same pages, the same numbers, single thread; download size of runtime and models.
- Scribe.js on the same pages, as a reference for what its two-model method adds, and what it does with Arabic.
- The text layer: write it with MuPDF, then search and copy Arabic words, numbers, dates and Latin words in Chromium, Firefox, WebKit and one desktop reader. Compare with Tesseract's own PDF.
- Preparation of the picture: does straightening and cleaning before recognition change the error rate?
- `tessdata_best` against the default data for Arabic: size against error.

Office to PDF
- ZetaOffice: exact download (compressed, unpacked), start time, memory, a 2-page and a 100-page .docx, an .xlsx, a .pptx, an Arabic .docx. Desktop browsers, and whether a phone survives it.
- `Document-Isolation-Policy` on the tool frame inside our sandbox: is `crossOriginIsolated` true in Chromium? What happens in Firefox and WebKit?
- OnlyOffice `x2t` + layout code: size, need for isolation, the same files, Arabic.
- Fonts: line and page breaks with the same-width fonts against Word's own PDF of the same file (the owner can export three); Local Font Access in Chromium.
- Licence of the ZetaOffice build and of self-hosting it.

PDF to Word
- Is MuPDF's writer worth a custom build? Build it once natively, run it on the public files and the Arabic ones, look at the result.
- What MuPDF's structured text gives for paragraphs, columns and tables in the version we ship, and what must be ours.
- 20 PDFs (10 Arabic) as the yardstick: text order kept, tables kept, look after the round trip.

## 8. What I could not check

- PP-OCRv5 Arabic in my own hands.
- Any real scan, phone photo or old typeface.
- Speed and memory in a browser or on a phone.
- Whether `x2t` needs isolation; whether `Document-Isolation-Policy` works in a sandboxed frame.
- The licence terms of the ZetaOffice build.
- Vendor limits (iLovePDF, Smallpdf, Adobe) on their own pages; they come from comparison articles.
- Search volumes. Autocomplete shows that people search, not how many.

## 9. Sources

OCR
- tesseract.js 7.0.0 release notes: https://newreleases.io/project/npm/tesseract.js/release/7.0.0 ; README: https://github.com/naptha/tesseract.js
- Scribe.js against Tesseract.js: https://github.com/scribeocr/scribe.js/blob/master/docs/scribe_vs_tesseract.md ; https://docs.scribeocr.com/tesseract_users.html
- PP-OCRv5 languages and Arabic accuracy: https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/algorithm/PP-OCRv5/PP-OCRv5_multi_languages.en.md
- PP-OCRv6: https://www.paddleocr.ai/v3.7.0/en/version3.x/algorithm/PP-OCRv6/PP-OCRv6.html ; no Arabic: https://huggingface.co/PaddlePaddle/PP-OCRv6_medium_rec/discussions/2
- Arabic recogniser as ONNX, 7.63 MB: https://github.com/anwarxo/okiro-models/releases/tag/arabic-v1
- Community Arabic model and its re-scores: https://huggingface.co/medyas/arabic_PP-OCRv6_small_rec
- Browser SDK: npm `@paddleocr/paddleocr-js` 0.4.2 (README read with `npm view`); `ppu-paddle-ocr`: https://www.npmjs.com/package/ppu-paddle-ocr
- KITAB-Bench: https://arxiv.org/html/2502.14949v2
- Open OCR benchmark, November 2026: https://withinnoise.dev/blog/posts/ocr-benchmark/
- LightOnOCR-3 in the browser: https://github.com/workszop/ocr3
- Rivals' limits: https://techbullion.com/the-6-best-online-image-converter-platforms-for-professionals-in-2026/ ; https://wildandfreetools.com/blog/smallpdf-ocr-alternative-free/ ; https://www.adobe.com/uk/acrobat/online/ocr-pdf.html ; https://hackceleration.com/labs/free/ocr-software

Office
- LibreOffice WebAssembly: https://github.com/allotropia/zetajs ; size: https://chemnitzer.linux-tage.de/2025/media/programm/folien/354.pdf and https://github.com/anushibinj/pdfkit/issues/27 ; unpacked size: https://github.com/mapo80/libreoffice-web ; rivals using it: https://github.com/ComputeFreely/pdffreely.com , https://mioffice.ai/blog/word-to-pdf-converter
- BentoPDF: https://raw.githubusercontent.com/alam00000/bentopdf/main/README.md ; its PyMuPDF module: https://cdn.jsdelivr.net/npm/@bentopdf/pymupdf-wasm@0.11.16/README.md
- OnlyOffice x2t in the browser: https://github.com/unestgroup/office-wasm-viewer ; https://github.com/yuzihao99/onlyoffice-web ; right to left: https://onlyoffice.com/blog/2025/06/meet-onlyoffice-desktop-editors-v9-0 , https://community.onlyoffice.com/t/improvements-to-right-to-left-support/17089
- Isolation: https://github.com/web-platform-tests/interop/issues/1332 ; https://github.com/WICG/document-isolation-policy ; https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/security/security.md
- Local Font Access: https://developer.chrome.com/docs/capabilities/web-apis/local-fonts
- MuPDF's DOCX output: https://artifexsoftware.notion.site/To-Docx-ed2541c93ad34d4a8c6fd88ab231eb9d ; https://github.com/ArtifexSoftware/mupdf/blob/master/CHANGES
- pdf2docx: https://pypi.org/project/pdf2docx/0.5.11/ ; https://github.com/ArtifexSoftware/pdf2docx
- Adobe and right to left: https://community.adobe.com/t5/acrobat/exporting-arabic-pdf-s-back-to-word/td-p/9051108 ; https://community.adobe.com/questions-9/arabic-pdf-characters-are-disjointed-and-reversed-1236317

Probes: files and scripts stay in the planning chat's workspace; the numbers above are all of them.
