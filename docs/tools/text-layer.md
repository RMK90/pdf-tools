# The text layer

How recognised text is written over a scan, for whoever changes it. Code: `packages/pdf-core/src/text-layer/`. It takes a `RecognisedText` (`packages/reading/src/recognised.ts`) and gives a file in which the text can be searched and copied. The tool `ocr` uses it (`docs/tools/ocr.md`). The study behind it: `docs/studies/ocr.md`.

The page keeps its picture. Over it lie words that nobody sees (rendering mode 3), in a font whose signs are empty. There is no `ActualText` (D-085).

## How a word is written

1. **In the order in which it is seen**, from the left (`as-seen.ts`). Readers turn Arabic round themselves. The order follows the rules of Unicode for text in two directions (UAX #9) for the whole line, since the words beside a word decide how it is seen: the dot after "2014" stands on its left in an Arabic line.
2. **As wide as the word on the picture**, and never into the gap before the next one. Without a gap of a quarter of the height, `pdf-to-text` takes two words for one.
3. **With its space in the same piece**, also after the last word of a line. PDFium leaves out a piece with a single sign.
4. **One height for a line**: that of the line, but at most 1.2 times that of its middle word.
5. **Vowel marks have no width**, and stand before their letter once the word is turned. The tool `ocr` leaves them out before (`asSearched` in `read-scan.ts`): with them Firefox found 15 of 15 single words of a page and none of 12 pairs of words, without them all.
6. **The signs have a height, though they are empty:** each is one line there and back. PDFium leaves out all text without a height on a page turned by a quarter, and marks what is selected by it.
7. **Before the content of the page**, as a piece of its own. So it starts from a fresh drawing state, and the content of the page stays as it is, byte for byte.

A word whose place has signs of the page already, such as a page number that is text, is left out. So is a word far from the line it was counted to: it stands where its box is.

## Percent signs

In an Arabic line the sign of "12.5%" is seen on the left of the number: "%12.5". Written like that, a search for "12.5%" found it in few places. The readers want different things:

| Reader | Goes by | Wants |
| --- | --- | --- |
| `pdf-to-text` | the middle of each sign | The sign before the number |
| PDFium (Chrome) | where a piece of text begins, and inside it the order of the file | The number, then its sign |
| pdf.js (Firefox) | the order of the file, turned round where the last letter before is Arabic | The sign before the number after Arabic, else behind it |

`percent.ts` serves all three. Where Firefox turns it round, the sign comes first in the file, as a thin sign of its own that begins a hair after the number and has its middle before that of the first digit. The digits before the last are thin too, or PDFium puts a space between number and sign. Elsewhere the sign stands behind the number, without a width.

- Written as before: other signs, ranges, numbers of more than 8 signs, and ٠ to ٩ on a page that leans by more than 5 degrees. There PDFium still gives "٪١٢٫٥".
- `node scripts/spikes/text-layer/numbers.ts <folder>` tries 44 numbers with their signs in four places of a line. PDFium finds 90 of 176, pdf.js 145 and `pdf-to-text` 166. Before it was 72, 135 and 154. "12.5%", "7%" and "100%" are found everywhere, with both kinds of digits, also on pages that lean by 4 degrees or are turned by the file.

## A page that has text

`textOnPages` says it for each page, and `addTextLayer` keeps to it.

| Says | When | Gets a layer |
| --- | --- | --- |
| `none` | Not one sign | Yes |
| `few` | Pictures cover half of the page or more, it shows fewer than 100 signs, and fewer than 5 unseen ones | Yes |
| `layer` | 5 unseen signs or more, on such a scan or more than the seen ones: an earlier recognition | No |
| `text` | Everything else | No |

Signs count whether or not the file says which letters they are. Comments and form fields do not count. The limits come from the public files: pictures cover 69% or more of their scans.

A page without a layer keeps its objects as they were. The result names it: `hadText`, `hadLayer`, `withoutWords`.

## Slanted pages

Readers find lines by their height, and each fails in its own way when a line leans.

| Lean | How the words stand |
| --- | --- |
| The ends of the line are at most half its height off | The whole line level, at the height of its middle |
| Up to 2.5 degrees, in Arabic lines up to 5 | Each word level, on the slope |
| More | They lean as the print does |

What that costs: with a small lean a mark on a word at the end of a long line can lie up to half a line off. Beyond 5 degrees Firefox gives Arabic lines word by word from the wrong end.

## The check (D-181)

The saved file is opened again. There is no file, only a reason, unless all of this holds:

1. **`text`**: on every page with a new layer, each recognised word is there once, with its letters in the order in which they are seen, at its place, and nothing is left over. On pages of 20 words or more, `pdf-to-text` finds at least half of them. It finds 99% of those of the study; the rest is room for pages in disorder. `check-text.ts` shares no code with the writer.
2. **`look`**: these pages look the same, to the pixel, at the size of `withLooks`.
3. **`other`**: every other object of the file is the same, one by one, and so are the content and the resources of these pages but for the layer and its font (`check-file.ts`).

What saving writes in another way counts as the same: the order of entries, a list of one filter, and the unused bits at the end of a row in black and white pictures.

A signature goes, as in `inspect`, and `wasSigned` says so. The password stays.

## What readers find

`node scripts/spikes/text-layer/read.ts`, how to call it stands there. 26 pages of the study, recognised at 200 dots to an inch, against what was recognised. "Neighbours" are two words in a row.

| Text | Reader | Words | Numbers | Neighbours |
| --- | --- | --- | --- | --- |
| Arabic | PDFium (Chrome) | 99.6% | 96.4% | 98.4% |
| Arabic | pdf.js (Firefox) | 99.9% | 99.6% | 97.2% |
| Arabic | `pdf-to-text` | 99.3% | 100% | 98.6% |
| English, French | PDFium | 100% | 100% | 99.9% |
| English, French | pdf.js | 99.8% | 99.6% | 99.8% |
| English, French | `pdf-to-text` | 99.8% | 99.3% | 99.6% |

The line `افتتحت مكتبة Koha يوم 15/01/2014 وزارها 3,482 شخصا في عام 2014 وحده` comes out whole in all three, also on turned and cropped pages.

Known gaps, all in the readers:

- PDFium puts a dot or a comma beside a number at the wrong end in Arabic lines, and leaves "555-0142" as it is seen: "0142-555".
- pdf.js turns brackets round in Arabic lines, and puts some vowel marks on the wrong letter.
- `pdf-to-text` cuts letters beyond 16 bits, because the engine's walk through letters does. The file has them right.
- `pdf-to-text` splits long lines between about 1.5 and 5 degrees.

## Tried on public files

`node scripts/spikes/text-layer/public.ts <folder>` writes made up words over the pages without text of every public file. All 11 files that have such pages came out. A damaged file whose page is lost is refused, and stays as it was.

A layer adds about 1.5 KB a page, and its font about 1.5 KB. `node scripts/spikes/text-layer/time.ts` measures the time, alone on a quiet computer.

## Tests

`fixtures/text-layer.ts` makes scans of stripes, and words with their places. Golden cases: `text-layer-*`, that of percent signs is `text-layer-percent`. They read the file again as `pdf-to-text` does.
