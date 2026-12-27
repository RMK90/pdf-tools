# Photos for documents and forms

A mode of `crop-image`, since S32. It is on the pages `crop-image/id-photo`, `us-visa`, `dv-lottery` and
`photo-signature`, on staging only (`stagingOnly` of each page) until the planning chat has read their texts.
The tool `crop-image` itself is as it was. Names, searches and evidence: `docs/unseenkit-id-photo-pages.md`.

## The sizes

All of them are in `packages/tools/src/id-photos/data.ts`: the tool, the tables on the pages and the test of the
texts read that file. A country has documents, and a document is a row: kind, name, size, and where known the head,
the limits of the file and a notice. The first document of a country is the one that people search for most.

| Grade | What was read | On the pages |
| --- | --- | --- |
| A | The authority's own page or document, on the day in `read` | "The size the office asks for" |
| B | An official document, seen in search results or read by others | The same |
| C | A company that sells photos | "The size usually asked for", and a mark in the tables |

To raise a row: read the authority's page, then change `grade`, `source` and `read` together, and the size if it
differs. `data.test.ts` fails for a row without a grade or a source, and for a notice on a row of grade C. The texts
may state a figure only from a row of grade A or B (`apps/web/src/lib/id-photo-rules.ts`). A figure that is in no row,
such as a date, stands there with the page that says it.

Exam and job forms have no rows, since their sizes change with every notice. "From my form" takes the person's own numbers.

## How it works

- **One decision:** the country, already set to the first one of the page's language (`searchedIn` in `index.ts`), with
  its first document. The size buttons stand beside it. Limits, "From my form" and "It is a signature" are under
  "More options", except on the page for forms, which begins with them.
- **Lines** for the top of the head and the chin show where a row has a head. They are drawn at the middle of what the
  office allows, with 30% of the free room above. Nothing looks at the face, and the background stays.
- **A notice** stands above the picture where an office takes no photo made at home. The button works all the same: the
  photo is good for other things.
- **Pixels first.** The result is always a JPG with exactly the pixels of the document. Between two limits only the
  quality moves (`fitBetween`). A limit that cannot be reached is named, with the size that was.
- **Sizes in the tables** are links such as `#photo=US.visa`. The page sends the two ids to the frame, which looks them up
  and drops what it does not know (`docs/THREAT_MODEL.md`). The same address opens the page with that choice.

## The print sheet

An action on the result, not a tool of its own: it needs the photo that was just made and its millimetres, and would
otherwise ask for a file twice. `print-sheet-plan.ts` puts as many as fit on 10 x 15 cm or A4, 2 mm apart, on the paper
turned the way that holds more. The worker draws a JPG at 300 dpi, or writes a PDF with the photo in it once
(`sheet-pdf.ts`). Cut lines are around the photos, not on them. There is no sheet for a size in pixels or a signature.

Tests measure the placed photo: `e2e/id-photo.spec.ts` in the JPG, `sheet-pdf.test.ts` in the PDF.

## What it adds

Compressed, measured in S32. A public build has neither the mode nor its data (`__ID_PHOTO__`).

| Where | Bytes |
| --- | --- |
| Pages for ID photos: the mode | 4.3 KB |
| Pages for ID photos: sizes and words of one language | 4.4 to 5.0 KB |
| Every tool | 1.4 KB |
| The worker of the tools for pictures | 1.1 KB, nearly all of it for the print sheet |
