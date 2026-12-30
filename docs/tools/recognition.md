# Text recognition

Reads the text of scanned pages in the browser. The tool `ocr` uses it (`docs/tools/ocr.md`), and a build without that tool holds nothing of it. The study that chose it: `docs/studies/ocr.md`. What it gives is `RecognisedText`, `packages/reading/src/recognised.ts`.

All of it is in `apps/tool-frame/src/recognise/`. A tool needs two calls:

```ts
const recogniser = await loadRecogniser(['ar', 'en']); // before a file is opened
const text = await recogniser.read(engine, document, { pages, signal, onPage });
```

## Nothing is fetched once a file is open

- `loadRecogniser` loads the binary, the worker and the data of the languages, and starts one reader. Every later reader starts from memory. So a visitor chooses the language before the file (way A, chosen by the owner).
- The first language is that of the page. A second one is the visitor's choice: it helps pages that hold it and makes others a little worse.
- All files come from the tool origin, with a hash in their name, under the policy as it is. They come from npm packages and are not in git.
- With Arabic alone the French data is loaded too, the smallest there is (0.7 MB). It reads numbers and Latin words, see below.
- `e2e/recognise.spec.ts` proves it with `expectNoNetwork`, on `recognise.html`. That page is built with the golden suite (`--mode golden`) and is in no other build. `e2e/ocr.spec.ts` proves it for the tool.

We use `tesseract.js-core`, not its wrapper `tesseract.js`: the wrapper loads from a CDN unless told otherwise, and passes on messages that can quote the page.

## How a page is read

1. It is drawn at 200 dpi, or fewer for a page larger than A2.
2. Tesseract finds the slope of the lines, and reads the page straightened. `slant` says how far it lay crooked, and boxes are those of the straight page: use `onPage` for the place on the sheet.
3. If more than a quarter of the print is outside of every word (`unread`), it is read again with its light made even. The reading that leaves out less is kept.
4. In Arabic pages, what may be a number is read again: ٠ to ٩ by a reader of our own, then Latin words and the other numbers by the French data. The order is that of `readAgain` in `read-page.ts`.
5. A page that lies on its side or its head comes back without lines and with `unread: 1`. The engine reads some of these, but the contract has no word for a quarter turn. A page that the file itself turns (`/Rotate`) is no problem.

`unread` above `UNREAD_LIMIT` means "this page could not be read well".

**A very short word alone on its line is left out** (seen in S41). The engine gives no line for «نقص.» as the last word of a paragraph, also on a clean page, while «المكتبة.», «انتهى.», «بعد ذلك.» and "2016." in the same place are read. The page `arabic-latin` of `fixtures/scans.ts` shows it. The share left out there is 0.018, far below the limit, so nobody is told. Not tried yet: reading the places again where print is left over, as one line each.

**The ü of Spanish** comes as ú, ii or ti, or without its dots, in words such as "antigüedad". `withSpanishDots` in `page.ts` puts it back where no Spanish word has the other letters. Counts for five languages: `docs/studies/five-languages.md`.

## Many pages

- Pages are drawn, read and forgotten one by one, one for each reader. Memory does not grow with the file.
- `poolSize` chooses how many readers there are: one on a phone, elsewhere half of the processors, at most six, fewer with little memory.
- Cancelling ends every worker at once. A reader that fails, dies or says nothing for two minutes is `engine-failure`. No message of the engine is passed on.

## Numbers

The Arabic data knows only ٠ and ١ of the digits ٠ to ٩, so a small reader of our own looks at whatever may be such a number (`digits.ts`). The study: `docs/studies/arabic-digits.md`.

- **About three of four are right on a clean page, and half on a poor scan.** It was one in twenty. **A tool must still tell people to check them.** The study proposes the words.
- `digit-strip.ts` makes a strip of 28 rows of the picture, `digit-net.ts` names the signs on it, and `digits.ts` says where to look and what to believe. What is not surely a number stays as the engine read it.
- `digit-weights.ts` is made by `node scripts/spikes/digits/train.mjs`, from pictures that the script draws with free fonts. Never edit it by hand. It is part of the worker, so nothing more is fetched: 0.09 MB, packed.
- A page mostly writes one kind of digits. Where that is 0 to 9, only a sure number of several digits is taken for one in ٠ to ٩.
- `confidence` of such a word is that of its least sure sign.

0 to 9 in Arabic lines lose digits, above all at the start of a number. So words that hold digits and no letters are read again by the French data, with digits and their signs only (`numbers.ts`). A second reading that only loses signs is not taken. Even so, about four of ten numbers in dense tables stay wrong.

## Latin words

The Arabic data knows no Latin letters. It makes digits of them, and is often sure: "Finance" became "17103028". So whatever holds a digit, and whatever the engine doubts, is read once more with the French data, now with its letters (`latin.ts`). Three witnesses decide: that reading, how sure each of the two is, and our reader of digits, which says for each sign whether it is a digit at all.

- A word is taken when the second reading has letters and nobody else sees the digits. Where nobody can say what stands there, the digits are taken out. **A number that the page does not hold is worse than a gap.**
- A number that both readers of digits see stays, also when the French data makes "so" of "50".
- A digit is narrow. What was read as one in ٠ to ٩ and has more ink than a digit can have is none (`WIDEST` in `digits.ts`).
- "12.5%" came out as "12.596". The sign is put back when the second reading has it.
- Old print draws a 1 like an I, so "II,2" is left as the 11,2 that it was.
- With a second language in Latin letters, that data does this work in place of the French.
- **English beside Arabic is no longer worth it for a few Latin words**: on the same pages it reads about as many of them, and turns other Arabic words and numbers into letters. It is for pages that hold two languages.

`node scripts/spikes/ocr/latin.mjs <folder>` counts it on 44 pages in 11 fonts, clean and as a poor scan, all with made-up text. **No Latin word becomes a number on the clean pages: it was nine of ten. On the poor ones about one in seventy still does**, mostly words of two or three letters such as "vs" and "ISO". Of words with letters and digits, such as "H1N1", 2% keep a wrong number on clean pages and 7% on poor ones.

It costs some numbers in 0 to 9 on very poor pages, where the print has letters in place of digits. On the pages of the study many more became right than were lost. On the made photos numbers were lost: 8.3% are missing where it was 2.1%, and 22.0 where it was 18.9.

## Commas

The Arabic data never says «،». It says ؛ or a full stop or ء or ",", so `commas.ts` asks our reader of digits, which knows the comma, and counts the parts of the sign: ؛ has two and «،» one. A comma inside of a number in 0 to 9 stays ",", and at the end of a word in an Arabic line ",", ";" and "?" become «،», «؛» and «؟» (`page.ts`). Many commas stay full stops, where the small picture says nothing for sure.

## Order

In an Arabic line "2030-2021" is what the eye sees of a range typed as "2021-2030". It is turned back to what was typed.

## Checking

| What | Command |
| --- | --- |
| Rules, and the engine on scans we made | `pnpm exec vitest run apps/tool-frame/src/recognise fixtures/recognised` |
| Right words and numbers, on the pages of the study. Needs the private folders, takes minutes | `node scripts/spikes/ocr/reader.mjs` |
| Right numbers in ٠ to ٩, on pages kept apart. Needs the private folders | `node scripts/spikes/digits/judge.mjs judge` |
| Latin words in Arabic pages, in 11 fonts. Needs free fonts, see the script | `node scripts/spikes/ocr/latin.mjs <folder> --fonts=<folder> --faults` |
| Read the real Arabic scans, and make the page where a person marks each line | `node scripts/spikes/ocr/real.mjs <folder of scans> <folder for ocr.html>` |
| Time of the reader of ٠ to ٩ on an emulated phone, alone on the computer. Needs the private folders | `node scripts/spikes/digits/time.mjs` |
| Time and memory, in about a minute, alone on the computer | `node scripts/bench/recognise.ts` |
| Record `fixtures/recognised/` again after a change of the reading | `node fixtures/recognised/make.ts`, then Prettier |

Counted again in S41, with Latin words and commas: 7.7, 10.7 and 19.9% of words missing on clean, poor and made photo pages. Before it was 9.4, 12.1 and 20.6%. References for the study's Arabic pages were read by a model. The owner checked them on 29 December 2026: six are right, three were written anew (S40) and **wait for a second look**. Real Arabic scans: `scripts/spikes/ocr/real-scans.txt` lists them, and the owner has a page to check what was read on them. Still missing: phone photos. The "photos" of the study are made by a script.
