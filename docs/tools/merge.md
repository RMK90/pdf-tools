# Merge: what is kept and how

Code: `packages/pdf-core/src/merge/`. Proof: `packages/pdf-core/src/merge.test.ts` and the merge cases
of the golden suite.

Merging is the simplest case of assembling a document from a list of pages: every page of every file,
in order. The tools for pages use the same code; what they add is in `docs/tools/pages.md`.

| Structure | What happens |
| --- | --- |
| Pages | Content, all boxes, rotation, tab order. Fonts and images shared within a file are stored once |
| Bookmarks | Always kept: the lists of the files one after the other (D-040). Colour, style and open or closed state are kept. The engine can also nest them under one entry per file (`nest`) or leave them out (`none`); the golden cases cover both, but the tool does not offer them |
| Links | Links inside a file lead to the copied page. A link whose target does not exist in its own file is left without a target, so it can never lead into another file |
| Named destinations | Kept, also those of old files. Renamed when two files use the same name |
| Annotations | Kept, with replies and pop-ups |
| Form fields | Kept with values and appearance. Renamed when two files use the same name |
| Page labels | Each file keeps its own. A file without labels counts from 1 if any other file has labels |
| Metadata | None. Titles and authors describe the sources and may say more than people expect |

## Names that collide

Fields with the same full name are one field to a PDF reader, so they would share one value.

1. The first file to use a name keeps it.
2. In later files it becomes `name_2`, `name_3` and so on: the lowest number whose name is used by no file in the merge and was not given out before.
3. Only the outermost part changes: `address.city` becomes `address_2.city`.

Named destinations follow the same rule. The result depends only on the files and their order.

## Not kept

- **Validity of signatures.** A signature vouches for the exact bytes of its file. The field stays, empty.
- **Attachments** of the document, **scripts** of the document, and XFA forms. A script that looks up a renamed field by name does not find it.
- **Tags for screen readers** (the structure tree). The merged file is less accessible than a tagged source.
- **Layer settings.** Layers stay, but one that was hidden by default may show.

## Protected files

A file that needs a password to open is opened with the password the user gives. A file that opens
without one is merged as it is, whatever limits its author set on printing, copying or changing
(D-030). The result carries no password and no limits, even when a file needed one: the files of
several people may meet in one merge (D-043).
