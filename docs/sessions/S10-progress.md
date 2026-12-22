# S10 progress

Read this first after a restart. One branch and one PR per batch, merged when CI is green, then
`pnpm deploy:staging` and the workflow "Live checks of staging".

| Batch | Branch | State |
| --- | --- | --- |
| A mobile performance | `s10a-mobile-perf` | built, in review |
| B images | `s10b-images` | built, in review |
| C protection | `s10c-protection` | built, in review |
| D signing and forms | `s10d-sign-forms` | |
| E text stamps | `s10e-stamps` | |
| F crop and properties | `s10f-crop-metadata` | |
| G links and leftovers | `s10g-links-perf` | |

## Tools done

| Tool | Pages in each language |
| --- | --- |
| `images-to-pdf` | itself, `jpg`, `png`, `webp` |
| `pdf-to-images` | itself, `jpg`, `png` |
| `resize-image` | itself, `20kb`, `50kb`, `100kb`, `200kb` |
| `protect` | itself |
| `unlock` | itself |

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

## Arabic texts to review

- `apps/tool-frame/src/diagnostics/text.ts`: all (new, never in production)
- `packages/i18n/src/content/images-to-pdf.ts`, `pdf-to-images.ts`, `resize-image.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `picture.pixels`, `picture.was`, `picture.is`, `picture.unreached`, `picture.scaled` (new)
- `packages/i18n/src/content/protect.ts`, `unlock.ts`: all (new)
- `packages/i18n/src/messages/ar.ts`: `newPassword.*` (7 keys), `unlock.*` (3 keys) (new)

## Next step

Merge C, deploy, start D.
