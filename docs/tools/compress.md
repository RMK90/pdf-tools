# Compress and compress to size: what changes and what is kept

Code: `packages/pdf-core/src/compress/`. Proof: `packages/pdf-core/src/compress.test.ts`, the
`compress-*` cases of the golden suite, and the quality guard in `packages/golden/test/compress.test.ts`.
Why it works this way: `docs/spikes/S08-compress.md` and D-041.

## Presets

| Preset | Pictures brought down to | JPEG quality |
| --- | --- | --- |
| `light` | 220 dots per inch | 85 |
| `balanced` | 150 dots per inch | 75 |
| `strong` | 100 dots per inch | 60 |

The resolution of a picture is that of the largest place a page shows it. A picture is brought down
only when it has more than 1.25 times the preset's resolution, and never made larger. Options:
`grayscale` turns pictures grey (text and shapes keep their colours); `stripMetadata` removes the
document properties, the XMP metadata and private notes, which the result is searched for (`look-again.md`). A file
that does not get smaller still loses them, and the result says so.

## What changes

| Part | What happens |
| --- | --- |
| Pictures of 8 bits per sample in grey, RGB or CMYK, with or without an ICC profile | Scaled by MuPDF and stored as JPEG, keeping their colour space and profile. Kept as they were when the new data would not be smaller |
| Their soft masks | Kept. When only one picture uses it, brought to the new size of the picture, without loss |
| The file | Saved with unused objects removed, duplicates merged, streams compressed and objects packed in object streams. Page thumbnails removed |

## What is kept as it is

| Part | |
| --- | --- |
| Text and shapes | Never turned into pictures by a preset. Extracted text is identical |
| 1-bit pictures, stencil masks | With their own compression (CCITT, JBIG2, Flate) |
| Indexed, Lab, Separation and DeviceN pictures, colour-key masks | Exact colours that lossy compression would change |
| Bookmarks, links, comments, form fields, page labels, attachments | Everything merge keeps (`docs/tools/merge.md`). The golden snapshots match the input's |
| Encryption | A file that needed a password to open is saved with AES-256 and the same password, with no limits (D-043). A file that cannot be made smaller comes back exactly as it was, with its own protection. A file that opens without a password gives a result without one |

**No result is larger than the input.** When it would be, the input comes back unchanged, and the
tool says so.

The result shows the first page before and after, the sizes and the saving, in a space of the same
size whatever the outcome: the height of the frame must tell the shell nothing about the file.

## Compress to size

The target is typed in KB or MB, which count in thousands (D-042): 200 KB is 200,000 bytes. Pages
for 100, 200, 300 and 500 KB and 1, 2, 3, 5 and 10 MB start with their size set.

The ladder, from the largest result to the smallest:

1. Structure only, no picture changed.
2. 300 dpi at 90, 220 at 85, 200 at 80, 150 at 75, 120 at 70, 100 at 60, 85 at 50.
3. The floor: 72 dpi at 40.

The search tries the first and the last step, then halves the steps between, so it makes at most
five versions. Decoded pictures are kept between versions, up to 192 MB. The result is the largest
version at or below the target, and the same input and target give the same file.

**Memory.** The engine's own `loadImage` takes hold of a picture twice and gives back one of the two,
so `own-image.ts` gives back the other. Without it every picture of a file stayed in memory, once more
for each version. The survey holds 64 MB of pictures at a time, and looks at the pages again for the
next 64 MB. After each picture the engine's store is emptied, which keeps up to 256 MB that nobody
draws again. Together the engine takes 429 MB for a file of 200 MB, where it took 1,247 MB (S46).

**When the floor is above the target**, the tool reports the smallest size it reached and offers that
file. Only if the person then chooses the last resort, which is clearly labelled, does it turn every
page into one picture, from 150 dpi at 70 down to 50 dpi at 35, searched the same way. That loses
selectable text, links, bookmarks, comments and form fields.
