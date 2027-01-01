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
3. Large print is made smaller first, so that a line is about 48 dots high. A picture by itself becomes a page at 96 dots to an inch, so it is drawn twice as large as it was scanned, and the engine reads such letters worse.
4. The engine is asked where the lines are before it reads any. A page of one column is read as one, see "One column or several".
5. If more than a quarter of the print is outside of every word (`unread`), it is read again with its light made even. The reading that leaves out less is kept. Pale print comes first, see "Pale print".
6. In Arabic pages, what may be a number is read again: ٠ to ٩ by a reader of our own, then Latin words and the other numbers by the French data. The order is that of `readAgain` in `read-page.ts`.
7. A page that lies on its side or its head comes back without lines and with `unread: 1`. The engine reads some of these, but the contract has no word for a quarter turn. A page that the file itself turns (`/Rotate`) is no problem.

`isHardToRead` in `packages/reading` means "much of this page may be missing or wrong": much print is left out, or the engine was unsure of the words.

### Pale print

Pale grey ink on grey paper with noise gave a page without a single line, and `unread` said 0: whatever looks for ink takes only what is darker than 140 for it. So `darkened` in `picture.ts` looks how dark the ink of the page with even light is, in squares of a twelfth of an inch, and how rough its paper is. If the ink is paler than 140, it becomes dark and the paper white, and noise is smoothed first. Everything after that looks at this picture, and the page is read from it as soon as 6% of its print is outside of every word.

- A page with dark ink is left exactly as it was. That is every page of the scans and books that we have, and every page of the study made worse as a poor scan: their ink is at 135 at most.
- Where ink stands out of the noise by less than twelve times its strength nothing is done: the engine takes the noise for letters, and one page took minutes. What happens to such a page now: "Pages full of noise".

Words missing in per cent, before and after (`scripts/spikes/ocr/pale.mjs`: nine made pages and seven pages of books, whose ink was made paler):

| Ink on paper | Made pages | Books |
| --- | --- | --- |
| 150 on 232, noise | 35.9, 3.5 | 36.4, 36.1 |
| 170 on 232, noise | 81.8, 3.7 | 46.0, 35.1 |
| 190 on 232, noise | 100, 2.5 | 100, 33.7 |
| 205 on 232, noise | 100, 2.0 | 100, 50.5 |
| 215 on 232, noise | 100, 10.8 | 100, 100 |
| 190 on 255, clean | 3.9, 3.7 | 39.2, 29.4 |

Of the 224 pictures behind these numbers nine lose a word or two, all of three books of which a quarter was missing before, and no other loses any. At 215 no word of the books is found, and the tool names such pages as pages without words.

### Lines of stray marks

Between lines with every vowel mark the engine finds lines that are none, made of the marks: "و ع ع و ءِ". `strays.ts` leaves out a line that lies within a whole Arabic line for half of its height at least, stands far closer to it than lines of the page do, has fewer than half as many letters, and is unsure. A note number that was read surely, such as (٦), goes to the place in the line where it stands. It says nothing for the marks beside it, so the doubt is counted without it: a surely read (١) had kept a whole line of marks on one page until S44. A page number, a heading of one word or the last word of a paragraph has room of its own and stays.

On the seven books ten lines go, all on one page, and nine when that page comes as a picture. On the 13 scans none goes, and on 71 other pages of the same files six: the edges of an emblem, a logo and leader dots.

### One column or several

The engine finds blocks by itself (its mode 3). On pages of books that costs lines and dots of letters, and it takes each half of a verse for a column. As one block (mode 6) it reads them better, but it mixes columns and tables. So `layout.ts` looks at the lines that were found: nothing side by side but pairs of equal halves between whole lines, no upright rule, no list of short lines. Then the page is one column.

Both ways cut a few lines wrong, and what they cut alike they read alike. So the lines that one way cuts and the other does not are read once more, each by itself, and the surer reading stays (`two-layouts.ts`). So are the eight lines at most that the engine doubts most. A second reading must hold every number that the first was sure of. There is no second reading of a whole page for that.

A line of one short word, such as «نقص.» at the end of a paragraph, is found by neither. Asked for scattered text the engine finds it. What it finds then counts only where a line of the page could go on, at most six on a page.

### Whether a page is read at all

A page on its head gives words too, all of them nonsense, and the engine is unsure of them. It is as unsure of a page with every vowel mark, which is why such pages gave "No text was found" until S42. So where it is unsure, `upright.ts` reads a small square from the middle of the text twice, as it is and on its head. An Arabic page is read if the engine is clearly surer of the square as it is. Every other unsure page is given up, and `nothing` in the contract says why: `turned` if it is surer of the square on its head, `other-letters` if the French data reads Latin words there. It is missing where neither shows. A page without a single word is tried on its two sides as well.

**The ü of Spanish** comes as ú, ii or ti, or without its dots, in words such as "antigüedad". `withSpanishDots` in `page.ts` puts it back where no Spanish word has the other letters. Counts for five languages: `docs/studies/five-languages.md`.

## Many pages

- Pages are drawn, read and forgotten one by one, one for each reader. Memory does not grow with the file.
- `poolSize` chooses how many readers there are: one on a phone, elsewhere half of the processors, at most six, fewer with little memory.
- Every reader compiles the engine for itself. They shared one compiled engine until S46, and Safari's engine then lost the whole page now and then when a job was cancelled and started again: in 14 of 88 runs with six readers and the old ones still at work, and in none of 120 without sharing. `e2e/ocr.spec.ts` had been unsteady for that.
- Cancelling ends every worker at once. A reader that fails, or does not get ready within two minutes, is `engine-failure`. No message of the engine is passed on.

### Pages full of noise

Until S46 one noisy page could hold the tool for half an hour: among specks Tesseract looks for words, and the time for that grows without an end, before it reads anything and without a word of progress. So the specks are counted before (`pieces.ts`: pieces of ink that do not touch, in the picture as it is and in the one with even light), on every page.

| Pieces | What happens |
| --- | --- |
| Up to 60,000 | As always |
| More | The cleaner of the two pictures is read first, and mostly that is enough. No scattered words are looked for |
| More than 250,000 in both pictures | The engine does not get the page. `nothing` is `given-up` |

- **How far normal pages are from that:** on 637 pages of public files half have 2,600 pieces or fewer, 99% at most 8,900, and the most is 16,000. Made poor as a bad scan, 27 of the same 637 pages have more than 60,000 in one picture, and none more than 186,000 in both. So none of these pages is given up.
- **What it changes:** these 27 pages give the same words as before. Four of them had taken from two and a half minutes to half an hour and now take 7 to 11 seconds of the processor.
- **The clock is the last resort.** A page may take 30 times as long as the page in the middle of those read before on this device, at least two minutes and at most ten, and ten while none is done (`mostTime` in `pool.ts`). It is counted in looks of ten seconds, so a phone that was put away loses nothing. A reader that says nothing for two minutes ends its page too, and no longer the whole work.
- **A page that is given up** stays in the file as it was. Its reader is gone with it, and a new one starts from the files in memory, without a request. The result names the page by itself, not among those that were hard to read, and says what may help.
- Measure again with `node scripts/spikes/ocr/noisy-pages.ts` after a change of the limits.

## Numbers

The Arabic data knows only ٠ and ١ of the digits ٠ to ٩, so a small reader of our own looks at whatever may be such a number (`digits.ts`). The study: `docs/studies/arabic-digits.md`.

- **About three of four are right on a clean page, and half on a poor scan.** It was one in twenty. **A tool must still tell people to check them.** The study proposes the words.
- `digit-strip.ts` makes a strip of 28 rows of the picture, `digit-net.ts` names the signs on it, and `digits.ts` says where to look and what to believe. What is not surely a number stays as the engine read it.
- `digit-weights.ts` is made by `node scripts/spikes/digits/train.mjs`, from pictures that the script draws with free fonts. Never edit it by hand. It is part of the worker, so nothing more is fetched: 0.09 MB, packed.
- A page mostly writes one kind of digits. Where that is 0 to 9, only a sure number of several digits is taken for one in ٠ to ٩.
- `confidence` of such a word is that of its least sure sign.
- Old print draws the head of a ٦ as large as that of a ٩, but open. Where the reader wavers between them, a head that is not closed in by ink is a ٦ (`hasLoop`).
- Two years without a dash between them, "19931992", are a range whose dash is faint, if the first is one to nine years later.
- `one-kind.ts` settles the page at the end: a single number in the other kind was misread, and gets the digits of the page. Not beside a Latin word, as in "ISO 9001", nor where several digits were read surely. On a page in 0 to 9, ٠ alone was a dot and ١ alone a stroke, and both go. A page that prints both kinds keeps both.

0 to 9 in Arabic lines lose digits, above all at the start of a number. So words that hold digits and no letters are read again by the French data, with digits and their signs only (`numbers.ts`). A second reading that only loses signs is not taken, but a point between the same digits is: "368" was 36.8. Numbers that both readings agree on tell how wide a digit of the page is (`isBetter`):

- A number far wider than its digits has lost some, as "5" for "4.4375". If the second reading does not find them, the word is left out.
- A second reading with more digits, which fit the width, is believed sooner. So is one with a digit less, if that digit is inside of the number.

A word that ends in a colon is not judged by its width, since the colon stands apart: "المادة 2 :".

Even so, of the 627 numbers on the 13 scans 480 come out right, and 67 come out that are not on the page.

## Latin words

The Arabic data knows no Latin letters. It makes digits of them, and is often sure: "Finance" became "17103028". So whatever holds a digit, and whatever the engine doubts, is read once more with the French data, now with its letters (`latin.ts`). At the end `scraps.ts` takes out what is left of meaningless letters: "La", "des", "re". Latin letters stay where a long word, capitals, digits beside them or other Latin words speak for them. A gap says more than a wrong word. Who chose a second language keeps them all.

Before that, three witnesses decide: that reading, how sure each of the two is, and our reader of digits, which says for each sign whether it is a digit at all.

- A word is taken when the second reading has letters and nobody else sees the digits. Where nobody can say what stands there, the digits are taken out. **A number that the page does not hold is worse than a gap.**
- A number that both readers of digits see stays, also when the French data makes "so" of "50".
- A digit is narrow. What was read as one in ٠ to ٩ and has more ink than a digit can have is none (`WIDEST` in `digits.ts`).
- "12.5%" came out as "12.596". The sign is put back when the second reading has it.
- Old print draws a 1 like an I, so "II,2" is left as the 11,2 that it was, and "II" on a page in 0 to 9 is 11.
- With a second language in Latin letters, that data does this work in place of the French.
- **English beside Arabic is no longer worth it for a few Latin words**: on the same pages it reads about as many of them, and turns other Arabic words and numbers into letters. It is for pages that hold two languages.

`node scripts/spikes/ocr/latin.mjs <folder>` counts it on 44 pages in 11 fonts, clean and as a poor scan, all with made-up text. **No Latin word becomes a number on the clean pages: it was nine of ten. On the poor ones about one in seventy still does**, mostly words of two or three letters such as "vs" and "ISO". Of words with letters and digits, such as "H1N1", 3% keep a wrong number on clean pages and 6% on poor ones. Taking out meaningless letters cost 12 right words of 1,546 on these pages. In return no such word is left on the seven books and on 12 of the 13 scans. The one with 14 words has them in its letterhead, and most are real.

It costs some numbers in 0 to 9 on very poor pages, where the print has letters in place of digits. On the pages of the study many more became right than were lost. On the made photos numbers were lost: 4.2% are missing on our own pages where it was 2.1% before S41, and 22.0 on the study's where it was 18.9.

## Commas

The Arabic data never says «،». It says ؛ or a full stop or ء or ",", so `commas.ts` asks our reader of digits, which knows the comma, and counts the parts of the sign: ؛ has two and «،» one. A comma inside of a number in 0 to 9 stays ",", and at the end of a word in an Arabic line ",", ";" and "?" become «،», «؛» and «؟» (`page.ts`). Many commas stay full stops, where the small picture says nothing for sure.

In old print it often says "»" or "*". There a narrow sign at the end of a word is a comma when our reader is fairly sure. Many words end in ء after a long vowel, as «الشتاء», and it looks like a comma in small print. So after ا, و and ي a ء becomes one only beyond doubt.

## Signs beside a number

The engine makes "//", "/ز" or ")رز" of a ٪. Old Algerian print sets it apart from its number, as a thin stroke with two dots. A sign that our reader sees as ٪, beside a number and with nothing else there, is one (`percentIn` in `digits.ts`).

The same print uses the letter ر for the point: ٢ر٧٥. It is written as ٢٫٧٥. The ٪ is found up to 1.3 times the height of the line away from its number, also where the engine read letters or nothing at all, but only when our reader is as good as certain of the sign.

In a list, «ا» before a later «ب» was read as ١. `list-letters.ts` puts the letter back.

## Order

In an Arabic line "2030-2021" is what the eye sees of a range typed as "2021-2030". It is turned back to what was typed.

## Checking

| What | Command |
| --- | --- |
| Rules, and the engine on scans we made | `pnpm exec vitest run apps/tool-frame/src/recognise fixtures/recognised` |
| Seven pages of books and 13 scans, the tool beside the bare engine: words, letters, numbers, percent signs, decimal numbers, commas and Latin words. Needs the private folders | `node scripts/spikes/ocr/compare.mjs all` |
| The same scans, or 71 other pages of them, line by line with places and doubts, in seconds after the first run | `node scripts/spikes/ocr/other-pages.mjs <scans\|books\|others> <file>` |
| Pale print, on made pages and books whose ink was made paler | `node scripts/spikes/ocr/pale.mjs` |
| Right words and numbers, on the pages of the study. Needs the private folders, takes minutes | `node scripts/spikes/ocr/reader.mjs` |
| Right numbers in ٠ to ٩, on pages kept apart. Needs the private folders | `node scripts/spikes/digits/judge.mjs judge` |
| Latin words in Arabic pages, in 11 fonts. Needs free fonts, see the script | `node scripts/spikes/ocr/latin.mjs <folder> --fonts=<folder> --faults` |
| Read the real Arabic scans, and make the page where a person marks each line | `node scripts/spikes/ocr/real.mjs <folder of scans> <folder for ocr.html>` |
| Time of the reader of ٠ to ٩ on an emulated phone, alone on the computer. Needs the private folders | `node scripts/spikes/digits/time.mjs` |
| Time and memory, in about a minute, alone on the computer | `node scripts/bench/recognise.ts` |
| Record `fixtures/recognised/` again after a change of the reading | `node fixtures/recognised/make.ts`, then Prettier |

Times of S43 (`bench/recognise.ts`), for a page of 208 Arabic words at 200 dpi: 0.28 seconds a page in Chromium, 0.44 in Firefox and 0.39 in WebKit, and 5.5 on the emulated phone. **A page with vowel marks takes about three times as long:** 0.84 seconds in Chromium and 16 on the phone, since doubted lines are read again.

Counted again in S42: 7.6, 10.6 and 18.4% of the words of the study's Arabic pages are missing on clean, poor and made photo pages. On our own made pages it is 2.4, 4.4 and 6.8%, where it was 2.7, 4.4 and 5.6: the photos got worse in words and better in numbers. In S41, with Latin words and commas: 7.7, 10.7 and 19.9% of words missing on clean, poor and made photo pages. Before it was 9.4, 12.1 and 20.6%. References for the study's Arabic pages were read by a model. The owner has checked all nine: six on 29 December 2026, and the three that were written anew (S40) on 30 December. Real Arabic scans: `scripts/spikes/ocr/real-scans.txt` lists them, and the owner has a page to check what was read on them. Still missing: phone photos. The "photos" of the study are made by a script.
