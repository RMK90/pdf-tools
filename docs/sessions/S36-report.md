# Session report: S36 pictures keep their quality, corrections to inspect

- Date: 2026-12-28
- Branch: s36-pictures, s36-inspect, s36-report
- PR: https://github.com/RMK90/pdf-tools/pull/106 (merged), https://github.com/RMK90/pdf-tools/pull/107 (merged), and the one that holds this report (merged)
- Commit range: 899e820..86cef40, and the commit of the last pull request

## Summary for owner
- **Pictures keep their quality, and this is public.** Cropping, resizing or converting a photo no longer makes it blurry. Coloured text in a cropped picture went from 21 to 51 decibels in Chromium.
- A large photo cropped on a phone keeps its size. It came out smaller before.
- **`inspect` now finds all the words under a tightly fitting box** and removes them whole. It also says what is still in the file. This is on staging, not public.
- Of 56 public PDFs with 4,294 pages, 54 get a clean copy, as many as before. The two Arabic reports get one after two presses of the new button.
- The checks from S35 are public.
- **The computer restarted in the middle of the session.** Nothing was lost. The checks that were cut off ran again from the start.
- **Please try** https://pdf-tools-staging-shell.pdf-tools-staging.workers.dev/en/sanitize-pdf/ again with your own files.

## Completed
| Task | Evidence |
| --- | --- |
| D-181 on the public site | Published from 899e820 before anything else. Checks on GitHub green for staging and for the public site |
| 1a, 1b: pictures | An encoder of our own in WebAssembly, for every tool that writes a JPG from a photo. Never under 92, never coarser than the source, with the source's sharing of colours (D-183) |
| 1b: phones | A photo of 6000x4000 cut to 16:9 stays 6000x3375. Before, it came out at 5333x3000 |
| 1b: made larger | The result says in one line, in seven languages, when the box holds fewer pixels than asked |
| 1b: colours | The strong colours of phone photos (Display P3) stay in Chromium and Firefox. WebKit may convert them to the nearest ordinary ones, and the file names what it holds |
| 2a: tight boxes | Whole words, named and removed. Golden cases below |
| 2b: a line of its own | "Text under a box or image", with "You cannot see these words, but they can still be copied." A question on the page, and links between `redact` and this page, in seven languages |
| 2c: what stays | "Still in the file" with numbers, then "What this cannot find" |
| 2d: first row | Every kind with its number, each leading to its place, on a computer and on a phone |
| 2e: words | "Hidden text" and "Data left by programs". The other six languages were changed in the same way, since each said it as clumsily. "Trapped: False" is under "Show all" |
| 2f: no copy | The message names kind and page. One button saves the copy that keeps this kind |
| `redact`: the new way of taking letters out | A large word just below a box could lose letters: "Hotel" became "tel". Now it stays whole. The search for what is left and the golden cases are unchanged |
| Part 3: the benchmark | It says "Nothing was compared with a budget" when that is so. A budget would mean little there: the runners are uneven, and memory has a budget for 200 MB only |

### Pictures: a source at 97, cut in the browser
Decibels, more is better. 4:4:4 keeps every colour, 4:2:0 shares each among four pixels.

| Drawing, source | Chromium, before | WebKit, before | Firefox, before | All three, after |
| --- | --- | --- | --- | --- |
| Photograph, 4:4:4 | 39.4 | 39.4 | 40.1 | 54.1 |
| Photograph, 4:2:0 | 39.4 | 39.4 | 40.0 | 48.1 |
| Scan, 4:4:4 | 33.7 | 33.7 | 38.9 | 53.9 |
| Scan, 4:2:0 | 35.0 | 35.0 | 36.3 | 37.3 |
| Coloured text, 4:4:4 | 21.0 | 21.0 | 36.0 | 50.8 |
| Coloured text, 4:2:0 | 26.0 | 26.0 | 28.4 | 26.4 |

- PNG to JPG, before: photograph 40.0, scan 33.7, coloured text 21.0 in Chromium and WebKit; 40.7, 38.5, 35.9 in Firefox. After: 40.8, 38.6, 35.9 everywhere.
- Coloured text from a 4:2:0 source is the one place where Firefox had a higher number before (28.4, now 26.4). It wrote 4:4:4 then, as large a file as for a better source. The rule asked for the source's own sampling.
- `resize-image`, after: photograph 54.0, scan 53.8, coloured text 51.2 from 4:4:4. I have no valid numbers from before for this tool.
- PNG in and PNG out: every pixel alike. A test holds it.
- **A first visit loads 14.9 KB more (3.8 KB packed)**, only in tools that write a JPG, and only once a file is chosen.

### Pictures: places where I changed little or nothing
- `pdf-to-images`: 90 became 92. Small coloured text at 150 dpi: 39.0 to 40.7 dB, files 9 to 10% larger. As a PNG such a page is lossless, and smaller.
- `compress-image`: unchanged. At the same quality our encoder makes files 1% smaller in Chromium and WebKit, 3 to 11% in Firefox.
- WebP: written by the browser at 92, always 4:2:0: 41.2, 33.9 and 21.2 dB. At 98 it is 45.6, 34.3 and 21.3, so quality is not the limit but the format.
- Signature pictures keep their limit of 4 megapixels, and default dpi stays.
- On a phone, `images-to-pdf` still makes HEIC and WebP photos above 16 megapixels smaller.

### 1c: cutting a JPG without any loss
**What it takes:** read the coefficients of the source, keep the blocks inside the box, write them again. Our encoder has the writing half. Missing are a reader (also for progressive files), the EXIF turns and the corrected first value of each row: about one session.
**What it adds:** the last step from 54 dB (48 for 4:2:0) to no loss, which nobody sees, in a smaller file of about the source's size for that part. It only works when nothing is resized. The box would have to snap inwards to the grid of 8 or 16 pixels, so up to 15 pixels a side are lost, and a fixed shape like 35x45 mm is then no longer exact.
**Advice:** not now. If ever, only for a free shape.

### 2a: golden cases
Three files, each with a black, grey, white and picture box, at 13 heights from 2 pt below the letters' tops to 4 pt above: 52 lines a file.

| | Node | Chromium | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| Helvetica | whole words, none left | same | same | same |
| Noto Sans, tall ascenders | whole words, none left | same | same | same |
| Vazirmatn, Arabic | whole words, none left | same | same | same |

"None left" is read by code that is not the engine.

### 2g: Arabic files without a copy
**What is in them.** Two different things. In one, the page sets the spacing of letters and sets it back just before it draws a reused footer. The engine drops the setting back, so the footer is drawn with the wrong spacing. In the other, a hidden title lies half over a visible one, and the engine takes both.
**How common.** Of 56 public files, letters move in 4 when pages are only written anew: 2 of the 8 Arabic ones, 2 of the 48 others. With the two above, 4 of 8 Arabic files have such pages. It comes from layout programs, not from Arabic letters. Eight files are few, so this is a hint and no rate.
**Cost.** The first: about half a session. The second: one to two sessions, since we would take letters out ourselves. With 2f, both files now get a copy after two presses of the button, one for each kind.

### 2h
Not seen again in any run.

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| None | | |

## Test results
- Last weekly run: red, https://github.com/RMK90/pdf-tools/actions/runs/52287508920. It ran on the version before S35. The causes are under "Risks"
- `pnpm push:checked`, the lines that it printed: pictures: unit tests 2681 passed, 0 failed, 0 skipped. Browser tests 2598 passed, 0 failed, 8 skipped. `inspect`: unit tests 2699 passed, 0 failed, 0 skipped. Browser tests 2607 passed, 0 failed, 8 skipped
- CI of #106: the first run was red, one test of 497 in WebKit, https://github.com/RMK90/pdf-tools/actions/runs/52307588611. The test expected the wrong red: WebKit on Linux converts it to the nearest ordinary one, and the file says so. Then green, https://github.com/RMK90/pdf-tools/actions/runs/52335230471, browser tests 5996 passed, 31 skipped
- CI of #107: green at the first run, https://github.com/RMK90/pdf-tools/actions/runs/52336839752, browser tests 6033 passed, 31 skipped
- Smoke, D-181: staging green, https://github.com/RMK90/pdf-tools/actions/runs/52302061932, public site green, https://github.com/RMK90/pdf-tools/actions/runs/52303486015
- Smoke, pictures: staging green, https://github.com/RMK90/pdf-tools/actions/runs/52340355248, public site green, https://github.com/RMK90/pdf-tools/actions/runs/52345666023
- Smoke, `inspect`: green, https://github.com/RMK90/pdf-tools/actions/runs/52347192351

## Dependencies added or changed
None. The encoder is our own code.

## Decisions made this session
- D-183: the rule for pictures, and an encoder written here instead of one taken.
- D-184: text under a box apart, whole words, what stays, one button without a copy.
- Older charts often lie under new ones. A hidden word that is seen again whole, at most its own size away, is left out. Without this, two public files got no copy that had one before. The word stays in the file, and says only what the page shows.
- The page of `inspect` may have five questions, so the new one replaced "Can I change the title or author instead?". `metadata` is still linked from there.
- The benchmark of CI says that it compared nothing, instead of getting a budget.

## Questions for owner
### Blocking
None

### Non-blocking
- Please read the new texts of `inspect` on staging, in the languages that you know.
- May `inspect` become public after you have tried it?
- May the correction of `redact` go to the public site now? The prompt named only the pictures for publication, so I did not publish it. I recommend yes. `inspect` would stay on staging

## Rule conflicts or risks noticed
- **`redact` on the public site** could take letters of a large visible word just below a box. Nothing marked was ever left. It is corrected on staging, not yet on the public site.
- `crop-image` in Chromium holds the page for about 150 ms, over the budget of 100, in 3 of 10 runs before this session and 5 of 10 after. It starts with the click, while the page draws its large picture. Not fixed.
- The weekly run was red, for three reasons, all in WebKit: a test of size pages took over 90 s (now split by language), an ID photo came out at 3,957 bytes under a limit of 4,000 (our encoder writes it now), and `bench:pages` stalled for 321 ms. The last one is open. The first two are corrected, but only the next weekly run shows it in every browser.
- **The public site took three attempts.** The first two stopped before any upload, while they fetched the files of the version before. On this computer IPv6 stalled in 20 of 50 requests, IPv4 in none. With `NODE_OPTIONS=--dns-result-order=ipv4first` it passed. The script fetches these files one after another, without a second try.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

No branch other than `main` and no open PR remains.

## Suggested next session
- `inspect` public, after you have tried it.
- The spacing that the engine forgets, for the copy of layout files.
- The stall of `crop-image` in Chromium and of `bench:pages` in WebKit.
- A second try, with a time limit, for the files that a publication fetches.
- Persian, when you say so.
