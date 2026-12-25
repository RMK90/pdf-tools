# S21 spike: which Phase 2 tools can run in the browser

Hard rule 4 asks for the browser first. Question: which of `bates`, `redact`, `repair`, `compare` and `pdf-to-text` need no server?
Answer: **all five can run in the browser**, with MuPDF 1.28.6 and no new dependency. Two have limits that must be said on their pages.

| Tool | Verdict | Evidence | Effort | Main risks |
| --- | --- | --- | --- | --- |
| `bates` | Browser | 13 numbers over 3 files, one sequence, all read back. 2,000 pages: 1.5 s | 1 session | Few: the stamping exists. Several files with one plan are new to the interface |
| `repair` | Browser | 21 of 23 kinds of damage open again, 16 with the engine alone. 100 MB: 0.4 s | 1 session | People expect lost pages back. The result has to say what is missing |
| `compare` | Browser with limits | Finds single words and drawings, a page put in or taken out. 100 MB: 2.5 s | 2 to 3 sessions, most for showing the result | A moved page shows as changed. Scans have only the visual part |
| `pdf-to-text` | Browser with limits | Arabic from Chrome: 0.9% wrong letters, 35.0% from the engine alone. 2,000 pages: 3.4 s | 2 to 3 sessions | Tuned on synthetic files. Scans have no text and need OCR |
| `redact` | Browser with limits | 252 areas at random: nothing left under any. The engine alone left letters in 26 | 3 sessions | The highest: a fault here publishes a secret |

Times are the slowest of Chromium, Firefox and WebKit on a desktop. Effort is an estimate, for a tool that meets `SPECS.md` 11.2.

## How it was measured

The prototypes are in `scripts/spikes/phase2/`. Nothing shipped imports them. All files are synthetic.

```
node scripts/spikes/phase2/<name>-evidence.ts          # bates, compare, redact, repair, text
node scripts/spikes/phase2/redact-leftovers.ts <folder>  # needs pdftotext
node scripts/spikes/phase2/measure.ts <folder> build
node scripts/spikes/phase2/measure.ts <folder> chromium 4501 1,10,100,text
```

Seconds from reading the file to the finished result, engine already loaded, 2026-12-25. Desktop is the slowest of the three
browsers. Phone is Chromium with the page 4 times slower. "All pages" has an area on every page, "10 pages" on ten.

| | 1 MB, 10 p. | 10 MB, 50 p. | 100 MB, 200 p. | 3 MB, 2,000 p. | Phone 10 MB | Phone 60 MB | Phone 100 MB | Phone 2,000 p. |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bates` | 0.07 | 0.14 | 0.73 | 1.6 | 0.7 | 1.2 | 1.5 | 7.1 |
| `repair` | 0.03 | 0.07 | 0.37 | 0.7 | 0.3 | 0.7 | 1.0 | 2.0 |
| `compare` | 0.17 | 0.74 | 2.5 | 12.7 | 2.1 | 4.5 | 6.8 | 34 |
| `pdf-to-text` | 0.10 | 0.18 | 0.54 | 3.4 | 0.5 | 1.0 | 1.4 | 9.3 |
| `redact`, 10 pages | 0.20 | 0.26 | 0.58 | 1.1 | 1.2 | 1.8 | 2.1 | 3.2 |
| `redact`, all pages | 0.19 | 0.81 | 3.9 | 11.9 | 3.6 | 10.5 | 19 | 35 |

| Budget of `SPECS.md` 5.3 | Limit | Highest found |
| --- | --- | --- |
| Engine memory, for 200 MB | 1,200 MB | 662 MB (`redact`, all pages of 100 MB). `compare` with two files of 100 MB: 358 MB |
| Longest stall of the page, desktop | 100 ms | 98 ms, once, in WebKit. Mostly below 50 ms |

- One run each, with up to 12 browsers side by side, so the times are rather too long, and small differences mean nothing.
- `redact` was not measured with 200 MB, and its memory grows with the areas over pictures. The build has to.
- On the phone profile the work runs on the page, since browsers cannot slow down a worker. So its stall was not measured, and memory
  pressure and heat are not in it. 60 MB is the limit for phones; 100 MB is there for comparison.

## `bates`

| Needed | `page-numbers` | `header-footer` |
| --- | --- | --- |
| Place, size, margin, bold, digits of both kinds | Yes | Yes |
| Start at a number | Yes | No |
| Text before and after | No | Yes, in the same field as `{page}` |
| Zeros in front | No | No |
| One sequence over several files | No | No |

Missing are text before and after with a start number, zeros in front, and the sequence. The prototype needs about 40 lines on
top of the stamping that exists. New for the interface: a tool that takes several files **and** previews pages. Results come as
a ZIP. The order of the files decides the numbers, so the list has to show the first and last number of each file.

## `redact`

The engine's own `applyRedactions` is the right base, and not enough. A fixture with one secret in 20 places shows what stays:

| Place | Engine alone | Prototype |
| --- | --- | --- |
| Text under the area: whole, in pieces, white, invisible, in a form, on a hidden layer | Gone | Gone |
| Letters that the edge of the area cuts | Often stay | Gone, the whole letter |
| `ActualText` of a line, which readers copy instead of the letters | **Stays** | Gone |
| Value of a form field under the area | **Stays** | Gone |
| Links and notes under the area | Gone | Gone |
| Half of a picture under the area | Its pixels gone, the rest unchanged | The same |
| Earlier version of the file | Gone, if not saved as an addition | Gone |
| Properties, XMP, notes of programs, page thumbnail, bookmarks, names, scripts, XFA, attachments | **Stay** | Gone, by taking them out of the whole file |
| The same words elsewhere: other pages, a note next to the area | Stay | Stay, as nobody marked them |

- 252 areas at random places in 21 documents, most of them Arabic, cutting through words, letters, lam-alef, marks, scans and turned
  pages. Read again after saving: no letter with ink under any area, and every area black. Vowel marks go with their letter.
- `pdftotext`, which shares no code with the engine, finds the secret 8 times before and never after.

**Limits to say plainly, or to solve in the build:**

1. Only what is marked goes. The tool should search for the removed words in the rest of the file and show where they still are.
2. The size of the box, and the gap in the line, show how long the word was. With a known font and a list of names that can be enough
   to guess it. No tool that keeps the layout avoids this. Wider boxes help.
3. The fonts of the file still name letters that were only under the area (44 named, 12 left on the page). Our build should cut
   down these lists; `subsetFonts` of the engine does not.
4. A picture that was cut is stored without loss: 6.4 MB of photographs became 26.1 MB. It has to be encoded as JPEG again.
5. A picture used on several pages stays whole on the pages that are not marked.
6. Bookmarks, tags for screen readers, attachments and properties go for the whole file. That costs accessibility, and must be said.
7. Not tested: text inside patterns and Type 3 fonts, 3D, sound and video, signed files, pictures with a JBIG2 or JPEG 2000 filter.
8. Someone can draw the area in the wrong place. A look at the finished page before saving is part of the tool.

**Before release:** the build should open its own result, look under every area and in the whole file, and refuse to hand it over if
anything is found. The tests here are the start of that. A second person should try to break it.

## `repair`

23 damaged files, "back" meaning that the pages are there, and that the saved file opens without repair.

| Damage | Engine alone | With our rescue (about 70 lines) |
| --- | --- | --- |
| Wrong offsets, no trailer, junk in front, wrong `startxref`, line ends changed | All pages | All pages |
| Stream lengths 0, too large, too small or missing | All pages | All pages |
| Cut short, classic file | Pages back, those after the cut empty | The same |
| Cut inside an object | **Does not open** | Pages back, those after the cut empty |
| 4 KB of zeros in the middle | All pages, 1 or 2 of 10 empty | The same |
| Beginning lost | **Does not open** | 9 of 10 pages |
| List of pages or catalogue lost | **Opens with no page** | All pages, not always in order |
| Cut short, file of today with packed objects, even at 90% | Opens with no page | **Nothing comes back** |

- The last row is common: a download that stopped. The list of pages is packed at the end, and is gone. Nobody can bring it back.
- Pages that come back empty must be counted and named in the result. Never say "repaired" and hand over half a file.
- The engine notices some damage only while it reads the pages, so `wasRepaired()` has to be asked afterwards.
- Every other tool already opens most damaged files. The page of `repair` can say so.
- Not checked: whether pictures that are damaged themselves come back, and damage in encrypted files.

## `compare`

- **Text:** words of each page, with Myers' algorithm. Pages are paired by their words first, so a page put in or taken out changes nothing
  else. A changed sum in an Arabic contract gives "350" to "390" and nothing more, and words that move to the next line do not count.
- **Picture:** both pages drawn at 72 dots per inch, compared in squares of 8 by 8 pixels. Finds a drawing with no text. The same document saved
  by another program: no difference.
- **Cost:** about 10 ms for a page with a picture, 4 to 6 ms with text only, and 34 s for 2,000 pages on the phone profile. Memory is that of both files.
- **Limits:** two swapped pages show as two changed ones. A changed line height makes the whole page differ in the picture.
  Scans differ everywhere in the picture and have no text.
- Most of the work is showing it: two pages side by side, marks on the words, a list to step through, on a phone too. The prototype has none of it.
- The table of tiers in `SPECS.md` names `compare` under tier 2. Nothing found here needs a server.

## `pdf-to-text`

Wrong letters and wrong words, against text that is known. "Rules" is the prototype, about 300 lines that work from the place of each letter.

| Files | Engine: letters | words | Rules: letters | words |
| --- | --- | --- | --- | --- |
| Made by our own tools, 14 documents | 3.6% | 12.6% | 0.8% | 1.4% |
| Printed by Chrome, the same 14 | 35.0% | 69.3% | 0.9% | 1.8% |
| As old software writes, 7 lines | 31.8% | 58.8% | 1.0% | 5.9% |
| **Unseen: 3 other texts in 4 other fonts, first run** | 45.3% | 59.4% | **2.7%** | **9.7%** |
| The same after one correction | 45.3% | 59.4% | 1.6% | 8.0% |

The unseen row is the honest one: the rules were tuned on the others. It showed a dangerous fault, `١٫٢٥` read as `٢٥٫١`, since corrected.

| Rule | State |
| --- | --- |
| Order of Arabic, Latin and numbers in a line, dates, amounts, addresses, percent signs, brackets | Works |
| Presentation forms, lam-alef of all three kinds of producers | Works |
| Columns, tables with cells in a row (tabs between them), from the right in Arabic | Works for the simple ones tested |
| Vowel marks | Kept. In Chrome's files with full vowels 6.4% of letters are wrong: shadda with a vowel arrives as an unknown sign |
| Fonts with one shape for ي and ی, or ه and ھ (Arial, Tahoma, Times) | Missing. Needs a rule by language. Most of the 8% wrong words |
| A heading half in each language | Its order can be wrong: the page does not say which comes first |
| Paragraphs, headers and footers, turned text, tables with merged cells | Missing |

**How much of the Arabic rules library that is:** of the points of `SPECS.md` 6.4 the prototype covers the order of lines, the forms and
lam-alef, numbers and most of the vowel marks. Writing exists since S10, and so does the measure of errors. Missing are the rules by
language and the direction of Word and Excel files. So it is the larger part for reading, but as a prototype without tests of its own.
`pdf-to-word`, `pdf-to-excel` and `compare` need the same library: build it once, as a package, with this evidence as its first tests.
**It has only seen synthetic files.** Real ones have to decide, and the test library is empty.

## Pictures: convert, compress, crop

No prototype; read from the code. `resize-image` and `images-to-pdf` already cover most of it.

| Wanted | There today | Missing |
| --- | --- | --- |
| Read JPG, PNG, WebP, GIF, BMP, HEIC | `decode.ts`, `kind.ts`, by content and not by name. HEIC only where the browser can | HEIC in Chrome and Firefox: would need a decoder, with a licence check |
| Convert to JPG or PNG | `resize-image` with "keep the size" | Several files at once, a tool and page of its own |
| Convert to WebP | Nothing | All three test browsers write it from a canvas. A browser that cannot gives a PNG without a word, so the result has to be checked, and tried on a real iPhone. None writes AVIF |
| Compress | `resize-image` to a number of kilobytes | A choice of quality, several files, before and after |
| Crop | "Cut to fit" an exact size, from the middle | Drawing the box: `crop` has one for PDF pages |

All in the browser and without the engine. About 1 session for convert and compress together, 1 for crop.

## Recommended order

1. **`repair`** and 2. **`bates`**: small, little risk, one session each. `bates` can also stay two options of `page-numbers` if nobody searches for it.
3. **Arabic text library with `pdf-to-text`**: the base for the next one and for Word and Excel. It is where this site can be better than others.
4. **`compare`**: uses the library to read both files.
5. **`redact`**: last, not because it matters least but because it must be right the first time. By then the reading of text, which it uses to check itself, is tested.
6. **Pictures** fit between any two of these.

None of these needs the gateway, so all of them can come before the first server is rented.
