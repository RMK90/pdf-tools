# S11: a WebAssembly JPEG encoder for compression

**Result: not adopted. Compression is unchanged.** The owner's bar was files at least 20% smaller at
equal quality, with every budget kept. MozJPEG passes it only when colour is left out of "quality", or
when pictures are scaled down first.

## The candidate

`@jsquash/jpeg` 1.6.0, MozJPEG 3.3.1 built with Emscripten 3.1.57. **Its licence is allowed:** the
package is Apache-2.0, MozJPEG is IJG and BSD-3-Clause. The build leaves out the SIMD part (Zlib) and
the TurboJPEG interface. Read on 2026-12-23 in the package and in its Makefile. It is not installed. If it
is ever used, its binary needs the audit of `docs/THIRD_PARTY.md`, step 6.

## How it was measured

`node scripts/spikes/jpeg-encoder.ts <folder of the unpacked package>`, on Node, Windows 10. It takes the
pictures that the compress tool really hands to its encoder, for each preset, and searches the lowest
quality of MozJPEG that is no worse than MuPDF's result. "No worse" has two meanings:

- **same lightness:** the similarity (SSIM) that the tests of compression use, which sees no colour;
- **same colours and pixel error too:** also the SSIM of red, green and blue, and the mean squared error of
  the whole picture.

The pictures in the fixtures have far more resolution than any preset keeps, so all of them are scaled down first, which
smooths fine grain away. "grain" are pictures of the same kind that already fit their place on the page
and keep it. Real photographs are often like that. All pictures are made by formulas.

## Numbers

| Pictures of | Smaller, same lightness | Smaller, same colours and pixel error too |
| --- | --- | --- |
| photos | 41% | 26% |
| scan-colour | 73% | 41% |
| mixed | 36% | 30% |
| masks | 36% | 35% |
| grain | 28% | -57% |

By picture:

| Pictures of | Size | MuPDF quality | MuPDF (KB) | MozJPEG, same lightness (KB) | Smaller | MozJPEG, same colours and pixel error too (KB) | Smaller | Its quality | MuPDF (ms) | MozJPEG (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| photos, light | 1320 × 880 | 85 | 83.0 | 52.3 | 37% | 57.4 | 31% | 91 | 51 | 84 |
| photos, light | 1320 × 880 | 85 | 79.1 | 47.7 | 40% | 62.4 | 21% | 92 | 50 | 88 |
| photos, balanced | 900 × 600 | 75 | 13.5 | 5.6 | 58% | 8.6 | 36% | 74 | 21 | 53 |
| photos, balanced | 900 × 600 | 75 | 11.4 | 5.3 | 54% | 11.3 | 1% | 83 | 21 | 56 |
| photos, strong | 600 × 400 | 60 | 4.8 | 2.6 | 45% | 3.0 | 37% | 68 | 9 | 14 |
| photos, strong | 600 × 400 | 60 | 3.9 | 1.8 | 55% | 1.8 | 53% | 65 | 9 | 13 |
| scan-colour, light | 1818 × 2573 | 85 | 85.3 | 21.3 | 75% | 52.6 | 38% | 95 | 148 | 293 |
| scan-colour, light | 1818 × 2573 | 85 | 86.0 | 21.4 | 75% | 53.4 | 38% | 95 | 151 | 314 |
| scan-colour, balanced | 1240 × 1754 | 75 | 37.1 | 10.7 | 71% | 21.4 | 42% | 90 | 68 | 120 |
| scan-colour, balanced | 1240 × 1754 | 75 | 37.4 | 10.7 | 71% | 21.7 | 42% | 90 | 68 | 121 |
| scan-colour, strong | 827 × 1169 | 60 | 15.2 | 5.1 | 66% | 6.7 | 56% | 74 | 30 | 49 |
| scan-colour, strong | 827 × 1169 | 60 | 15.3 | 5.2 | 66% | 6.8 | 55% | 75 | 31 | 49 |
| mixed, light | 880 × 660 | 85 | 45.3 | 29.3 | 35% | 32.1 | 29% | 91 | 26 | 49 |
| mixed, balanced | 600 × 450 | 75 | 9.4 | 5.6 | 40% | 6.5 | 31% | 83 | 11 | 18 |
| mixed, strong | 400 × 300 | 60 | 3.8 | 2.5 | 33% | 2.5 | 33% | 68 | 5 | 9 |
| masks, light | 660 × 440 | 85 | 23.4 | 15.1 | 36% | 15.1 | 36% | 90 | 13 | 23 |
| masks, balanced | 450 × 300 | 75 | 5.8 | 3.4 | 42% | 3.9 | 34% | 83 | 6 | 10 |
| masks, strong | 300 × 200 | 60 | 2.5 | 1.7 | 33% | 1.7 | 33% | 68 | 2 | 5 |
| grain, light | 900 × 600 | 85 | 84.1 | 62.3 | 26% | 145.0 | -72% | 90 | 28 | 138 |
| grain, light | 900 × 600 | 85 | 84.1 | 61.7 | 27% | 144.6 | -72% | 90 | 30 | 142 |
| grain, balanced | 900 × 600 | 75 | 45.5 | 32.4 | 29% | 81.6 | -79% | 85 | 24 | 90 |
| grain, balanced | 900 × 600 | 75 | 45.3 | 32.2 | 29% | 74.3 | -64% | 84 | 25 | 86 |
| grain, strong | 900 × 600 | 60 | 22.5 | 15.8 | 30% | 15.8 | 30% | 76 | 22 | 36 |
| grain, strong | 900 × 600 | 60 | 22.4 | 15.5 | 31% | 15.5 | 31% | 76 | 22 | 35 |
| **All** | 24.2 MP | | 866.2 | 467.2 | 46% | 845.6 | 2% | | 869 | 1893 |

- **Speed:** about 1.5 to 2 times as long as MuPDF for scaled pictures, up to 5 times with grain.
- **Memory:** 117 MB for a picture of 4.7 million pixels, on top of the engine. A picture of 40 million
  would need about 1 GB (estimated).
- **Download:** 252 KB for the binary and 38 KB of script, before transfer compression.

## What they mean

- MozJPEG saves 28 to 73% when only lightness counts. Much of that comes from colour at half the
  resolution, which this measure cannot see.
- When colour counts, it saves 26 to 41% on pictures that were scaled down, and makes files **larger** at
  light and balanced on pictures with grain. Over everything it saves 2%.
- **One setting per preset does not work.** A setting that is no worse on the smooth pictures is worse on
  those with grain, even in lightness. A setting that is safe for both loses most of the gain. A
  search for each picture would be needed, at several times the cost.
- The browser budgets were not measured, since the first condition failed.

If this comes back: measure on real photographs from the test library, and decide first whether colour
at half the resolution is acceptable. Most cameras store it that way.
