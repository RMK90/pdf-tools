# The digits ٠ to ٩ in text recognition (S40)

Question: Tesseract's Arabic data knows only ٠ and ١ of the ten digits. Of the 1,193 numbers in ٠ to ٩ on the pages of S39 it read 81 right. What reads them, for how large a download, and does anything else get worse?

**Answer: a small reader of our own**, made from pictures that a script draws with free fonts. It adds 0.09 MB to the download (packed) and fetches nothing. It is built into the engine (`docs/tools/recognition.md`, "Numbers").

On pages kept apart from the work on the rules, numbers in ٠ to ٩ that are right:

| Reader | Clean | Poor scan | Made photo | Added download, packed |
| --- | --- | --- | --- | --- |
| As it was | 117 of 2,123 (6%) | 92 (4%) | 96 (5%) | |
| **Our own reader** | **1,560 (73%)** | **1,083 (51%)** | **1,140 (54%)** | 0.09 MB |
| PP-OCRv5, Arabic | 974 (46%) | 880 (41%) | 914 (43%) | 11.2 MB |
| Tesseract, `script/Arabic` fast | 443 (21%) | 324 (15%) | 302 (14%) | 2.6 MB |
| Tesseract, `ara` best | 117 (6%) | 93 (4%) | 87 (4%) | 9.8 MB |

**The warning stays.** One number in four is still wrong or missing on a clean page, and one in two on a poor one. See "What a tool should say".

## How it was measured

Scripts: `scripts/spikes/digits/`, with packages of their own. Engines, models, fonts and pictures are kept in `spike-files/digits/`, which Git ignores.

**Pages, at 200 dpi.** What stands on them comes from the text of the file, after `repair-arabic` where the file needs it. No person has checked those texts.

| Part | Pages |
| --- | --- |
| `choose`: looked at while rules were made | WHO A76/4, pages 1 to 47; FAO ca9692 and cb4474, 11 pages each; 2 made pages, in Times New Roman and Andalus |
| `judge`: kept apart | WHO A76/4, pages 48 to 65; the WHO constitution, 18 pages; WHO EB144 B144/5, 24 pages; FAO, 6 pages each; 8 made pages, in Arial, Tahoma, Traditional Arabic, Simplified Arabic, Sakkal Majalla, Segoe UI, Dubai and Arabic Typesetting |

- **`judge` was counted more than once.** The first count, of all its pages together, showed that dense tables were weak. So 17 pages of A76/4 and 12 of FAO moved from `judge` to `choose`, and the rules were made better on them. After that, a list of faults on `judge` was read, to check the texts of the files (below). Two small rules came later, from a fault in our own test page `arabic-digits`. They changed no count of right numbers by more than five.
- A76/4 is one file with one font, so its pages in `judge` are not strangers. The others are.
- The FAO files have 0 to 9 only. They show what gets worse.
- The made pages are our own text, drawn by Chromium in fonts of Windows. Our reader was not made from these fonts. We may not hand them on, so neither fonts nor pictures are in Git.
- **States**: clean, bad (a poor scan) and photo, made by the script of `docs/studies/ocr.md`. No real scan with ٠ to ٩ and no phone photo was at hand.

**Counting** (`count.mjs`): a number is right when all of its digits and the signs between them are, at its place on the page. A thousand that is set apart by a space is two numbers in the text of the file, so "١٤٦٨,٦" for "١ ٤٦٨,٦" counts as two faults. The signs ٫ ٬ ، , ‚ count as one between digits.

**The texts of the files are wrong in two ways**, seen on the pictures and corrected before counting:

1. WHO types the point of a number as ‚, a low quotation mark. That sign has no direction, so the text of the file says "٩‚١٣٢٨" where the page shows ١٣٢٨,٩. 445 numbers of A76/4 and B144/5 in our sample are so. **`pdf-to-text` gives people these numbers turned round.**
2. On page 59 of A76/4 the repaired text has 0 to 9 for some digits, as in "٥3٫5", where the page has ٠ to ٩ alone.

The count of S39, `node scripts/spikes/ocr/reader.mjs numbers`, has neither correction, so many numbers of A76/4 can never be right there. By that count **651 of 1,193** are right now, and were 81. Its numbers in 0 to 9 are the same as before, to the last one.

## The candidates

### Tesseract's other data

| Data | As loaded | Packed | Licence |
| --- | --- | --- | --- |
| `ara` 4.0.0_best_int, in use | | 1.66 MB | Apache-2.0 |
| `script/Arabic`, fast | 9.31 MB | 4.24 MB | Apache-2.0 |
| `script/Arabic`, best | 17.10 MB | 11.72 MB | Apache-2.0 |
| `ara`, best | 12.60 MB | 11.45 MB | Apache-2.0 |

- `script/Arabic` knows the digits but reads few numbers whole, and loses words: 20,329 of 23,468 right on clean pages, where `ara` has 21,651. It is better with 0 to 9: 439 of 591, and `ara` 375.
- `ara` best reads words as well as what we have (21,676) and no digits.
- `script/Arabic` best was not read: it is far above the limit of 3 MB.

### PP-OCRv5, the Arabic recogniser

8.00 MB, 7.34 packed, Apache-2.0, on ONNX Runtime Web 1.31.1 (MIT, its smallest binary 14.8 MB, 3.8 packed), on one thread. It got the same pictures as our reader, with the paper around the ink cut off, and went through the same rules. Those rules and their limits were made with our reader, so another set might suit it better. It loses ٠ and reads tables badly. It is far above the limit of 3 MB, so it was not taken further.

### A reader of our own

A net of six small layers, 83,000 weights of one byte each, that sees a strip of 28 rows and names the signs from left to right (`digit-net.ts`). It knows ٠ to ٩, 0 to 9, ۴ ۵ ۶, the signs `. , / : - % ( )`, a space, and "a letter".

- **It is made by `node scripts/spikes/digits/train.mjs`** (first `npm ci --ignore-scripts` in that folder), in about half an hour on five processes. The script draws numbers with free fonts and makes them small, slanted, soft, pale and grainy, with letters and other numbers beside them. No page of a document is used. Words for "a letter" come from the site's own texts, so a change there changes the result a little. It was not made a second time to see whether every weight comes out the same.
- The weights are text, `digit-weights.ts`, 117 KB.
- On made pictures, of numbers in ٠ to ٩ alone, it reads 88% without a fault in fonts it was made from, and 86% in the six fonts it has never seen (`fonts.mjs`).

It is easily misled in these cases:

| Case | What happens |
| --- | --- |
| ٥ and ه, ١ and ا | Letters count only where the engine is in doubt, only when the reader is nearly sure, and never as fewer digits than the word has letters, less one. A single stroke beside a word is taken for a letter of it |
| ٠, the dot and the comma | A dot at the right of a number is a ٠, since a full stop stands at its left. A ٠ alone is never taken: bullets look like it. The most frequent fault in small print |
| ٪ ٫ ٬ | ٪ is read. The two others look alike: three digits after each make it ٬, else ٫. A number such as ١٫٢٣٤ comes out as ١٬٢٣٤ |
| Joined and tilted digits, noise | Part of the made pictures. Poor scans cost a third of the numbers |
| Letters beside a number, «و٢٠١٩» | The letters come from the engine, the digits from the reader. Only 33 of 116 on clean pages are right, 4 before |
| 1 and 9 | Drawn like ١ and ٩. They follow the digits beside them, then those of the page |
| ٥ of the font Andalus | Another shape, which none of our fonts has. Taken for a letter |

**Persian.** ۴ ۵ ۶ have shapes and signs of their own, and are read as such. The other seven look alike in both, so they are given as Persian digits beside one of these three, and else as Arabic ones: ۱۳۶۵, but ١٣٨٢. No Persian page was read. Of 133 made numbers with these digits, in fonts never seen, 100 were right. Urdu shapes were left out.

**Tried again in S42, and not taken.** The same net was made with three signs more: «, » and the ر that old Algerian print has for the point. The same script, with those signs drawn into its pictures, 12,000 steps. With the same rules, on the pages kept apart:

| Numbers in ٠ to ٩ right, of 2,123 | Clean | Poor scan | Made photo |
| --- | --- | --- | --- |
| The net we have | 1,564 | 1,083 | 1,141 |
| With three signs more | 1,516 | 1,142 | 1,135 |

It took something else for a number 16 times on clean pages, where it was 6. On the 13 real scans both read 449 of 627 numbers right. It still did not see the ر of the old print, which is another shape than in our fonts. So the net stays, and the place of the letter decides: no number begins with ٠ and a letter, so "٠", a letter, "٣٠" is ٠٫٣٠ (`withOldPoint` in `digits.ts`). That took the decimal numbers of the 13 scans from 35 to 52 of 73.

## How such a number is noticed

The engine gives digits (240 of 351 on the first 30 pages), only signs (63), only letters (19) or nothing at all (29). It is sure of its words and unsure of its numbers: 92 and 42 of 100 in the middle.

So the reader looks at every word with a digit, every word without a letter, every short word the engine doubts, and at print beside a line that the engine left out. What it says is taken only if it is a number, and sure enough (`digits.ts`). If most numbers of a page are in 0 to 9, only what is beyond doubt is taken.

On the pages kept apart:

| | Clean | Poor scan | Made photo |
| --- | --- | --- | --- |
| Numbers in ٠ to ٩ | 2,123 | 2,123 | 2,123 |
| right | 1,560 | 1,083 | 1,140 |
| missed: the engine's reading stayed | 466 (22%) | 829 (39%) | 758 (36%) |
| noticed, but read wrong | 97 (5%) | 211 (10%) | 225 (11%) |
| Something else taken for such a number | 7 | 8 | 24 |
| Right words that became wrong, of 23,468 | 2 | 1 | 12 |
| Right numbers in 0 to 9 that became wrong, of 591 | 0 | 0 | 0 |
| Right numbers in ٠ to ٩ that became wrong | 5 | 5 | 5 |

By file, clean, poor and photo: A76/4 58, 40 and 38%; the constitution 77, 35 and 47%; B144/5 72, 63 and 56%; made pages 90, 60 and 70%. A76/4 is the hardest: small tables, charts, and numbers inside coloured shapes, which the engine leaves out or joins.

### Time

Measured alone on the computer, in S40: a picture takes 7 ms, and 30 ms on an emulated phone, four times slower. PP-OCRv5 takes 14 and 61 ms, and 0.3 to 0.4 seconds to start. A page has 28 to 130 such pictures, so a page full of numbers takes about four seconds more on such a phone. It runs in a worker and holds nothing up.

## What a tool should say

The warning cannot go, but it can say less. Then: "are read wrong, nearly always". Now: of the numbers in ٠ to ٩, about three in four are right on a clean page and about half on a poor one. No page of the site may quote these numbers. Proposed:

- English: "Numbers written ٠ to ٩ are often misread. Check them against the scan."
- Arabic: «قد تُقرأ الأرقام من ٠ إلى ٩ قراءة خاطئة. راجعها على الصورة الأصلية.»

The tool kept the sentence it had, "The digits ٠ to ٩ are often read wrong. Check every number.": it is still true, and stronger.

## What we fetched

| What | Address | Version |
| --- | --- | --- |
| `script/Arabic`, fast | github.com/tesseract-ocr/tessdata_fast | commit 87416418 |
| `script/Arabic` and `ara`, best | github.com/tesseract-ocr/tessdata_best | commit e12c65a9 |
| PP-OCRv5, Arabic | huggingface.co/PaddlePaddle/arabic_PP-OCRv5_mobile_rec_onnx | `main` on 29 December 2026, SHA-256 799113ebf267 |
| ONNX Runtime Web | npm, `onnxruntime-web` | 1.31.1, MIT |
| js-yaml | npm, `js-yaml` | 4.1.1, MIT |

`fetch.mjs` holds the full addresses. The fonts come from npm, `@expo-google-fonts/<name>`. All are OFL-1.1, their packages MIT. None is shipped or committed:

- made from: `alexandria` 0.4.2, `amiri` 0.4.1, `aref-ruqaa` 0.4.1, `baloo-bhaijaan-2` 0.4.2, `cairo` 0.4.2, `changa` 0.4.2, `el-messiri` 0.4.2, `fustat` 0.4.2, `ibm-plex-sans-arabic` 0.4.2, `katibeh` 0.4.1, `kufam` 0.4.1, `lalezar` 0.4.1, `lateef` 0.4.2, `lemonada` 0.4.2, `mada` 0.4.2, `marhey` 0.4.2, `markazi-text` 0.4.1, `noto-naskh-arabic` 0.4.5, `noto-nastaliq-urdu` 0.4.2, `noto-sans-arabic` 0.4.3, `rakkas` 0.4.1, `readex-pro` 0.4.1, `rubik` 0.4.2, `scheherazade-new` 0.4.3, `vazirmatn` 0.4.1
- made from, for Latin letters and 0 to 9 only: `tinos` 0.4.2, `arimo` 0.4.3, `carlito` 0.4.1
- kept apart, never seen: `almarai` 0.4.1, `beiruti` 0.4.1, `harmattan` 0.4.1, `mirza` 0.4.1, `noto-kufi-arabic` 0.4.3, `tajawal` 0.4.1

## Commands

All need the private folders of the main checkout, `spike-files/` and `public-files/`.

| What | Command, in the repository |
| --- | --- |
| Fetch data and models, with their sizes | `node scripts/spikes/digits/fetch.mjs` |
| Draw the made pages | `node scripts/spikes/digits/made.mjs` |
| Read every page once and keep it, minutes | `node scripts/spikes/digits/read.mjs [now\|script\|best]` |
| Count our reader | `node scripts/spikes/digits/judge.mjs judge`, with `--faults` for the list |
| Count the others | the same with `--reader=paddle`, `--data=script` or `--data=best` |
| Made numbers in fonts seen and never seen | `node scripts/spikes/digits/fonts.mjs` |
| Time of both readers on a computer and an emulated phone, alone on the computer | `node scripts/spikes/digits/time.mjs` |
| Make the reader again | `node scripts/spikes/digits/train.mjs` |
| The count of S39 | `node scripts/spikes/ocr/reader.mjs` |

PP-OCRv5 and the other data were counted shortly before the two last small rules. PP-OCRv5 goes through these rules, so its numbers could move by a few.
