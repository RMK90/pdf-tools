# Drawing in "Edit PDF"

The tab "Draw" of `edit-pdf.md`, on staging. Code: `packages/ui/src/editor/draw/` and `packages/pdf-core/src/annotate/`. Proof: the tests
beside both, `apps/tool-frame/src/editor/turned-pages.test.ts`, the golden cases `annotate-*`, and `e2e/edit-pdf-draw.spec.ts`.

## What it does

- A pen, a line, an arrow, a box, an oval, a note, an image, a stamp and a QR code, on any page. "Select" moves and changes them.
- Four colours and three thicknesses. A box and an oval can be filled in four light colours, and have no fill at first.
- Stamps: Approved, Paid, Draft, the date of today, and an image of the visitor. The words are those of the language of the page.
- A file holds up to 500 of them, and a note up to 1,000 characters.

## It covers nothing up

A box over words looks as if they were gone, and they are not. So nothing here can be taken for `redact`:

- **A fill is never darker than a highlighter.** The four colours are in `FILLS`, and each is drawn with 40 in 100 (`FILL_OPACITY`). Black words
  below keep a contrast of 4.5 at least. A test holds that for every colour, in the interface and in the drawn page. In the file
  the opacity is also in `CA`, so that a program that draws the box again keeps it light. At 50 in 100 the darkest one failed then.
- **A line is 4 points thick at most.** Small letters of a text of 9 points are higher than that, so a line through a word leaves it readable. The
  engine refuses a thicker one.
- The options of a box say that it hides nothing, and the first question of the page does too. Both name `redact`.

An image or a stamp can cover words, as in `sign` and `add-text`. The first question names them.

## How it is saved

Each is an annotation of the PDF standard, over the page and not part of it: `Ink`, `Line` (an arrow has the ending `OpenArrow`),
`Square`, `Circle`, `Text` and `Stamp`. So other programs show them, and can move, change and remove them.

- **Each has a picture of its own** (`AP`), so that it looks alike everywhere. The screen and the file take the lines from the same place, `shapes.ts`.
- **Images and QR codes are stamps too.** Then there is one way for all of them, they can be moved in other programs like the rest, and the same picture on
  many pages is stored once. As a part of the page they could not be taken off again.
- **Nothing is saved that the visitor does not see:** no name, no date of the clock, no number that tells one file from another (`T`, `M`, `CreationDate`, `NM`). The words of a
  note are in `Contents`. A stamp or a code has none: Edge puts a yellow sign of its own on everything that has a text, also on a code. `inspect` counts all of them as comments, and "Remove" there takes them out.
- An image comes into the file as its colours alone, as in `sign`. The place where a photo was taken does not.
- The engine has functions of its own for annotations. They write the date, and work only while their page is open (D-249). `annotatePages` writes the entries itself,
  on the page that it has open, and closes that in `finally`.

Drawings on added pages go into the copy of their own file, with the numbers it has: `drawnIn` in `save.ts` (`edit-pdf-add-pages.md`).

`annotate` of the engine runs after `stamp` and before `turn` and `assemble` (`save.ts`), in the same copy. What lies on a deleted page is not written. The places
follow the page as those of texts do (`edit-pdf.md`, "Turned pages").

The saved page was looked at in the viewers of Chrome and Edge (S45). Both show everything as the tool does.

## Strokes

- A stroke that begins within 24 points of the last drawing, in the same colour and thickness, goes on with it. So a word is one thing to move. Each
  stroke is a step of its own for undo. Where a pixel shows more than a point, as on a phone, it is 24 pixels: with points alone, a word written there
  fell apart into its letters.
- The places are shares of the box of the drawing. Making it larger moves the lines apart, and they stay as thick as they were.
- Safari drags a selected drawing like a picture at the next stroke, which then ends. So the layer prevents what the browser does at `mousedown`, as the pad for signatures does.
- A second finger ends a stroke without a trace: it makes the pages larger.

## What can be pressed

- With a tool that draws, a layer lies over the page and all else is paper: also fields, and what was drawn before. Only what is chosen can be moved, which is what was drawn last.
- With "Select", or in another tab, a box without a fill, a line and a drawing are held by their lines, 20 pixels wide. What lies between can
  be pressed. So a text can go into a box.
- **While something draws, pulling draws, and selects no words, on every page** (`pulls` in `stage-view.ts`). With "Select", and with images, stamps and codes, words
  can be selected as in the other tabs (`edit-pdf-reader.md`, "Text").
- The mouse draws on a page that is not open with the first press, which opens it. A finger scrolls there, and a tap opens the page.
- The corner that resizes listens to `mousedown` too, which does nothing. Chrome gives the press of a finger to the nearest thing that is made for
  clicks. Without it that was the button beside the corner, and the thing was moved.
- On a phone the options are one line under the bar that names the tool, its colour and its line: the pen is chosen from the start, so the page is free before the first
  stroke. A tap on the line opens them, and a tap on a tool that draws closes them again. An image, a stamp and a code still need a press of their own in
  the options, which stay open for it. The arrow keys go through the tools without closing anything.
  The line stands there also while they are open, or the page would move under the first stroke.
- A browser adds the press of a mouse to every tap, a moment later. The buttons for a new note have come up below the page by then, and near the lower edge
  the press met them instead of the page: the note lost the keyboard. So a tap that draws gets no such press (`draw-layer.tsx`).
- The first stroke puts open options away too. To scroll the open page with one finger, choose "Select".
- Choosing a drawing from another tab opens this one with "Select", so that the next press does not draw.
- The pen needs a pointer. All else has "Add to the middle of the page" for the keyboard, then the arrows, plus, minus and Delete.
- To give a line another direction, draw it again. Its corner changes only how long it is.

## QR codes

`qr.ts`, our own code from the standard ISO/IEC 18004, without a dependency. It writes bytes in the sizes 1 to 10 with level M of repair.

- **Only `http`, `https` and `mailto`.** An address without them gets `https://` or `mailto:`. It is never fetched and never shortened, and the code shows below itself, in
  letters, exactly what it holds (`link.ts`).
- **213 bytes at most.** Longer ones would need smaller squares. No square gets smaller than 1.1 points (0.4 mm), so a code stops there when it is made smaller.
- Checked against published examples of the standard, and read again by `fixtures/qr-reader.ts`, which was written for the tests alone and shares nothing with it: from the squares, and from the picture of the saved page, turned
  as well.

## Speed

`pnpm bench:tools edit-pdf-drawn`: a box and a stamp on a page that moves. The memory of the engine for 200 MB is 728 MB.

Measured on 2027-01-01:

| Work in ms, alone on the computer | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 81 | 565 | 467 |
| Firefox | 83 | 652 | 796 |
| WebKit | 151 | 682 | 484 |
