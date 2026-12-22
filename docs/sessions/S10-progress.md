# S10 progress

Read this first after a restart. One branch and one PR per batch, merged when CI is green, then
`pnpm deploy:staging` and the workflow "Live checks of staging".

| Batch | Branch | State |
| --- | --- | --- |
| A mobile performance | `s10a-mobile-perf` | merged (#13), on staging, live checks passed |
| B images | `s10b-images` | merged (#14) |
| C protection | `s10c-protection` | merged (#15) |
| D signing and forms | `s10d-sign-forms` | merged (#16) |
| E text stamps | `s10e-stamps` | merged (#17) |
| F crop and properties | `s10f-crop-metadata` | merged (#18) |
| G links and leftovers | `s10g-links-perf` | merged (#19) |

## Tools done

| Tool | Pages in each language |
| --- | --- |
| `images-to-pdf` | itself, `jpg`, `png`, `webp` |
| `pdf-to-images` | itself, `jpg`, `png` |
| `resize-image` | itself, `20kb`, `50kb`, `100kb`, `200kb` |
| `protect` | itself |
| `unlock` | itself |
| `sign` | itself |
| `fill-form` | itself |
| `flatten` | itself |
| `watermark` | itself |
| `page-numbers` | itself |
| `header-footer` | itself |
| `crop` | itself |
| `metadata` | itself |

## Tools dropped

None.

## Decisions

- A: the engine warms up on idle and visible, or on the first touch or key. Not ahead with Save-Data or 2G.
- A: assets with a fingerprint are immutable for a year on both origins.
- A: the texts of the measurements panel live with the panel, not in the catalogues, so that no production build carries them.
- B: images-to-pdf takes `image/*`, and the content of a file decides what it is. Naming HEIC in the field would stop iPhones from handing over JPG.
- B: a page "same as the picture" counts 96 pixels per inch.
- B: resize-image works without the PDF engine, so its pages never load it.
- B: with a limit, quality goes down to 0.45 before pixels go. An exact pixel size may then shrink, and the result says so.
- B: pdf-to-images works on all pages while none is chosen (a new kind of choice, `some`).
- C: the two expected-failure tests were already closed in S09 (D-043). Batch C adds the wider set of passwords.
- C: with limits, the owner password is random and thrown away, since the open password would otherwise lift them.
- C: passwords are prepared as the PDF standard asks (SASLprep), and tried both ways when opening.
- C: a file without protection comes back from unlock unchanged, with a message.
- D: text is laid out by MuPDF and written by our own code, with Vazirmatn and Noto Sans. See `docs/spikes/S10-text.md`. So typed signatures and forms take Arabic already.
- D: a character no font has is refused inside the frame. The page around the tool is not told.
- D: signatures stay in memory for the next file, and are gone when the page closes.
- D: filling in a form of both kinds takes the XFA part out, since it would show the old values.
- E: the preview and the saved file come from one plan.
- E: the total in "1 / N" is the last number used, so a cover that is left out is not counted.
- E: the date of headers follows the direction of the document: Arabic for right to left, English otherwise.
- F: what a tool takes out is dropped from the saved file. Before, the text of a flattened note stayed in it, unseen. Found in this session, never on staging.
- F: changing properties removes the XMP part of the file, since it would keep the old values.
- G: a split makes all parts in one call to the worker. Every call takes 16 ms in WebKit, which made 93 s for 2,000 parts. Now 6 s, with a budget of 15 s.
- G: a page for an exact need leads to its tool first, then to the related tools.
- G: placing a signature no longer takes the focus from a field that people went on to. What they typed there was lost, and a signed file could carry the suggested date. Found by a run on `main` that failed once; on staging from D to F.
- The decisions worth keeping are D-049 to D-060.

## Arabic texts to review

- `apps/tool-frame/src/diagnostics/text.ts`: all (new, never in production)
- `packages/i18n/src/content/images-to-pdf.ts`, `pdf-to-images.ts`, `resize-image.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `picture.pixels`, `picture.was`, `picture.is`, `picture.unreached`, `picture.scaled` (new)
- `packages/i18n/src/content/protect.ts`, `unlock.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `newPassword.*` (7 keys), `unlock.*` (3 keys) (new)
- `packages/i18n/src/content/sign.ts`, `fill-form.ts`, `flatten.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `stage.*` (7 keys), `sign.*` (29 keys), `colour.*` (3 keys), `form.*` (4 keys), `error.unsupported-text` (new)
- `packages/i18n/src/content/watermark.ts`, `page-numbers.ts`, `header-footer.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `stamp.*` (5 keys) (new)
- `packages/i18n/src/content/crop.ts`, `metadata.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `crop.*` (3 keys), `properties.*` (4 keys) (new)
- `packages/i18n/src/messages/ar.ts`: `group.*` (6 keys), `tool.related` (new)

## Next step

None. All seven batches are on `main`. The report of the session has the results of the last deployment.
