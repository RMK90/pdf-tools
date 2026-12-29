# Text recognition in the browser, Arabic first (S38)

Question: which engine can turn a scanned page into text inside the browser, how well does it read Arabic, and can the result be put into the PDF so that search and copy work?

**Answer:** Tesseract.js 7 with its default data. It read the clean Arabic pages with 3.1% wrong letters and 9.8% missing words at 200 dpi, for a download of about 3 MB in Arabic. Three things must be said before a tool is built:

1. **Numbers in Arabic pages are not reliable.** ٠ to ٩ are mostly misread: on two pages that use them, 73% and 88% of the numbers were wrong, though the words around them were right. 0 to 9 were read far better.
2. **A bad picture loses whole areas without a word.** The engine says "95% sure" about a page of which it left out 90%. Straightening helps; a phone photo stays a failure.
3. **The PDF that Tesseract writes has its Arabic letters the wrong way round** for Firefox's reader and for ours. A text layer that we write ourselves with MuPDF comes out right in Chromium, Firefox's reader and ours.

PP-OCRv5, the other candidate, leaves out Western digits and Latin words in Arabic lines, and costs six times the download.

## How it was measured

Scripts: `scripts/spikes/ocr/`, with packages of their own. Every engine, model and language file was read from this computer. The page in the browser refuses requests to other addresses.

**Pages: 26.** One page of each file.

| Set | Pages | Reference |
| --- | --- | --- |
| `arabic` | the 9 Arabic public files of the study S37 | the text of the page after the repair of S37 |
| `made` | 4 of our own, one text in Traditional Arabic, Arial, Sakkal Majalla and Tahoma, with numbers, dates and Latin words | the text itself |
| `others` | 10 public files, 8 English and 2 Spanish: prose, two and three columns, a form, a price table, a bill | the text of the file |
| `scans` | 3 real scans among the public files, all English | one paragraph each, read from the picture by the model that made this study |

**No Arabic scan and no phone photo was at hand.** All worsened pictures are made by a script:

- **clean**: drawn by MuPDF at 150, 200 and 300 dpi, in colour.
- **bad**, like a poor scan: turned by 1.5 degrees, blurred, grey instead of black on white, noise, JPEG of quality 50.
- **photo**, 200 dpi only: seen at an angle, bent, shaded, blurred, noise, JPEG. It is harsher than a careful photo with a new phone and proves nothing about one.

**How good the Arabic references are.** Share of the words of the paragraph of S37 that stand in the reference: 100% on eight pages, 86% on `pub-909`, whose file has spaces inside words. The paragraphs of S37 were read by a model. **Everything that rests on them, the column "paragraph", is not yet checked by a person.** Signs that the repair could not name were filled in by hand from the picture on three pages (`refs.mjs`).

**Counting** (`score.ts`):

- Letters are compared without vowel marks, stretching signs, direction marks and spaces; shapes and pairs are taken apart (NFKC); Persian ی and ک count as ي and ك; ٠ to ٩ count as 0 to 9, so only the value of a digit counts. Hamza and the dots of ة and ى do count. Punctuation is left out, except `. , / :` inside a number.
- **Letters**: wrong, missing and added letters, in per cent. Each line of the reference is looked for anywhere in what was read, so order does not matter.
- **In order**: the same for the page as one text. The difference between the two is reading order, not recognition.
- **Words**: words of the page that were not found. **Numbers**: the same for words with a digit.

**What was cut:** PP-OCR with the v5 detector and the tiny one, Scribe.js, the other data and all photos were read at 200 dpi only. Nothing was cut from the pages.

## Results

### Tesseract.js 7, default data

| Pages | dpi | State | Letters wrong | In order | Words missing | Numbers missing | Paragraph, words missing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Arabic public | 150 | clean | 4.0 | 12.0 | 11.3 | 30.8 | 6.6 |
| | 150 | bad | 6.4 | 19.8 | 18.8 | 35.8 | 10.4 |
| | 200 | clean | **3.1** | 12.0 | **9.8** | 28.9 | **3.5** |
| | 200 | bad | 5.8 | 14.8 | 15.8 | 34.6 | 6.1 |
| | 200 | photo | 42.2 | 66.6 | 70.8 | 78.6 | 64.4 |
| | 300 | clean | 3.4 | 11.8 | 10.9 | 34.0 | 5.0 |
| | 300 | bad | 4.5 | 15.4 | 13.4 | 32.7 | 9.2 |
| Arabic made | 150 | clean | 6.7 | 6.9 | 7.6 | 12.5 | |
| | 200 | clean | 7.6 | 8.2 | 8.3 | 14.6 | |
| | 200 | bad | 7.9 | 7.9 | 10.9 | 31.3 | |
| | 200 | photo | 49.5 | 58.8 | 59.6 | 68.8 | |
| | 300 | clean | 7.1 | 7.3 | 8.8 | 14.6 | |
| Others | 150 | clean | 2.2 | | 8.1 | 43.0 | |
| | 150 | bad | 19.6 | | 41.5 | 64.3 | |
| | 200 | clean | **1.7** | | **3.8** | 16.3 | |
| | 200 | bad | 12.0 | | 26.2 | 43.9 | |
| | 200 | photo | 41.8 | | 71.7 | 86.4 | |
| | 300 | clean | 1.3 | | 3.5 | 10.3 | |
| | 300 | bad | 7.5 | | 16.4 | 29.9 | |
| Real English scans | 150, 200, 300 | as they are | 0.0 | | 0.0 | 0.0 | |

- **200 dpi is enough** for clean pages. 300 helps poor English pages and small print, hardly Arabic.
- The three real scans are clean office scans in English and count one paragraph each. They show that Tesseract reads those, and nothing about Arabic.
- The numbers of `others` are high because of three pages: the small print of a price table, the section numbers in the margin of a bill, and a scientific article. The other seven lose at most one word in 20.

Page by page at 200 dpi, letters wrong / words missing:

| Page | Digits | Tesseract, clean | bad | PP-OCRv5, v6 detector, clean | bad |
| --- | --- | --- | --- | --- | --- |
| WHO constitution | ٠-٩ | 1.0 / 5.1 | 3.8 / 12.5 | 1.7 / 12.5 | 1.8 / 13.3 |
| WHO A75/1 | 0-9 | 3.7 / 9.8 | 5.4 / 13.3 | 13.1 / 39.2 | 17.8 / 32.9 |
| WHO A76/4 | ٠-٩ | 1.2 / 3.9 | 1.3 / 4.9 | **0.7** / 5.2 | 1.2 / 8.4 |
| FAO `ca9692ar`, two columns | 0-9 | 1.2 / 3.8 | 3.3 / 9.6 | 5.9 / 17.7 | 8.7 / 28.1 |
| FAO `cb4474ar`, two columns | 0-9 | 0.6 / 2.2 | 1.8 / 7.3 | 2.6 / 8.8 | 5.3 / 23.8 |
| IRS `p1ar`, columns, Latin words | 0-9 | 8.3 / 9.6 | 16.7 / 28.8 | **5.4** / 10.9 | 30.8 / 59.6 |
| USCIS `M-618-a` | 0-9 | 6.3 / 6.9 | 7.0 / 9.8 | 6.6 / 14.5 | 11.9 / 25.2 |
| WIPO 450, large letters behind the text | 0-9 | 1.1 / 5.0 | 1.0 / 6.4 | 2.9 / 16.3 | **0.7 / 3.5** |
| WIPO 909, reference with spaces in words | 0-9 | 3.8 / 53.3 | 10.6 / 53.6 | 6.0 / 57.3 | 6.3 / 58.3 |

The words of WIPO 909 say nothing, because its reference has spaces inside words. In its paragraph Tesseract missed 10%.

### All engines at 200 dpi

Letters wrong / words missing / numbers missing, in per cent.

| Engine and data | Arabic public, clean | bad | photo | Arabic made, clean | bad |
| --- | --- | --- | --- | --- | --- |
| **Tesseract, default** | 3.1 / 9.8 / 29 | 5.8 / 15.8 / 35 | 42 / 71 / 79 | 7.6 / 8.3 / 15 | 7.9 / 10.9 / 31 |
| Tesseract, `tessdata_fast` | 3.2 / 10.8 / 37 | 5.9 / 16.0 / 33 | 43 / 72 / 79 | 7.8 / 9.0 / 19 | 8.2 / 11.2 / 27 |
| Tesseract, `tessdata_best` | 3.2 / 10.1 / 30 | 5.7 / 15.5 / 34 | 42 / 70 / 76 | 7.5 / 8.3 / 15 | 7.6 / 10.2 / 31 |
| Tesseract, `script/Arabic` | 2.9 / 12.6 / 26 | 6.2 / 20.9 / 32 | | 6.9 / 8.9 / 10 | 7.0 / 14.7 / 19 |
| Tesseract, Arabic and English together | 3.8 / 10.3 / 28 | 7.9 / 16.8 / 35 | 44 / 72 / 79 | 5.7 / 6.5 / 13 | 7.4 / 8.5 / 23 |
| PP-OCRv5 Arabic, v5 detector | 4.2 / 15.8 / 84 | 11.6 / 33.5 / 87 | **31 / 59** / 91 | 12.0 / 18.8 / 100 | 37.6 / 54.2 / 100 |
| PP-OCRv5 Arabic, v6 small detector | 4.3 / 16.8 / 83 | 9.9 / 29.6 / 82 | **29 / 57** / 89 | 11.2 / 16.0 / 100 | 25.2 / 39.0 / 98 |
| Scribe.js | RUNNING | | | | |

**`tessdata_best` is not worth it.** 11.4 MB instead of 1.7 for the same errors. It also stops with an error ("missing function DotProductSSE") in the core that tesseract.js 7 chooses in new browsers, and ran only in the older one.

**`tessdata_fast` is worth a thought.** 0.7 MB instead of 1.7, and one point more missing words.

**Arabic together with English** reads pages with Latin words better and all others a little worse. With Arabic alone, a Latin word turns into signs that look like it: "Koha" became "60118". A second language must be the choice of the visitor.

### Numbers

- **٠ to ٩:** Tesseract missed 73% of the numbers of the WHO constitution and 88% of those of A76/4: «٢٠٢٣» became "7٠77". `script/Arabic` is little better, `tessdata_best` no better. PP-OCRv5 missed 73% and 50% there, often by losing a zero: «٢٠٢٣» became «٢٢٣».
- **0 to 9:** Tesseract missed none of 17 on `cb4474ar` and 13% on `ca9692ar`. A percent sign beside a number becomes digits: "12.5%" was read as "9612.5".
- **PP-OCRv5 leaves out Western digits in Arabic lines**, up to all of them on a page, and Latin words too. This is the model and not the package: asked directly, it reads the same digits when they are cut out alone (`digits.mjs`).

A wrong number looks as right as a right one. This is the main thing the tool must say.

### Reading order

- Tesseract kept both two-column reports in order. It mixes the columns of `p1ar` and of WIPO 450.
- **tesseract.js takes a page for one block of text unless told otherwise.** Then 40% instead of 12% of the letters stand in the wrong order. The tool must set `tessedit_pageseg_mode` to 3.
- The PaddleOCR package gives lines by their height, so columns mix (39%). Order would be our work.

### Preparing the picture

| 200 dpi, letters wrong / words missing | As it is | Straightened by Tesseract (`rotateAuto`) |
| --- | --- | --- |
| Arabic public, bad | 5.8 / 15.8 | **4.0 / 12.7** |
| Arabic made, bad | 7.9 / 10.9 | 6.6 / 8.9 |
| Arabic public, photo | 42.2 / 70.8 | 35.8 / 59.4 |
| Arabic made, photo | 49.5 / 59.6 | 46.6 / 57.1 |

EVEN

### What the engine does not say

Each word comes with a confidence. It is a poor witness. On clean Arabic pages the mean is 85 to 90, on photos that are half wrong too: `ca9692ar` as a photo has 84 and misses half its words. The Spanish law page `boe18` as a photo has 95 and misses 90%, because Tesseract never looked at most of the page.

So a tool must measure something else: **how much of the ink on the page lies outside of all the lines that were read**. This was not built or measured.

## The text layer

The words that Tesseract read were written over the picture as unseen text, with MuPDF and a font of one empty sign, on five pages: three Arabic public ones, one of ours and one English. Then each reader was asked for the text. Counted against what the engine had read, so recognition errors do not count.

Per cent of words right / numbers right / two neighbouring words found together (`layers.mjs`). Four Arabic pages:

| Written | Chromium's viewer | pdf.js (Firefox) | our `pdf-to-text` | Xpdf |
| --- | --- | --- | --- | --- |
| **Ours, as described below** | 99 / 92 / 99 | 100 / 98 / 97 | 98 / 100 / 95 | 92 / 41 / 87 |
| The same, each word with its own height | 98 / 86 / 97 | 85 / 92 / 66 | 98 / 99 / 88 | 92 / 41 / 87 |
| As it is typed, as a program does that knows no Arabic | 7 / 90 / 1 | 2 / 25 / 0 | 7 / 92 / 1 | 4 / 43 / 1 |
| Ours, with a label of the right text (`ActualText`) | 4 / 32 / 0 | 85 / 92 / 66 | 98 / 99 / 88 | 4 / 44 / 1 |
| **Tesseract's own PDF** | 93 / 42 / 90 | 7 / 91 / 1 | 7 / 92 / 0 | 4 / 48 / 1 |

On the English page every way but one gives 98 to 100% in every reader. That one, letters placed one by one, gives nothing in Chromium.

One line with a date, two numbers and a Latin word, whose words and places are known, came out without a fault in Chromium, pdf.js and `pdf-to-text`:

    افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده

- **How to write it:** each word at its place, the letters of Arabic words from left to right as they are seen, numbers and Latin words as they are, every word of a line with the same height, and the space after a word as part of it.
- **Tesseract's own PDF** stores the letters of an Arabic word as they are typed, but places them from the left. pdf.js and our reader then give each word backwards, and in Chromium most numbers stick to the word beside them. The planning chat saw "2014" stored as "4102". Here the digits were in the right order: "2025", "15/01/2025" and "3,482" on our own page. The fault is in the words.
- Labels with the right text make it worse in Chromium.
- Xpdf glues a number to the word after it, whatever we write. Its numbers were right in our own printed page (`made2`) no more often: 17%.

**Search was not measured.** The search field of a viewer cannot be operated by a script (S37). "Two words found" says that two neighbouring words stand together in the text that the reader has, which is what search looks through. Chromium was asked through its own viewer (select all). pdf.js is the reader of Firefox, asked in Node. Safari, Acrobat and Preview were **not** measured.

## Downloads and licences

Megabytes a visitor loads, packed with gzip (`sizes.mjs`):

| Engine | Program | Data | Together |
| --- | --- | --- | --- |
| **Tesseract.js, Arabic** | 1.1 to 1.5 | 1.7 | **about 3** |
| Tesseract.js, English | 1.1 to 1.5 | 2.9 | about 4.4 |
| Tesseract.js, Arabic, `tessdata_fast` | 1.1 to 1.5 | 0.7 | about 2 |
| PP-OCRv5 Arabic, v6 small detector, with its package | 7.3 | 14.8 | about 22 |
| The same without OpenCV, tiny detector | 3.9 | 8.9 | about 13, needs our own code |
| Scribe.js, English | 3.3 and fonts 0.8 | 10.9 | about 15 |

| Part | Version | Source | Licence, as its own page says |
| --- | --- | --- | --- |
| tesseract.js, tesseract.js-core | 7.0.0 | npm | Apache-2.0 |
| Data, default | `@tesseract.js-data/ara`, `eng`, `spa` 1.0.0, folder `4.0.0_best_int` | npm | MIT for the package; the data comes from `tessdata_best`, Apache-2.0 |
| Data, `tessdata_fast` | `87416418657359cb625c412a48b6e1d6d41c29bd` | https://github.com/tesseract-ocr/tessdata_fast | Apache-2.0 |
| Data, `tessdata_best` | `e12c65a915945e4c28e237a9b52bc4a8f39a0cec` | https://github.com/tesseract-ocr/tessdata_best | Apache-2.0 |
| `arabic_PP-OCRv5_mobile_rec_onnx`, 8.0 MB | `14aaedcd` | https://huggingface.co/PaddlePaddle/arabic_PP-OCRv5_mobile_rec_onnx | Apache-2.0 |
| `PP-OCRv5_mobile_det_onnx`, 4.8 MB | `e6f4fa85` | https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx | Apache-2.0 |
| `PP-OCRv6_small_det_onnx`, 9.9 MB | `28fe5895` | https://huggingface.co/PaddlePaddle/PP-OCRv6_small_det_onnx | Apache-2.0 |
| `PP-OCRv6_tiny_det_onnx`, 1.8 MB | `2ba1506c` | https://huggingface.co/PaddlePaddle/PP-OCRv6_tiny_det_onnx | Apache-2.0 |
| `@paddleocr/paddleocr-js` | 0.4.2 | npm | Apache-2.0 |
| onnxruntime-web | 1.31.1 | npm | MIT |
| OpenCV.js and clipper-lib, brought by the package | clipper-lib 6.4.2 | npm | Apache-2.0; Boost, which npm shows as "BSL" |
| scribe.js-ocr | 0.20.0 | npm | AGPL-3.0 |

None of the pages read (the model page of the Arabic recogniser, the README of `tessdata_best`) says what the data was trained on, or names a restriction because of it. All licences fit AGPL-3.0-or-later.

## Time and memory

Not measured in this session, because other work ran on the computer. One command fills the table, in ten to twelve minutes on a quiet computer:

    node scripts/spikes/ocr/timing.mjs

It was tried from end to end with `--tiny`. It reads `ca9692ar` (Arabic, 498 words) and `csf` (English, 505 words). The phone is the one of our benchmarks: the engine four times slower. Memory is what Chromium's processes hold for themselves, all together.

| Seconds a page | 150 dpi | 200 dpi | 300 dpi |
| --- | --- | --- | --- |
| Tesseract, Arabic, Chromium | TIMING | TIMING | TIMING |
| Tesseract, Arabic, Firefox | TIMING | TIMING | TIMING |
| Tesseract, Arabic, WebKit | TIMING | TIMING | TIMING |
| Tesseract, English, Chromium | TIMING | TIMING | TIMING |
| Tesseract, Arabic, phone | TIMING | TIMING | |
| PP-OCRv5 Arabic, Chromium / Firefox / WebKit | | TIMING | |

| Workers, Arabic, 200 dpi, Chromium | 1 | 2 | 4 | 6 |
| --- | --- | --- | --- | --- |
| Seconds a page, 12 pages | TIMING | TIMING | TIMING | TIMING |
| Most memory in 50 pages | TIMING | | TIMING | |
| Most memory in 200 pages | | | TIMING | |

## What was not measured

- A real Arabic scan, a real photo, old print, handwriting. **The owner should supply ten Arabic scans and five photos before the tool is built.** They decide more than anything above.
- Search in any viewer, and Safari, Acrobat and Preview at all.
- A person's reading of the Arabic reference paragraphs.
- The community model `medyas/arabic_PP-OCRv6_small_rec`: it exists in Paddle's own format only.
- LightOnOCR-3 and other language models: far larger, not in the brief.

## Proposal

**Build it with Tesseract.js 7, default data, 200 dpi, page segmentation 3, straightened, and a text layer of our own.** The PDF keeps its pages; only unseen text is added. Pages that have text already are left alone.

**What the tool says** (one line, and the rest in `goodToKnow`):

- Made for clear scans of printed text. Handwriting is not read, and a photo often badly.
- Check the numbers, above all in Arabic pages with ٠ to ٩.
- Choose the language of the text; for Arabic with Latin words, choose both.
- After the work: on how many pages little or nothing was read, from the ink outside the lines, not from the confidence.

**For the owner to decide: when the language is loaded.** The privacy page and our tests say that a tool sends and asks nothing once a file is open. Language data is 1.7 to 2.9 MB each.

| | A. Before the file is opened | B. After it, from the tool origin only |
| --- | --- | --- |
| What happens | The visitor chooses the language first, then the file. The data is loaded in between | The file first. The language is loaded when it is chosen |
| Promise | "Nothing is loaded after you open the file" stays true and is tested as today | Must become "nothing of your file is sent". Our server sees which language was asked for, and that a file is probably open |
| Tests | `expectNoNetwork` as it is | An exception for the addresses of the data alone |
| For the visitor | One more step before the file. Another language later means opening the file again | As in every other tool |

**My advice is A**, with the language of the page chosen already: an Arabic visitor loads Arabic at once and sees no extra step. A second language is a choice above the file field.

**Sessions: three.**

1. The engine in a worker of the tool frame: data and core from the tool origin, the policy, the languages of the site, memory for long files, cancelling. Needs the numbers above.
2. The text layer in `packages/pdf-core`, with golden files, pages that have text, turned pages, and the check of the result by all readers here.
3. The tool: pages, texts in all languages, the count of what was not read, first-visit test. Before it, the owner's Arabic scans through the scripts of this study.

If the owner's scans show many ٠ to ٩, one session more: reading numbers a second time with PP-OCRv5, which knows these digits better, was not tried and costs 13 MB or more.
