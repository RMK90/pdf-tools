# The parts

What the editor, the home page and, in time, every tool are made of (S47). The code is in
`packages/ui/src/parts/`, the colours and sizes are in `packages/ui/src/tokens.css`. Every part in every
state, on every ground, in both directions and in light and dark: `/en/parts/` on staging and in a local
build. That page is not in the public build (`scripts/deploy/check-build.ts` refuses it), not in the
sitemap, says `noindex`, and nothing links to it.

```
import '@pdf-tools/ui/parts.css';
import { Button, Sheet } from '@pdf-tools/ui/parts';
```

A tool that does not import them loads nothing of them. That is why they have icons of their own in
`icon.tsx`, and do not use those of `packages/ui/src/icon.tsx`.

## Which one

| To do this                                | Part                        | Not                                          |
| ----------------------------------------- | --------------------------- | -------------------------------------------- |
| The one main step of a view               | `Button kind="primary"`     | Two of them in one view                      |
| Another step                              | `Button`, or `kind="plain"` |                                              |
| Something that is lost by it              | `Button kind="danger"`      | For "Delete" in a bar, which undo takes back |
| A step with choices of its own            | `SplitButton`               | For two steps that have nothing in common    |
| A step that its picture says alone        | `IconButton`                | Where there is room for the word             |
| One of two to four                        | `SegmentedChoice`           | More than four: `MenuButton`                 |
| One of a few colours                      | `ColourDots`                |                                              |
| On or off                                 | `CheckRow`                  | For a step that happens at once: a button    |
| Text, a password, a link                  | `Field`                     |                                              |
| A number, a page, a size                  | `NumberField`               |                                              |
| A list of steps                           | `MenuButton`, `Menu`        | For choices that stay open: `Drop`           |
| Make something on a phone                 | `Sheet`                     | For what has to be placed on the page        |
| The same on a wide window                 | `Drop`                      |                                              |
| One or the other, by the window           | `DropOrSheet`               |                                              |
| Ask before something is lost              | `Question`                  | For what undo can take back                  |
| Say one thing once                        | `Hint`                      | For a fault: `Banner`                        |
| Something about the file that stays       | `Banner`                    |                                              |
| What can be done with the chosen thing    | `FloatingBar`               | For the options of a tool: `OptionsBar`      |
| Resize it                                 | `CornerHandles`             |                                              |
| Beside the pages, on a wide window        | `Panel`                     | On a phone: `Sheet`                          |
| The bars                                  | `AppBar`, `ToolBar`, `OptionsBar`, `BottomBar` |                           |
| Where one is, or how many there are       | `CountChip`                 |                                              |

## What holds for all

- **No text inside.** Every word comes in as a prop, from the messages of its language. An `IconButton` cannot be
  made without a `label`.
- **What it lies on.** `data-ground` on the element around it, `light`, `night` or `floating`, sets the colours of
  all parts in it. The bars do that themselves. `on` is for a single part. `light` follows the colour scheme; the
  two others are dark in every scheme.
- **Off is `aria-disabled`.** A button that is off keeps its place for Tab and keeps the focus, so that a keyboard
  is not thrown back to the start of the page when "Next page" reaches the last one. Fields and choices are really
  disabled.
- **44 by 44 px to press**, also where less is seen: a button with `isSlim` is 40 px high and a chip 30, and the rest
  is room around them. So leave 4 px between two slim ones.
- **Names for tests**: `data-*` and `aria-*` go onto the control itself.
- **The focus** is a line of 3 px, outside of a button and inside of what touches its neighbours.

## Notes on single ones

- `NumberField` gives a new number with Enter, with the arrows, and when it is left, and never one outside of its
  limits. What is no number goes back to what was there.
- `Menu`, `Drop`, `Sheet` and `Question` lie in one stack: Escape and a press beside it close only the one on top.
  The focus goes back to where it came from. `Question` is closed by an answer or by Escape alone.
- `Sheet` is 70% of the window at most, and its content scrolls while the button in `foot` stays. It closes when its
  head is pulled down by a quarter of its height, or thrown. `--sheet-floor` on an element around it keeps a bar below
  it in view.
- **The keyboard of a phone.** In a page of its own a sheet finds out how high it is. In a frame a browser does not
  tell, so the page around it has to, and the frame sets `--keyboard` on its root element.
- `Hint` shows each `of` once in a visit. Leave the part in place and change `of`: a screen reader reads only what
  changes inside of an element that it knows. `isEachTime` is for answers such as "3 pages deleted".
- `FloatingBar` belongs into what scrolls, beside the pages and not inside one. `at` says where the thing is now. It
  is asked again after every sign that something could have moved, until eight pictures in a row show no change, and
  then no more. Give it `isHidden` while the thing is moved. What has no room goes into "More" from the end, and
  `isKept` never goes. `isUnderMore` is always there, for what few people need.
- `CornerHandles` tells of the press alone. Take the pointer on a layer that stays (`setPointerCapture`), and compute
  the box with `dragBox` (`packages/ui/src/box-drag.ts`). Left is left in Arabic too, as the page is. Below about 44 px
  of height the knobs at the sides touch those in the corners, so leave out `kind="sides"` there.
- `ToolBar` folds tools into "More" from the end, and the one in use never.
- An `OptionsBar` lies over the page, and does not push it. `kind="strip"` is the one of a phone; what has no room is
  pulled along, and `end` ("Done") stays.

## Colours and sizes

Every pair of colours has its line in `scripts/design/tokens.test.ts`: 4.5 to 1 for text, 3 to 1 for icons, edges of
controls and the focus. Some names stand beside an older one with nearly the same meaning, such as
`--radius-control` (8 px) beside `--radius-small` (6 px). The older ones are what the public tools have today.

What moves does so for `--motion-slide`, 180 ms, and only by `opacity` and `translate`. With
`prefers-reduced-motion` it is 0. What lies over what is `--layer-*`; no other `z-index` is needed.

## Icons

By the rules of `icons.md`. Those that point along the line of text turn round in Arabic, and so does the question
mark, which Arabic writes the other way. `e2e/parts.spec.ts` fails when two are alike by 0.80 or more.

## To see and to test

```
pnpm build
node scripts/design/parts.ts --out=<folder> [--only=Together,Fields] [--wide=1280]
```

It takes a picture of every section and of everything that opens, on a phone and a wide window, in both directions and
colour schemes. A new part, or a new state, goes into `packages/ui/src/parts/workshop/` first.

`e2e/screen-measures.ts` measures any screen, in the frame too: `expectTargets`, `expectTextSizes`, `expectContrast`,
`expectInsideWindow`, `expectNothingMoves`, `expectPageHeight`, `expectOneUndo`. Each names what is wrong.
`e2e/fingers.ts` has `pinch`, `dragTouch`, `longPress` and `doubleTap`. In Chromium these are touches of the browser. In
Firefox and WebKit they are events made in the page, so nothing scrolls by itself there, and `touch-action` is not tried.
