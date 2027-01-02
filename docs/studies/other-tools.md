# The other tools beside the new look

Found in S47 by going through every tool but the editor, on a desktop and a phone. What was a plain fault is mended; these sixteen points are larger than a mend, worst first. Nothing here is decided.

Pictures are on the owner's computer, in `spike-files/s47-ui/tools/` (before the mends) and `tools-parts/` (after them), all steps of a tool on one sheet in `sheets/<tool>-<width>.png` (Arabic: `ar/sheets/`).
"All" means every tool but the editor.

1. **All, on a phone: page and options are one long column.** `watermark/390-2-file.png`, `page-numbers/390-2-file-end.png`,
   `sheets/add-text-390.png`. Whoever changes the place, the size or the colour does not see what it does: the page is above
   the window by then. I would give the tools with a preview (`watermark`, `page-numbers`, `bates`, `header-footer`, `add-text`, `crop`,
   `images-to-pdf`, `pdf-to-images`) the layout of the editor on a phone: the page fills the window, the options come as a sheet of half
   the height over it (`Sheet` of `packages/ui/src/parts`), the main button stays at the bottom. One change in `Workspace`, then tool by tool.
2. **All, while it works: a heading, a hairline and "Cancel" at the top of an empty card.** `merge/390-6-working.png`,
   `merge/1280-6-working.png`. It looks as if the page had been lost. I would leave the stage in place, pale, with a card in its middle:
   what is being done, a bar of 8 px with the share beside it, "Cancel". Nothing jumps then when the result comes.
3. **All with a result at 1280: the download button hangs up to 400 px below its words** (`watermark/1280-7-result.png`). It belongs directly
   under them. Also missing: the size of the file in the button itself. Done in S47: one button stands out, "Change" and "Start
   over" are quiet, and on a phone "Continue with" is a list of rows of one width.
4. **On a phone, short content leaves the button in the middle of a white card.** `unlock/390-2-file.png`, `zip/390-2-file.png`,
   `scan-to-excel/390-2-file.png`, `repair/390-2-file.png`, `state-locked/390-2-file.png`. The card is as high as the window in every state,
   on purpose (the page around learns nothing). I would hold the button at the bottom edge always, where the thumb is and where it is
   in the other tools: below 48rem `.tool[data-fills]` as a flex column with `min-block-size: 100vh` less the padding of the frame, and
   `margin-block-start: auto` on `.start`. Small, but it touches the order and the height of every tool, so not a swap.
5. **The help on a phone speaks of keys.** `reorder/390-3-help.png`, `extract-pages/390-3-help.png`, `sign/390-3-help.png`, also `crop`,
   `split`, `delete-pages`, `add-text`, `crop-image`, `id-photo`. A finger needs: hold a page and pull, two fingers zoom, tap to
   choose. It needs a second text for touch in seven languages (`.tap`), or no "?" where there is no keyboard.
6. **pdf-to-word, pdf-to-excel: what is missing takes more room than what one came for.** `pdf-to-word/1280-2-file.png`,
   `pdf-to-excel/390-2-file.png`. Up to six entries with two buttons that lead away stand between the choice and the button. I would fold
   them to one line, "4 things won't be in the file", open only where a whole page would be lost. On a phone there is no
   page to see at all.
7. **watermark on a phone: the page is above the window when the image is chosen.** Done in S47: the field for the image comes below
   the choice, which stays where it was pressed, and its button speaks the language of the page. What is left is point 1.
8. **header-footer: a place with text is seen twice**, tiny and true in its box and large below it. `header-footer/1280-5-ready.png`.
   I would show the large words alone, in the box, with a fine line to the true place, or zoom the page to its edge while it is edited.
9. **The row of the file on a phone: "Change file" takes a third of it**, so a name of 15 letters is cut, and its size is not said.
   `state-long-name/390-2-file.png`. I would make the row itself the button: name and size, and a small "Change" at its end.
10. **redact: three rows of buttons below the page on a phone**, two of them off at first, and after the work two boxes twice as high as
    their text. `redact/390-2-file-end.png`, `redact/390-7-result.png`. S47 has put "Duplicate" and "Delete" on the box and the rows are two
    (done in S47). What is left: "Remove all boxes" in a menu, and the two tall boxes after the work.
11. **zip and unzip: a list and then nothing.** `zip/1280-7-result.png`: three lines and a button, 400 px apart. I would leave the list of
    what is in the ZIP in view as the result.
12. **crop-image: the chosen size leaves a gap of 60 px** kept for the hint and the two fields. `crop-image/390-2-file.png`.
13. **pdf-to-images: a small second preview of page 1** stands between the field for pages and the format. `pdf-to-images/1280-2-file.png`.
14. **compare: the heads of the two files** are four centred lines each, and the page below loses 180 px. `compare/1280-2-file.png`.
15. **The field for pages has no label in view on a phone**, only "1-3, 5, 8-". `delete-pages/390-2-file.png`, `extract-pages`, `rotate`.
16. **Numbers and their units can part at the end of a line** ("12" / "KB"): `id-photo/390-7-result.png`, `compress-image/390-7-result.png`.
    A space that does not break, in `formatBytes` and the texts with sizes; many tests compare these strings.
