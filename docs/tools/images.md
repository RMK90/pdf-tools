# Images to PDF, PDF to images, resize an image: what changes and what is kept

Code: `packages/pdf-core/src/pictures/` (pages from pictures), `renderPicture` in
`packages/pdf-core/src/mupdf-engine.ts` (pictures from pages) and `apps/tool-frame/src/pictures/`
(decoding and resizing, by the browser). Proof: the tests beside them,
`packages/golden/test/pictures.test.ts`, the `pictures-*` and `page-picture-*` golden cases, and
`e2e/pictures.spec.ts`.

## Reading a picture

What a file is, is decided by its content, never by its name. JPG, PNG, WebP, GIF (first picture),
BMP and HEIC are taken. The browser decodes them; HEIC only where it can, otherwise the file is
marked `unsupported-file`. A known kind that cannot be decoded is `corrupt`. SVG is refused.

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

## PDF to images

The chosen pages, or all while none is chosen, one after another. JPEG quality 90. A page of more than
100 million pixels at the chosen resolution fails as `too-large` before it is drawn. Files are named
`<name>-page-<n>.jpg` and come with `<name>-images.zip` when there are several.

## Resize an image

The PDF engine is not loaded (`run.withoutEngine`). The picture is drawn on a canvas, in halves while
it is more than twice too large, and encoded by the browser, so nothing of the original file is left.

Up to 16 megapixels, each try is encoded at once: in Chromium, `toBlob` waits for an idle moment, or 1
to 7 seconds (D-077). With a limit, JPEG quality goes from 0.92 down to 0.45 first; only then pixels go too, which the
result says. That can also happen to an exact size in pixels. PNG has only pixels to give. If the limit
cannot be reached, the smallest version is offered and named as such. Kilobytes are 1,000 bytes.
