# Photos for documents and forms

A mode of `crop-image`, since S32. It is on the pages `crop-image/id-photo`, `us-visa`, `dv-lottery` and
`photo-signature`, public since S33. The tool `crop-image` itself is as it was. Names, searches and evidence: `docs/unseenkit-id-photo-pages.md`.

## The sizes

All of them are in `packages/tools/src/id-photos/data.ts`: the tool, the tables on the page of sizes and the test of
the texts read that file. A country has documents, and a document is a row: kind, name, size, and where known the head,
the limits of the file and a notice. The first document of a country is the one that people search for most.

| Grade | What was read | In the tool | In the tables |
| --- | --- | --- | --- |
| A | The authority's own page or document, on the day in `read` | "The size the office asks for" | No mark |
| B | An official document, seen in search results or read by others | The same | † |
| C | A company that sells photos | "The size usually asked for" | * |

**A document stands once in its country.** Other sizes that offices ask for are its `alternates`: buttons under the
document in the tool, and joined by "or" in the tables. Only a row of grade C has them, since a rule leaves no others. An
upload is a document of its own, with the way in its name. `data.test.ts` fails for two documents of one name, in any
language, and for a size that stands twice.

**A yearly look:** `pnpm photos:stale` names the rows of grade A and B that were read more than twelve months ago. The
weekly run shows them as warnings, and never fails for them. `headSource` says where the size of a head was read, when
that was another page or another grade.

To raise a row: read the authority's page, then change `grade`, `source` and `read` together, and the size if it
differs. `data.test.ts` fails for a row without a grade or a source, and for a notice on a row of grade C. The texts
may state a figure only from a row of grade A or B (`apps/web/src/lib/id-photo-rules.ts`). A figure that is in no row,
such as a date, stands there with the page that says it.

Exam and job forms have no rows, since their sizes change with every notice. "From my form" takes the person's own numbers.

## How it works

- **One decision:** the country, already set to the first one of the page's language (`searchedIn` in `index.ts`), with
  its first document. The size buttons stand beside it. Limits, "From my form" and "This is a signature" are under
  "More options", except on the page for forms, which begins with them.
- **Lines** for the top of the head and the chin show where a row has a head. They are drawn at the middle of what the
  office allows, with 30% of the free room above. Nothing looks at the face, and the background stays.
- **A notice** stands above the picture where an office takes no photo made at home. The button works all the same: the
  photo is good for other things.
- **Pixels first.** The result is always a JPG with exactly the pixels of the document. Between two limits only the
  quality moves (`fitBetween`). A limit that cannot be reached is named, with the size that was.
- **The tables** have a page of their own in each language, `crop-image/photo-sizes` (D-172). It is no page of a tool: the
  variant `id-photo` names it in `tables`, and it is there wherever that one is. "Sizes by country" beside the tool opens
  it in a new tab. Its links end in `#photo=US.visa`. The page of the tool sends the two ids to the frame, which looks
  them up and drops what it does not know (`docs/THREAT_MODEL.md`).
- **On that page** the first paragraph answers the main search of its language, and four or five questions follow the
  tables, all from the data. A size of grade A or B links to its source with the day it was read. Each country has an id
  (`#us`), for the links at the top and from elsewhere. `photo-filter.ts` hides rows while someone types; without scripts
  there is no field, and every row shows.
- **How many countries:** the texts say `{countries}`, and the number comes from the list.

## The print sheet

An action on the result, not a tool of its own: it needs the photo that was just made and its millimetres, and would
otherwise ask for a file twice. `print-sheet-plan.ts` puts as many as fit on 4 x 6 inches, 10 x 15 cm or A4, on the paper
turned the way that holds more. They are 2 mm apart, and touch, with one line between them, only where the gap would cost
a row or a column. Six photos of 2 x 2 inches so fill a print of 4 x 6 inches to its edge, which needs a print without
borders. That paper comes first for a size in inches, the United States and the US visa. The worker draws a JPG at 300 dpi, or writes a PDF with the photo in it once
(`sheet-pdf.ts`). Cut lines are around the photos, not on them. There is no sheet for a size in pixels or a signature.

Tests measure the placed photo: `e2e/id-photo.spec.ts` in the JPG, `sheet-pdf.test.ts` in the PDF.

## What it adds

Compressed, measured in S32. Only its own pages load the mode and its data.

| Where | Bytes |
| --- | --- |
| Pages for ID photos: the mode | 4.3 KB |
| Pages for ID photos: sizes and words of one language | 4.4 to 5.0 KB |
| Every tool | 1.4 KB |
| The worker of the tools for pictures | 1.1 KB, nearly all of it for the print sheet |
