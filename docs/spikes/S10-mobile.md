# S10 spike: why the tool feels slow on a phone

Owner's report: the site feels slower on a phone than on a PC.

**Answer: the engine is 4.6 MB on the wire, and it was only asked for once a file was chosen.** On a
slow 4G line that is about 25 seconds of waiting after the choice. The work itself is a small part,
except for compression, which is limited by the processor.

## How it was measured

`pnpm bench:mobile`, 2026-12-23, Chromium with the viewport of a Pixel 7, inside the shell page.
Medians of 3 runs; first visits are measured once, as they depend on the line alone.

- **Network:** the test server sends at 1.6 Mbit/s with round trips of 150 ms, and two more for a new
  connection. Files are compressed with brotli as Cloudflare does (4.57 MB for the engine on staging,
  4.63 MB here) and answered with the same caching rules.
- **Processor:** the page and the frame are slowed down by the browser. Browsers cannot slow down a
  worker, so the engine's own calls are made 4 or 6 times longer by a script the test server puts
  before the worker's (`scripts/bench/slow-worker.ts`). JavaScript in the worker is not slowed down.

It is an emulation. Memory pressure, heat and the drawing of a real phone are not in it. The panel of
measurements (`?perf=1`, `docs/PHONE_TEST.md`) is there to replace these numbers with real ones.

## Before and after

Times in ms.

| | 4x before | 4x after | 6x before | 6x after |
| --- | --- | --- | --- | --- |
| First visit: tool ready to take a file | 2147 | 2136 | 2224 | 2273 |
| First visit: file open, chosen at once | 27209 | 26931 | 27446 | 27048 |
| First visit: file open, chosen after 10 s on the page | 27455 | **18786** | 27652 | **18766** |
| Later visit: tool ready | 1025 | **621** | 1053 | **792** |
| Later visit: file open, chosen at once | 634 | **249** | 802 | **231** |
| Merge: open two files of 5 MB | 124 | 166 | 188 | 227 |
| Merge: merge and save | 150 | 151 | 202 | 220 |
| 200 pages: first screen of thumbnails | 1002 | **629** | 1271 | **923** |
| Compress: open 10 MB of photographs | 1003 | **240** | 1317 | **361** |
| Compress: compress them | 5906 | 6417 | 8398 | 9299 |
| Longest stall: merge | 14 | 17 | 28 | 37 |
| Longest stall: 200 pages | 74 | 86 | 126 | 116 |
| Longest stall: compress | 77 | 87 | 138 | 117 |

Compressing got slower by about what opening got faster, because the picture in the list of files is
now drawn after the file is ready, and here the work starts at once. Together they are a little
faster. Differences of the stalls are within what runs differ by.

## What was kept

| Change | Effect |
| --- | --- |
| The engine loads once the tool is in view and the page idle, or at the first touch or key in the tool. Not ahead of time with Save-Data or 2G | Whatever time people spend before choosing a file comes off the wait |
| Files whose names carry a fingerprint are sent as `immutable` for a year, on both origins | Later visits ask for nothing again: no round trip for each file, and no wait before the engine starts |
| A file counts as open before its first page is drawn, and the grid's pictures come before the one in the list | Start is available sooner, by 0.7 s for photographs |

Already in place, and left as they were: streaming compilation, moving pixels and pictures between
worker and page without copying them, one worker per tool, one open copy of a file (compression opens
its own, because it changes it).

## What was tried and not kept

| Change | Why not |
| --- | --- |
| `preconnect` to the tool origin | No difference: 2165 ms against 2147 |
| Smaller thumbnails (160 instead of 240 pixels) on weak devices | 618 ms against 658, within what runs differ by, and they look soft on phones |
| Drawing thumbnails in several workers | Not tried: each needs an engine and the file in memory again, and memory is what phones lack |
| Breaking up long work on the page | No stall above 100 ms at 4x, so nothing to break up |

## Ideas for later

- The engine compressed with brotli at its highest level would be 3.61 MB, 21% less, or 5 seconds on
  slow 4G. Cloudflare compresses static files itself and more lightly. It would need a small program
  on the server, or another host.
- A service worker would make a second visit work without any network.
- A faster JPEG encoder would help compression most (`docs/spikes/S08-compress.md`).
