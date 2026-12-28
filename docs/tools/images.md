# Tools for pictures: what changes and what is kept

Code: `packages/pdf-core/src/pictures/` (pages from pictures), `renderPicture` in
`packages/pdf-core/src/mupdf-engine.ts` (pictures from pages) and `apps/tool-frame/src/pictures/`
(decoding and resizing, by the browser). Proof: the tests beside them,
`packages/golden/test/pictures.test.ts`, the `pictures-*` and `page-picture-*` golden cases, and
`e2e/pictures.spec.ts`.

## Reading a picture

What a file is, is decided by its content, never by its name. JPG, PNG, WebP, GIF (first picture),
BMP, HEIC and AVIF are taken. The browser decodes them; HEIC and AVIF only where it can, otherwise the
file is marked `unsupported-file`. Playwright's WebKit reads no AVIF on Windows, so there is no page for
AVIF to JPG. A known kind that cannot be decoded is `corrupt`. SVG is refused.

## Images to PDF

| Input | In the PDF |
| --- | --- |
| JPG | The same data, not encoded again. Cut out first: EXIF, XMP, comments, previews and anything after the picture. The colour profile stays |
| PNG | Every pixel. See-through parts become a soft mask |
| GIF, BMP, exact WebP | Pixels from the browser, without loss, with see-through parts |
| HEIC, other WebP | Encoded as JPEG at quality 92, or without loss if they have see-through parts |

- The way the camera was held (EXIF orientation) becomes the matrix that draws the picture.
- "Same as the picture": 96 pixels are one inch, and no side is above 14,400 points. On paper the
  picture is as large as fits, in the middle. Margins: 20 or 48 points.
- One picture gives `<name>.pdf`, several give `images.pdf`. No name is written into the file.
- Pictures from a browser are drawn at 16 million pixels at most on phones, 100 million elsewhere,
  since larger canvases fail without a message.

## Writing a JPG

A canvas writes JPG at one quality, and Chromium and WebKit always share one colour among four dots. A crop of a
fine picture so came out at 21 dB on coloured text. Cropped, resized and converted pictures, and the sheet of ID
photos, are therefore written by an encoder of our own, `apps/tool-frame/src/pictures/jpeg/`:

- **As fine as the source.** `howWritten` reads the tables and the sharing of colours from the file (JPG), or the
  sharing alone (HEIC, AVIF, WebP). `settingsFor` takes, number by number, the finer of the source and 92, and
  never finer than 98. A source that says nothing, such as a PNG, gets the colour of every dot.
- **A limit for the size** may ask for less than 92. Then four dots share a colour, as before.
- **In strips.** The encoder takes rows, so a phone cuts more than 16 million pixels without making them fewer:
  each strip is drawn on a small canvas of its own (`strips` in `make.ts`), up to 100 million. A circle, PNG and
  WebP still need one canvas, and the resize tool too.
- **Colours of phones.** A picture in Display P3 is drawn on a canvas for these colours where there is one, and the
  result carries a profile of our own, 500 bytes (`profile.ts`, `colours.ts`). Elsewhere the browser converts it.
  A browser that converts nothing, such as Playwright's Firefox, gets the profile too.
- **Nothing of the source is copied**, so the check for camera data holds as before.

`encoder.c` is written here after the standard (ITU T.81), without code of others. `pnpm jpeg:build` compiles it with
clang; the result is committed, with the hash of its source, and a test fails when they no longer fit. It is 14.9 KB,
3.8 KB on the wire, and loads only for tools that write a JPG, once a file is chosen.

Against the source, 1200 x 800 pixels at quality 97, cropped. Decibels, before and after (above 40 nobody sees it):

| Picture | Colours in the source | Chromium, WebKit | Firefox | Now, all three |
| --- | --- | --- | --- | --- |
| Photograph | every dot | 39.4 | 40.1 | 54.1 |
| Scan | every dot | 33.7 | 38.9 | 53.9 |
| Screenshot, coloured text | every dot | 21.0 | 36.0 | 50.8 |
| Photograph | shared by four | 39.4 | 40.0 | 48.1 |
| Scan | shared by four | 35.0 | 36.3 | 37.3 |
| Screenshot | shared by four | 26.0 | 28.4 | 26.4 |

The last rows cannot be better with the sharing of the source: the browser spreads a shared colour when it reads
it. Firefox wrote a colour for every dot, which was a little nearer and larger. `e2e/picture-quality.spec.ts` holds a
floor for each. WebP is still written by the browser at 92 (41.2 dB for the photograph): the format always shares colours.

`compress-image` keeps the browser's encoder: ours would save 1% in Chromium and WebKit and 3 to 11% in Firefox.

## PDF to images

The chosen pages, or all while none is chosen, one after another. JPEG quality 92. A page of more than
100 million pixels at the chosen resolution fails as `too-large` before it is drawn. Files are named
`<name>-page-<n>.jpg` and come with `<name>-images.zip` when there are several.

## Resize an image

The PDF engine is not loaded (`run.withoutEngine`). The picture is drawn on a canvas, in halves while
it is more than twice too large, and encoded anew, a JPG by our own encoder, so nothing of the original file is left.

Up to 16 megapixels, each try is encoded at once: in Chromium, `toBlob` waits for an idle moment, or 1
to 7 seconds (D-077). With a limit, JPEG quality goes from 0.92 down to 0.45 first; only then pixels go too, which the
result says. That can also happen to an exact size in pixels. PNG has only pixels to give. If the limit
cannot be reached, the smallest version is offered and named as such. Kilobytes are 1,000 bytes.

## Convert and compress

Code: `make.ts` does the work and knows no page. `worker.ts` runs it in a worker, `on-page.ts` on the page:
in browsers whose workers have no canvas (Playwright's WebKit on Windows; Safari has it since 16.4), and as a
second try for a picture that a worker cannot read. `batch.ts` says what to do, `connect.ts` starts either, and only these tools load them.
Proof: `palette-png.test.ts`, `picture-plan.test.ts` and `e2e/image-tools.spec.ts`.

| Input | Converted | Compressed |
| --- | --- | --- |
| Already the chosen format | The same bytes, with the usual ending. A JFIF is a JPG | |
| To JPG or WebP | Quality 92, and JPG no worse than its source (see above). See-through parts become white in JPG | JPG and WebP at 82, 68 or 45 |
| To PNG | Every pixel | At most 256, 128 or 48 colours, spread so that areas keep their colour on average. With no more colours than that, every pixel stays exact |
| GIF, BMP, HEIC, AVIF | | Become JPG |

- Several pictures come as a ZIP and one by one, each with its size before and after.
- Compressing never changes the number of pixels, and hands back the file as it was if nothing is saved.
- Only a device that cannot draw so many pixels (16 million on phones) makes fewer, and the result says so.
- What a browser wrote is checked by its first bytes. One that cannot write WebP gives a PNG without a word;
  that ends in `unwritable-format`, which the page around the tool never hears of.
- Firefox saves a WebP and also opens it in a new tab. That is how it treats every site.

Measured with `pnpm bench:tools convert-image compress-image`, photographs of 12 megapixels:

| Tool | Chromium | Firefox | Playwright's WebKit on Windows |
| --- | --- | --- | --- |
| Convert to PNG, 1 photograph | 0.9 s | 0.8 s | 3.6 s |
| Convert to PNG, 10 | 7.7 s | 7.9 s | 34 s |
| Compress, 1 | 0.7 s | 0.4 s | 1.1 s |
| Compress, 10 | 4.9 s | 3.7 s | 8.6 s |
| Longest stall of the page | 19 ms | 14 ms | 3.0 s converting, 0.45 s compressing |

The last column is what Safari before 16.4 does: without a canvas in workers, the page does the work. The
budget of 100 ms is not held against it. WebKit on Linux has the canvas; there, decoding such a photograph in
a worker held the page for 3 ms (GitHub's runner, 2026-12-25).

Who decodes matters. In Chromium and WebKit a worker does it without the page noticing, while an image
element of the page costs it 0.2 s. In Firefox it is the other way round, so there the page decodes and moves
the result to the worker (`connect.ts`). The small picture in the list of files is made the same way
(`look.ts`), for every tool that takes pictures.

## Crop an image

`crop-image` uses the same worker (`crop` in `picture-plan.ts`). The box is drawn on the picture in
`packages/ui/src/picture-crop-stage.tsx`, its sizes are in `picture-crop.ts`, and the box is the shared one of
`docs/tools/workspace.md`. The shapes stand in one row below the picture, fields for a size show only when one is
chosen, and the format is folded and says what is chosen. Proof: the tests beside them,
`density.test.ts` and `e2e/crop-image.spec.ts`.

- A box is in pixels of the picture as it is seen, whichever way the camera was held.
- "Any shape", fixed shapes and the circle keep the pixels of the box. A size in pixels or centimetres scales
  the box to it, and the tool says when that enlarges it, before and with the result. So does the resize tool.
- Centimetres are at 300 dots per inch, written into the file (JFIF or `pHYs`), so that it prints in that size.
- A circle is a PNG with see-through corners. Otherwise the format stays, or becomes PNG for GIF, BMP and
  exact WebP, and JPG for the rest.
- Nothing a camera wrote is in the result, nor what was cut off.
- This page says nothing about the rules of any office. The pages for documents and forms do, from sources:
  `docs/tools/id-photos.md`.

Measured with a photograph of 12 megapixels to 4 x 6 cm: 0.4 s in Chromium, 0.3 s in Firefox and 0.5 s in
Playwright's WebKit; the longest stall was 20, 5 and 246 ms.
