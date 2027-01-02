# The home page with "Open a file"

Built in S47, on staging only. The public site has the home page it had.

## One switch

`NEW_SITE_WAITS` in `packages/tools/src/new-site.ts` holds back three things together: this home page, the tool "Edit PDF" and the page "How we test". Set it to `false`, and all three are in the next build of the public site. `hasNewHome(siteEnv)` asks it. `check-build.ts` refuses a public build that holds a sentence of them before that.

The older home page is `apps/web/src/components/PublicHome.astro`, and `e2e/public-home.spec.ts` tests it in the production build. Delete both after the switch.

## Who has the file

The card's zone is the tool frame, at `/<locale>/` of the tool origin. The page around it will carry ads and must never hold a file.

| Way in | How |
| --- | --- |
| Button | In the frame |
| Drop on the card | In the frame |
| Drop anywhere else | The page sees that a drag holds files, not which, and lays the frame over the whole window. So the file is let go in the frame. Until the frame listens, a drop does nothing |
| Paste | A paste goes to what has the focus. So the page gives the frame the focus when Ctrl or Cmd goes down, and gets it back when the key comes up. Not while somebody types, has chosen text, or goes through the page by keyboard: the focus must not wander then. In the card itself a paste always works |

The frame says `release` when it is done with the window or the focus. Safari never says that a drag left the window, and Firefox speaks up every 350 ms only, so a drag also ends after 700 ms of silence (`lent-drop.ts`).

`e2e/open-file.spec.ts` listens on the page for every event that could bring a file, and finds none.

## What is offered

`packages/tools/src/open-file.ts` has the table. A PDF with text opens in Edit PDF at once, and so does one that asks for its password, since the editor asks for it.

- **Scan or not:** up to six pages, spread from the first to the last, are asked for text. One page with text is enough for the editor. A scan is a file whose looked-at pages have none, and one of them is a picture over more than half the page.
- **A tool that loads a language first** (OCR, a scan to Word) starts without the file, because nothing is loaded while a file is open (D-191, D-201). The card says so before the choice.
- **A language without the tool,** such as Unzip in German, gets what is left: Create ZIP.
- A file without an ending is a PDF when it begins like one.

## What the page learns

Which tool opened, as with "Continue with" (D-129). The card has one height for every file and for none. What it says of a file stays in the frame, and the list scrolls inside it.

Everything that the editor needs is loaded when somebody reaches for the card: a pointer, a key, a drag. The page of the editor, which takes the place of the home page around the frame, is loaded as soon as the home page has nothing left to do. After the file is there, nothing is asked for.

## From the card to a tool

`show-page.ts` puts the page of the tool around the frame, which stays where it is: a frame that is moved loads again, and the file would be gone. So the frame is as deep in the home page as in `ToolPage.astro`, and a test compares the two.

## Search

`apps/web/src/lib/find.ts`. It knows the names, the search words and the pages for an exact need, in the language of the page. `size-in.ts` reads a size in a sentence, also with Arabic digits and units. A size with a page of its own leads there, and any other to the tool with the size filled in (`#size=350kb`, `init.size`).

## Figures

"Measured on public files" and the guide "How we test" say only what stands in our documents, and tests compare them: `packages/i18n/src/home/home.test.ts` and `apps/web/src/lib/guides.test.ts`.
