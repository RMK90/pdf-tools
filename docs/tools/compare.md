# Two versions of a PDF

How `compare` works. Code: `packages/pdf-core/src/compare/`, `packages/ui/src/compare-view.tsx`. It needs the reading order of `docs/tools/pdf-to-text.md`.

## What happens

1. **Words** of both files, in reading order. They are compared without marks that nobody sees: tatweel, soft hyphens, signs for the direction.
2. **Pages** are paired. Pages with the same words are pairs. Between them, those that share the most words are, at least 30 %. What is left is paired by its place if both sides have as many pages, else it was put in or taken out. The order never changes.
3. **Differences in words** by the algorithm of Myers. Where a line that was put in begins or ends like its neighbours, the change is cut at the beginning of a line. Lines that only went over the edge of a page are no difference.
4. **Picture:** both pages at 72 dots per inch, in squares of 8 by 8 pixels. Words that changed or moved are left out, since the list has them already.
5. A page with less than 20 % of its words in common is one difference, "hardly a word in common". A page of another size says so, and has no picture part.

## Limits

The page of the tool names them.

- A page that was moved shows as taken out and put in, or as changed.
- Scans have no words, and two scans of a sheet differ everywhere.
- Lines, tables and pictures that moved down look different, although nobody touched them. A changed line height shows only there: words that moved do not count.
- Notes and form fields are compared as they look, not by their hidden values.
- At most 1,000 differences are listed, and the number of all is shown.
- Pages that differ in more than 2,000 words give up on the middle part and mark it as a whole.

## Choosing the files

- Two named places, "Older version" and "Newer version", each with its own button, its first page and its password. A button swaps them.
- Two files chosen or dropped at once fill both, in their order. One that is dropped goes to the place under it, else to the first empty one.
- A file can be the newer version before there is an older one.

## The view

- Two pages side by side. Below 40 rem one at a time, with a switch that follows the difference: words taken out are on the first page, new ones on the second.
- Marks go around the words. Before is dashed, after is solid, so that colour is not the only sign. The current one is filled lightly.
- Every box has a fixed height. The frame is as high for no difference as for a thousand, since its height is known to the page around it.

## Speed and memory

`pnpm bench:tools compare`, two files of the size named, on the development computer.

| | 2 x 100 MB | 2 x 2,000 pages | Longest stall |
| --- | --- | --- | --- |
| Chromium | 2.7 s | 10.3 s | 15 ms |
| Firefox | 4.2 s | 17.2 s | 10 ms |
| WebKit | 4.5 s | 24.1 s | 30 ms |

The engine needs 143 MB for two files of 200 MB. All within `SPECS.md` 5.3.
