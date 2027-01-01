# Reading scans

How `ocr` works, for whoever changes it. It turns a scanned PDF, or pictures, into a PDF whose text can be searched and copied, and gives the text by itself. Public since S43.

It joins two engines that have documents of their own: `docs/tools/recognition.md` reads a page, and `docs/tools/text-layer.md` writes the words over it, unseen, and checks the copy (D-181).

| What | Where |
| --- | --- |
| The operation: which pages, what the result says | `apps/tool-frame/src/scan/read-scan.ts` |
| The languages of a page, and their sizes | `apps/tool-frame/src/scan/languages.ts` |
| What is seen | `packages/ui/src/scan.tsx`, with the contract in `scan-mode.ts` |
| Waiting, starting by itself, stopping | `apps/tool-frame/src/workspace.ts` (`beforeFile`, `startsItself`, `picturesToPdf`, `stop`) |
| Its sentences | `says` in `packages/i18n/src/content/<locale>/ocr.ts` |

## The language comes before the file

- **Once a file is open nothing is fetched, not even tried.** So everything that reading needs is loaded with the page: the binary, the worker, the language of the page.
- The panel above the file field names the language with its size. A second language is chosen there too, and is loaded at once. The panel is gone while there is a file, so it cannot be changed then.
- The sizes are written in `languageBytes`, since they are shown before anything is loaded. A test compares them with the files. Each language has one size, that of its file, on every page. Arabic alone also loads the French data, which reads its numbers and Latin words, and the panel says so with its size.
- For the same reason `ocr` is in no other tool's `next`: going on with a result would load a language while a document is held. Other tools name it under `related`, and that link opens the page anew.

**On a slow line** the panel says "Loading…". A file that is chosen before the language has arrived waits, unopened, and the tool says so. It starts by itself afterwards. A file of it that brings no byte for 15 seconds, or breaks off, is asked for once more by itself, as for every tool (`packages/pdf-core/src/load-file.ts`). Then the file stays and there is "Try again". If the engine is lost as well, one button asks for both.

## From the file to the result

1. Reading starts by itself. There is no button and no option.
2. `textOnPages` says which pages have text. Those stay as they are.
3. The others are read, several at a time. The bar counts pages.
4. The words are written over the pages, the copy is checked, and the text is put together: line by line, an empty line between pages, with the text of the pages that had some already.

Several pictures become one PDF first, with the code of `images-to-pdf` and its formats. Of a PDF chosen together with other files, only the first file is taken, and that is said.

**Stopping** keeps the pages that were read. The PDF has all its pages, the result names those that were not reached, and the button says so: "Stop and keep these pages". While no page is read yet the button is "Cancel", and then the file is still there, with a button to start again.

## What it says at the end

| Found | It says |
| --- | --- |
| Pages were read | How many can now be searched, and that names and numbers need a check |
| `unread` above `UNREAD_LIMIT` on a page | Its number, and that much of it may be missing |
| Pages with text of their own | Their numbers, and that they were left as they were |
| Pages without a word | Their numbers |
| Pages too full of specks to be read in a reasonable time (`recognition.md`, "Pages full of noise") | Their numbers, that they were left as they were, and that a cleaner scan may help |
| Every page has text | Nothing was read, and no copy |
| No word on any page | No copy, and that no text was found |
| The same, and Arabic was chosen for letters that look Latin, or another language for words that make no sense in it | That the pages may be in another language. A button leads back to the choice of it, which is only there without a file |
| The same, and the pages are read surer the other way up | That they lie on their side or head. It names the tool that turns them |
| The copy did not pass its check | No PDF. The text can still be copied and saved |

## Arabic numbers

A small reader of our own reads ٠ to ٩ since S40 (`docs/studies/arabic-digits.md`). On clean pages about one such number in four is still wrong or missing, on poor scans one in two. So one line in the panel says that they are often read wrong, whenever Arabic is chosen. It stands in one place, to be taken out easily: the component `ArabicDigits` in `scan.tsx`, and `says.digits` in the texts.

## Vowel marks

The words over the page have none, so that a search for «كتاب» finds «كِتَاب». Nobody types them into a search, and most of them are read wrong: on a made page with every mark, 26 of 40 words had the right letters, and 8 the right marks as well. The text to copy keeps them, as they were read (`asSearched` in `read-scan.ts`).

## Words it never uses

Accurate, perfect, exact, every language, and handwriting as something it reads. `promises` and `byHand` in `apps/web/src/lib/writing-rules.ts` hold them for every language, and `page-writing.test.ts` checks them. The first question on the page says what it cannot read.

## Only on its own page

`__SCANS__` in `apps/tool-frame/vite.config.ts` is true only for a build that has the tool. Without it the build holds neither the recogniser nor the data of the languages. In a build that has it, both are loaded by the page of this tool, and by `pdf-to-word` for whoever says that the file is a scan (`docs/tools/scan-to-word.md`).

## Tests

- `e2e/ocr.spec.ts`: the whole tool, with nothing fetched after the file. Helpers are in `e2e/scan-ui.ts`, scans in `fixtures/scans.ts`.
- `read-scan.test.ts`, `languages.test.ts` and `workspace.test.ts`. A refused check is tested there alone: no file is known that leads to it.
- Tests that go through all tools choose a file and wait for the main button. This tool has none, so they treat it apart: search for `'ocr'` in `e2e/`.
- `pnpm bench:tools ocr` measures one page and twelve, in every browser. "Open" is 0 there: opening is part of the work. In S40, alone on the computer, one page took 650 ms in Chromium, 638 in Firefox and 702 in WebKit, and twelve pages 2.3, 2.7 and 2.6 seconds. In S42 one page took 813, 820 and 888 ms, and twelve pages 2.7, 3.2 and 3.2 seconds. In S43 it was 791, 798 and 861 ms, and 2.6, 3.1 and 3.1 seconds. The longest stall was 41 ms.
