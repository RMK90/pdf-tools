# A tool that takes something out checks its own result

The rule (D-181): a tool that promises to remove something opens its finished file again and searches it, with code that shares nothing with the code that removed it, before it hands the file over. If anything is left there is no file, only the reason (`error.still-there`).

Why: "Remove everything" in `metadata` left the author in files of a kind that many programs write, and nobody saw it (D-180). A test only covers the files that somebody thought of. This covers the file of the person.

## How

- `packages/pdf-core/src/look-again/` reads a saved PDF by itself: objects, packed streams, encryption, earlier versions. It uses neither MuPDF nor `properties.ts` or `redact/hidden.ts`. `lookAgain(bytes, password, promised)` returns what is not as it was promised.
- `apps/tool-frame/src/checked.ts` is what a tool calls: `await checked(engine, file, { without: ['properties'] }, id)`. It throws `still-there`.
- For pictures, `apps/tool-frame/src/pictures/notes.ts` looks for the notes of a camera or an editor in the bytes.
- A file that this code cannot read counts as not checked, so there is no file either.
- What is not an entry of a file, such as words on a page, it cannot find. `redact` and `inspect` look for those themselves, in the opened result.

## Which tools, and what each promises

| Tool | Promise |
| --- | --- |
| `metadata` | Remove everything: no properties, XMP or private notes. Edit: exactly the four texts |
| `unlock` | No password |
| `redact` | Everything that its page says is always removed, besides its own check |
| `inspect` | What was ticked, besides its own check |
| `compress`, `compress-to-size` | No properties, when that option is on |
| `delete-pages`, `extract-pages`, `split` | No more pages than those kept, also none that nothing leads to, and no earlier version |
| `reorder`, `rotate` | The same, as pages can be deleted there too |
| `edit-pdf`, with a changed line | Its own check of the finished file: the new line stands there, and the old one no longer at its place. It promises no removal, and names where the old words still are: `edit-pdf-line.md` |
| `edit-pdf`, with "Remove hidden data" | What `inspect` promises, looked for in the file that is handed over, after it was made smaller or got a password: `edit-pdf-finish.md` |
| `edit-pdf`, with a mark of the file that was removed, moved or given other words | `marks`: no mark of its kind in its place, none with its words, and nothing said of it for screen readers: `edit-pdf-marks.md` |
| `images-to-pdf`, `resize-image`, `convert-image`, `compress-image`, `crop-image` | No camera data |
| `zip`, with its tick for hidden data | For each PDF what `inspect` promises, for each JPG, PNG and WebP no camera data. What cannot be done is named, and nothing is packed before the choice. Every ZIP is opened again besides, by a reader that shares no code with the writer. With hidden names, both ZIPs |

Not touched, because their pages promise no removal: `merge`, `protect`, `sign`, `add-text`, `edit-pdf` but for changed lines, marks of the file and hidden data, `fill-form`, `flatten`, `watermark`, `page-numbers`, `bates`, `header-footer`, `crop`, `pdf-to-images`, `pdf-to-text`, `compare`, `repair`, `repair-arabic`, `ocr`, `unzip`. `ocr` checks its copy all the same, by its own rules: `docs/tools/text-layer.md`.

## A new tool

If its page says that something is removed, call `checked` in its operation, add a sign to `SIGNS` if none fits, and test both ways: a file that still has it is refused, and ordinary files are not. On the 56 public files of S35 the check refused none.
