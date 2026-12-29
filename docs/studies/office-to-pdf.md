# Word, Excel and PowerPoint to PDF in the browser (S38)

Question: can these files become PDFs inside the browser, in our frame, with ads beside it, and well enough in Arabic? Nothing here is built into the product.

**Answer:** yes, in two ways, and neither is ready as it comes.

- **LibreOffice as WebAssembly** gives the more faithful pages and joins Arabic letters rightly. It costs a download of 44 to 52 MB and 1.8 to 2.8 GB of memory, needs memory shared between threads, and so a new header. That works in our frame in Chromium only. Firefox and WebKit need a page of its own without ads. `SPECS.md` 5.3 forbids that dependency today. One of 30 public files gave nothing in two minutes.
- **Reamkit**, a converter in plain JavaScript (MIT), is 0.63 MB and runs in all three browsers with the headers of today. All 35 files became PDFs. But it breaks Arabic words that Word keeps in two pieces, which 14 of 15 public Arabic files have, and it misplaces some shapes.
- **ZetaOffice:** no licence for the finished build was found. That alone rules it out for now (hard rule 6). Another build of LibreOffice states MPL-2.0.
- **OnlyOffice** needs its whole editor for a PDF, with a policy we do not allow.

**Proposal:** Reamkit first, on staging only, and public only after its Arabic is mended. See the end.

## How it was measured

- Servers on this computer, with the real headers of `apps/tool-frame/src/headers.ts` and the sandbox of our tool pages. Only the header under test was added. No header of staging or of the public site was changed.
- Browsers of Playwright 1.66.1: Chromium 161, Firefox 162 and WebKit, on Windows. **Playwright's WebKit is not Safari.**
- Five made files (`make.mjs`): a .docx of 2 and one of 100 pages, an .xlsx with formulas and a chart, a .pptx, an Arabic .docx.
- 30 public Word files of governments, 15 Arabic and 15 English (`real.mjs`): the first of a [public list](https://huggingface.co/datasets/superdoc-dev/docx-corpus) with 400 to 9,000 words, in which Word had saved a count of 2 to 40 pages. Thirty files show what happens, not how common it is.
- That saved count is our only word from Word itself. It can be old: one file says 2 pages, and both engines need 24 or 25 for its text. **No PDF made by Word was at hand.**
- Pictures of the pages were looked at by the model that made this study. **What is said about Arabic is not yet checked by a person who reads it.**
- The virus scanner of this computer puts a script of its own into every page. Its requests are left out of all counts.

## Isolation: which header, which browser

`isolation.mjs` starts two workers that count together in one shared memory, 2,000 steps. "Works" means that they arrived at 2,000.

| Headers | Chromium | Firefox | WebKit | Ad in the page around it |
| --- | --- | --- | --- | --- |
| Those of today | no | no | no | loads |
| `Document-Isolation-Policy: isolate-and-credentialless` on the frame alone | **works** | no, header ignored | no, header ignored | loads |
| The two classic headers on the frame alone | no | no | no | loads |
| The two classic headers on the page around it too | no: our frame does not load | no | no | does not load |
| The two classic headers, tool as a page of its own | works | works | works | there is none |

- `crossOriginIsolated` was true in exactly the cells that say "works".
- Our sandbox does not stand in the way. It would without `allow-same-origin`: then Chromium starts no worker from a file.
- Read, not measured: Chrome has the header since version 137, on Android since 146, Firefox and Safari do not ([compatibility data](https://github.com/mdn/browser-compat-data/blob/main/http/headers/Document-Isolation-Policy.json)).

## The engines

Sizes in bytes. "Brotli" is our own packing at the highest level.

| | ZetaOffice | LibreOffice build of `@matbee` | OnlyOffice `x2t` and editor code | Reamkit |
| --- | --- | --- | --- | --- |
| Version | "latest", files of 13 May 2025, LibreOffice 24.2 | 2.7.2, build script names LibreOffice 24.8 | x2t v9.3.2+4, editor 9.3.5-rc.1 | 1.40.1 |
| Unpacked | 262,261,407 | 247,596,402 | for Word 59,553,421 | 2,354,165 |
| Brotli | 52,321,079 | 49,189,272 | for Word 9,689,168 | 630,977 |
| Fonts | inside, 136 | inside | apart | apart: 22 files, 3,180,415 with Brotli, only those a file needs |
| Licence stated | **none found** | MPL-2.0 | AGPL-3.0 | MIT, its nine dependencies too |
| Shared memory | yes | yes | no | no |
| Our policy without a change | no, see below | no, see below | **no**: needs `'unsafe-eval'` and inline styles | **yes** |
| Our frame, Chromium | 5 of 5 files | 5 of 5 | 3 of 3 Word files | 5 of 5 |
| Firefox | own page, 2 of 2 tried | own page, 5 of 5 | not tried | our frame, 5 of 5 |
| WebKit | does not start in 90 s, asks for `OffscreenCanvas` | own page, 5 of 5 | not tried | our frame, 5 of 5 |

- **Policy.** Both LibreOffice builds make functions from text, which our policy refuses. Three replacements in `soffice.js` (`no-eval.mjs`) end that. A build of our own would use Emscripten's switch `DYNAMIC_EXECUTION=0`. With them, both run under our policy unchanged. For ZetaOffice others [report the same](https://github.com/allotropia/zetajs/issues/23), without an answer.
- **Smaller.** Without 104 of its 136 fonts ZetaOffice's data packs to 7,562,282 instead of 15,891,013, and all five files still convert (`trim.mjs`). That makes about 44 MB. The descriptions of its windows must stay.
- **Nothing left the computer** in any run. Reamkit fetches fonts from a public CDN unless it is given its own source, as it was here. In the product that must be closed off and tested.
- **OnlyOffice, tried:** `x2t` alone writes only an inner format and refuses a PDF for all five files (code 80). With the code of the editor, the three Word files became PDFs. The .pptx gave three empty pages and the .xlsx never became ready; that may be our own glue. The code needs the page itself, not a worker, and one page load for each file. We stopped there.

## Licence of ZetaOffice

- Its site says "ZetaOffice is open source software based on the powerful LibreOffice suite" and, on hosting it ourselves instead of its CDN, "Both options are possible", with a pointer to its contact ([zetaoffice.net](https://zetaoffice.net/)).
- **We found no licence for the finished files**, neither on the site, nor in the documents of its wrapper, nor in the files, and no terms for the CDN. The wrapper `zetajs` is MIT.
- The address is "latest", so its content can change under a visitor.
- LibreOffice itself is under the [MPL 2.0](https://www.libreoffice.org/about-us/licenses/). Whoever hands out a build must also offer its source ([MPL, 3.2](https://www.mozilla.org/en-US/MPL/2.0/)).
- The `@matbee` package states MPL-2.0 and publishes its build script, by one small project. We did not build from it, so we cannot say that the files come from that source.

## The PDF beside the source: made files

| | ZetaOffice | `@matbee` | OnlyOffice | Reamkit |
| --- | --- | --- | --- | --- |
| 2 pages | 2 | 2 | 2, the picture is black (our glue) | 2 |
| 100 pages | 100 | 100 | 100 | **99** |
| Lines as in `@matbee`, of 4,667 | 4,667 | - | 4,652 | 2,726 |
| Size of the 100 pages | 559,109 | 348,302 | 480,044 | 4,198,028, and 684,271 after MuPDF packs it |
| Sheet: numbers, chart, Arabic sheet from the right | right | right | - | right, if the file holds the results of its formulas |
| Slides: text, picture, shapes, Arabic | right | right | - | right |
| Arabic: order, numbers, list | right | right | right | right |
| Arabic: table from the right | right | right | **wrong way round** | right |
| Arabic words read back by Chromium, of 77 | 68 | 68 | **12** | 72 |
| Arabic words read back by our `pdf-to-text`, of 77 | 73 | 73 | **12** | 77 |

- A formula without a saved result stays empty in Reamkit; LibreOffice calculates it. Excel saves results, but files written by other programs may not hold them.
- English words read back: 287 of 287 everywhere.

## The PDF beside the source: public Word files

`real-check.mjs`. "Words" is the share of the words of the body that our `pdf-to-text` finds in the PDF.

| | `@matbee` | `@matbee`, nearer Arabic fonts | Reamkit |
| --- | --- | --- | --- |
| Arabic: became a PDF, of 15 | **14** | 14 | 15 |
| Arabic: pages as Word counted | 3 | 6 | 9 |
| Arabic: at most one page off | 9 | 11 | 11 |
| Arabic: words, middle file | 98.4% | 98.4% | 100.0% |
| English: became a PDF, of 15 | 15 | - | 15 |
| English: pages as Word counted | 12 | - | 12 |
| English: at most one page off | 13 | - | 14 |
| English: words, middle file | 100.0% | - | 100.0% |

- One Arabic file with footnotes gave nothing in 120 seconds in `@matbee`, which repeats the same message, and nothing in 50 seconds in ZetaOffice. The engine answers nothing after that. A tool needs a time limit and a fresh start.
- Counts do not show looks. In the first pages of six files, compared by eye, **LibreOffice was the better one for shapes**. Reamkit lost a title in its frame, drew a heading over a logo, left out a corner picture and the border of a box, and drew an empty box for one sign.

**Arabic letters that do not join.** Word often keeps a word in two pieces, for example after a correction. Reamkit shapes each piece alone, so «الأسر» comes out as «ال‌أسر».

- `joins.mjs` counts 473 such places in 14 of the 15 public Arabic files.
- In a made file with four words Reamkit broke all four, whether or not the pieces differ in colour. LibreOffice broke none.
- In 229 of the 473 places both pieces have the same format, so joining them before the conversion would mend those. The rest needs a change in Reamkit itself.
- Counting words does not see this fault. A page looks wrong to every Arabic reader.

## Fonts

`fonts.mjs` compares the fonts installed here with free ones, on a text of 78 English and 50 Arabic words.

| Font of Office | Free font | Width of the text | Words of the same width |
| --- | --- | --- | --- |
| Calibri | Carlito | 100.0% | 78 of 78 |
| Cambria | Caladea | 100.0% | 78 of 78 |
| Arial, Times New Roman, Courier New | Liberation Sans, Serif, Mono | 100.0% | 78 of 78 |
| Traditional Arabic | Scheherazade | 99.7% | 0 of 50 |
| Simplified Arabic | Amiri | 102.0% | 0 of 50 |
| Sakkal Majalla | Scheherazade | 95.8% | 2 of 50 |
| Arial, Arabic letters | Amiri | 101.1% | 0 of 50 |
| Times New Roman, Arabic letters | Amiri | 103.1% | 0 of 50 |

- **Latin text is solved.** With the real fonts or the free ones, `@matbee` broke all 4,667 lines and all 100 pages at the same places.
- **Arabic is not.** No free font has the same widths, so lines break elsewhere. LibreOffice takes DejaVu Sans by itself, 160.5% as wide as Traditional Arabic. Naming nearer fonts (`pages/nearest.conf`) brought 6 instead of 3 files to Word's count.
- Aptos, the newer font of Office, is not on this computer and was not compared.
- **Fonts of the visitor** (Local Font Access): works in our frame in Chromium, if the frame has `allow="local-fonts"` and the visitor agrees to a question of the browser. Without the attribute it is refused. It gave 528 faces, all the fonts of Office asked for except Aptos, and LibreOffice used them. Firefox, Safari and Chrome on Android do not have it (read, [compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/Window.json)). It is an extra, never a condition. The privacy page would have to name it.

## Time and memory

Measured with `node scripts/spikes/office/timing.mjs`, alone on the computer, in a minute and a half. All files came from this computer, so the download is not in it. Seconds; the two pages were converted twice.

| Engine | Browser | Start | 2 pages, first and again | Arabic | Sheet | Slides | 100 pages | Memory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reamkit | Chromium, our frame | under 0.1 | 0.2, 0.1 | 0.2 | 0.2 | 0.2 | 2.9 | 274 MB |
| Reamkit | Firefox, our frame | under 0.1 | 0.3, 0.2 | 0.3 | 0.2 | 0.2 | 3.2 | 403 MB |
| Reamkit | WebKit, our frame | under 0.1 | 0.3, 0.2 | 0.2 | 0.2 | 0.2 | 3.3 | 578 MB |
| Reamkit | Chromium, phone | under 0.1 | 0.8, 0.5 | 0.6 | 0.6 | 0.5 | **12.9** | 241 MB |
| `@matbee` | Chromium, our frame | 1.4 | 0.6, 0.1 | 0.3 | 0.4 | 0.2 | 1.0 | **1,765 MB** |
| `@matbee` | Firefox, own page | 1.8 | 0.4, 0.1 | 0.1 | 0.6 | 0.3 | 1.2 | **2,817 MB** |
| `@matbee` | WebKit, own page | 1.3 | 0.4, 0.1 | 0.1 | 0.2 | 0.1 | 0.7 | **2,034 MB** |
| ZetaOffice | Chromium, our frame | 3.4 | 0.4, 0.1 | 0.1 | 0.6 | 0.2 | 0.8 | **2,027 MB** |
| OnlyOffice | Chromium, our frame | 0.3 | 2.7 | - | - | - | - | 1,018 MB |
| OnlyOffice | Chromium, our frame | 0.3 | - | - | - | - | 3.8 | 1,146 MB |

- **Memory** is what all processes of the browser held at the highest moment, less an empty page. It is not the "engine memory" of `SPECS.md` 5.3, whose limit is 1.2 GB for a job of 200 MB, but LibreOffice took 1.8 to 2.8 GB for six conversions of files under 100 KB, one after another. **That alone speaks against it on a phone.**
- **"Phone"** is Chromium with the profile of a Pixel 7, the page and the frame four times slower. It says nothing about the memory of a real phone. LibreOffice has no such row: it computes in workers, which this way of slowing does not reach.
- **Reamkit works in the page itself.** So the window can stand still while it works, three seconds for 100 pages and thirteen on such a phone. The stall itself was not measured; `SPECS.md` 5.3 allows 100 ms. In the product it has to run in a worker, which was not tried.

By arithmetic alone, 44 MB take 3 minutes 40 seconds on the slow 4G of our phone budget (1.6 Mbit/s), and Reamkit with four fonts of 0.2 MB about 7 seconds.

## What was not measured

- **Word's own PDF** of the same file: line breaks, page breaks, looks. Three files exported by the owner would settle most of it.
- Real Safari, and any real phone. Whether a phone survives LibreOffice is open.
- Public Excel and PowerPoint files, and the old formats .doc, .xls, .ppt. Only one made file each of .xlsx and .pptx was tried.
- Files with a password, macros, comments or tracked changes.
- Reamkit with the visitor's own fonts, and what a file made to do harm does to either engine.
- A build of LibreOffice of our own.

## Proposal

**1. Engine: Reamkit, behind a gate.** It fits every rule we have: no new header, no shared memory, all browsers and phones, MIT, nothing changes for ads. It is also young, made by one person since June 2026, so we would pin it and be ready to mend it ourselves.

It becomes public only when all of this holds:

- the letters of all four words in `joins.mjs` join
- it runs in a worker, so that the window does not stand still
- its fonts come from our origin alone, and a test proves that nothing is sent
- a person who reads Arabic has looked at the 15 public files
- three files exported from Word by the owner have been compared

**2. What a visitor downloads, and when.** The page as today. After a file is chosen: 0.63 MB of engine, then only the fonts that the file names, each 0.02 to 0.25 MB.

**3. Firefox, Safari and phones.** The same tool as in Chromium. Safari and phones need a try on real devices first.

**4. If its Arabic cannot be mended in one session,** then LibreOffice, and there are two places for it:

| | In the browser | On our own server (`SPECS.md`, tier 2) |
| --- | --- | --- |
| The file stays on the device | yes | no |
| Download | 44 MB or more | none |
| Chromium on a computer | in our frame, with one new header on it | yes |
| Firefox, Safari | a page of its own without ads, Safari not proven | yes |
| Phones | not offered | yes |
| Memory | 1.8 to 2.8 GB | that of the server |
| Needs | a change of `SPECS.md` 5.3, a build of our own with its source | Phase 2 |

We would choose the browser for computers, and say plainly on phones that the tool needs one.

**5. Sessions (a guess):** Reamkit two to three: one for the joins and the fonts, one for the tool with its tests, perhaps one for shapes. LibreOffice in the browser four to five, of which one or two for a build of our own.

**For the owner to decide**

1. Reamkit first, with the gate above?
2. Three Word files, one of them Arabic, exported as PDF from Word?
3. Shall we ask the makers of ZetaOffice for the licence of the build in writing? Only needed for way 4.

## The scripts

All in `scripts/spikes/office/`. What they fetch and make stays in `spike-files/office/`, which git ignores.

| What | Address | Size | Licence |
| --- | --- | --- | --- |
| ZetaOffice | `https://cdn.zetaoffice.net/zetaoffice_latest/` (`soffice.wasm`, `.data`, `.js`, `.data.js.metadata`) | above | not found |
| `@matbee/libreoffice-converter` 2.7.2 | npm | 79.5 MB packed | MPL-2.0 |
| x2t v9.3.2+4 | releases of `cryptpad/onlyoffice-x2t-wasm` on GitHub | 16,730,510 | AGPL-3.0 |
| `@kreijstal/eurooffice` 9.3.5-rc.1.build.1 | npm | above | AGPL-3.0-only |
| `reamkit` 1.40.1 | npm | above | MIT |

| Script | Answers |
| --- | --- |
| `isolation.mjs` | the table of headers |
| `make.mjs`, `real.mjs` | makes the five files, fetches the 30 |
| `no-eval.mjs`, `trim.mjs`, `unpack-fonts.mjs` | the changes to LibreOffice, and its fonts |
| `run.mjs` | files to PDFs with one engine in one browser |
| `look.mjs`, `compare.mjs`, `words.mjs`, `real-check.mjs`, `joins.mjs` | what is in the PDFs |
| `fonts.mjs` | widths, and the fonts of the visitor |
| `timing.mjs` | time and memory |
