# Repairing Arabic text

How `repair-arabic` works, for whoever changes it. Code: `packages/pdf-core/src/repair-arabic/`, view: `packages/ui/src/letters-tool.tsx`. The study behind it, with its numbers: `docs/studies/arabic-text.md`. Public since S39, in English and Arabic only.

A PDF draws signs, and a table in each font (`ToUnicode`) says which letters they are. Where that table is missing or wrong, the page looks right and copying and searching go wrong. The tool writes these tables anew from what the fonts themselves say. It touches nothing else, but for the labels of rule 5, and it guesses nothing.

## Five rules

1. **Names.** The name that the font gives a sign: `uni0649`, `tehmarbutafinal` (`names.ts`).
2. **The font's own list** from letters to signs (`font-list.ts`).
3. **Pairs as one sign.** Chrome turns the two letters of لا round. Unicode has one sign for most such pairs, and then there is nothing to turn (`packages/pdf-core/src/text/pairs.ts`).
4. **No second space.** Where a table has a space that pages write, entries that call a number no page writes a space are dropped. Chrome measures gaps by the space of the table, and such a filler tears words apart.
5. **No label that repeats the table** (`repeats.ts`). A label for copying (`ActualText`) around a single sign goes when it says what the table says of that sign. It adds nothing, and Chrome turns a word round when the sign of it that stands furthest left has one: «تقرير» becomes «ريرقت». Chrome and Firefox write such labels when they print, for every font whose list has shapes. The entry of the sign becomes the plain letter, in case a program copies shapes as they are. Why, and with which numbers: `docs/studies/arabic-printed.md`.

**Digits of Arabic and of Persian.** ٠ ١ ٢ ٣ ٧ ٨ ٩ look the same in both, and a font such as Arial has one sign for ٣ and ۳. Its list then names two, which counted as saying nothing, while ٤ ٥ ٦ have a sign for each language and were repaired: page 59 of the WHO's A76/4 came out with 190 numbers like «٥3٫5». Now the digits that can only be of one language decide for the others that the pages write with the same font (`digitsMeant` in `plan.ts`). The check asks the engine for the same proof by itself. If the pages write no 4, 5 or 6 with the font, or those of both languages, nothing decides, and the entries stay as they are. (S41)

- In A76/4 683 more digits are repaired, all numbers of its pages keep their value, and none is mixed. The other eight files are repaired as before.

## What it leaves alone

- Fonts without Arabic, and numbers that no page writes. Their entries are copied as they are, but for rule 4.
- An entry whose sources contradict each other, but for the digits above, or that only differs in the shape of the same letter.
- An entry that is a letter already, unless its source names another Arabic letter that looks different. So a mirrored bracket is not "corrected".
- Names and lists that only say a letter without its dots, a private sign or a control sign.
- Fonts that are not in the file, fonts that the engine cannot open, tables that two readers read in two ways, and codes other than `Identity` for signs of two bytes.
- Not read as sources: the names in `post`, the names in CFF fonts, OpenType in `FontFile3`.

## Fonts without a table

The text is never called right when it is written with a font that has no table, unless every reader knows its numbers: by a list that the format has (`WinAnsiEncoding` and the like), by names in its `Encoding`, or by the names inside a Type 1 font. A TrueType font of its own kind has none of these, and its letters count as unreadable (`hasUsualNames` in `plan.ts`). LibreOffice writes all its fonts so. With their tables, its files are repaired like others; without them nothing is left that says what a sign is. Corrected in S39: until then such a file was called right.

The table (`ToUnicode`) decides, not the reader of one program: of the 56 public files, none has such a font without one.

## Labels for copying

A program can put a label (`ActualText`) around signs, with the letters they stand for. Chrome, Firefox and LibreOffice do so where a table cannot say it: a font such as Noto Naskh Arabic draws ب, ت and ن with the same shape and with dots as signs of their own, so neither the shape nor the dots are one letter. Skia, which prints for both browsers, gives them the entry U+0000. A sign inside a label that names letters is therefore not counted as unreadable (`labels.ts`). A label that is empty, or holds only control signs, names nothing. Corrected in S39: until then a page of 148 words printed with that font was said to have 384 letters that could not be read, and one of the public files (`cb4474ar`) 119 of them, where it is 110.

**Rule 5 is the only one that changes the content of a page.** It takes out the two operators of the label, `BDC` and `EMC`, and not what stands between them, so nothing is drawn otherwise, and the check compares both. A label stays when it

- says anything else than the table, or stands around two signs, or around anything but one sign and its place;
- has more in its list, such as `/MCID` or `/Lang`, or stands in the resources of the page;
- is inside another label, or does not end in the same piece of content;
- is in content that two pages draw with different fonts;
- names no Arabic letter.

`pdf-to-text` reads such a label where the table says nothing of a sign, and for the dots of a letter whose shape the table names (`docs/tools/pdf-to-text.md`, "Labels for copying"). The words that this tool shows before and after are read without labels, as before.

## The report

It comes by itself after a file is chosen. `letters` counts all that the pages write, `repairs` those whose entry changes, `unreadable` those whose font says nothing. The words before and after are read as Chrome reads them. A letter that lost its label counts as repaired, and the words before are shown turned round where Chrome turns them.

| Found | It says |
| --- | --- |
| Letters to repair | How many, in how many fonts, a few words before and after, and that only a person can tell whether they read right |
| Nothing to repair | "The text of this file is already right as far as its fonts tell", and where the cause can lie otherwise. No copy |
| Letters that nothing names | Their number. If that is all there is, no copy |
| Only pictures | "The pages are images. There is no text to repair". No copy |
| A signature | That the copy will not have it |

It never says that the text is right now. Its sentences are in the texts of the tool (`says` in `packages/i18n/src/content/<locale>/repair-arabic.ts`), not among the messages of the interface, so no other language has them.

## The check

The saved copy is opened again (`check.ts`). There is no file unless all of this holds:

1. Every page that writes with a changed font looks the same, to the pixel, at 72 dpi and at most 1,500 pixels.
2. All other objects of the file are the same, one by one. This is why the other pages need no picture: nothing that they draw with has changed.
3. Every new entry has its source, asked of the engine and not of the code that wrote it.
   Content from which labels went is the old content without them, letter by letter, and each of these labels said what the new table says. This is read with expressions of its own, not with the reader that took them out.
4. No entry is lost but a second space.

A signature goes, as in `inspect`: it would no longer hold. How it looks on the page stays. The password stays.

## The bytes of the file

**Every byte of the file stays, and what changed stands behind it** (S40). Written anew, each number of a file is rounded by the engine to what it can hold itself: the page box of Chrome's A4, `594.95996 841.91998`, came back as `594.95999 841.92`. PDFium drew both the same to the pixel. Poppler reads such numbers more exactly, and at 300 dpi drew one line of a page in Cairo and three of one in Noto Naskh about a pixel off. With the old bytes kept it draws them the same.

- The old tables and labels are therefore still in the file, and nothing leads to them. `inspect` calls that an earlier version, rightly. The tool promises to repair, not to remove.
- Written anew as a whole are a locked file (D-043), one whose signature goes, and one that the engine had to mend on opening.
- The golden files say `own bytes kept` for each case.

## Tests

- `fixtures/broken-arabic.ts` makes a file for each kind of trouble, and `fixtures/printed-page.ts` whole pages as Chrome prints them on A4: paragraphs in Cairo, and one with a heading, a table and a list. Golden cases: `repair-arabic-*`.
- `node scripts/public-files/arabic.ts` repairs the nine public Arabic files and counts right words in Chrome, Firefox and `pdf-to-text`. It fails when a count falls. Never in CI. It counts numbers with their signs beside words, and repairs the files side by side, so it takes about 40 seconds. Its paragraphs: The owner checked them on 29 December 2026: six are right, three were written anew (S40) and **wait for a second look**. No page quotes the counts until then.
- The state without a copy after a failed check is tested in the engine only. No file is known that leads there.

## Languages

`only` in `packages/i18n/src/content/index.ts` names the languages of a tool that is not in all. In the others its texts are empty, it has no address, no tool leads to it, and `findRegistryProblems` refuses an address. When it comes in every language: write the texts, add the addresses, and take the line out.

## Limits

- The report is one call to the engine. While it runs, the page in view waits.
- A page is read again for the check, so a file whose every page has such text takes longest.

## Measured

`pnpm bench:tools repair-arabic`, about two minutes, needs `pnpm build` first. The files have one font for all text, without a table, so that every letter gets an entry and every page is compared: the most there can be to do. Work in ms:

| Browser | 10 MB | 100 MB | 2,000 pages |
| --- | --- | --- | --- |
| Chromium | 1,038 | 5,685 | 27,255 |
| Firefox | 872 | 4,534 | 21,310 |
| WebKit | 1,018 | 5,450 | 25,461 |

Engine memory for 200 MB: 648 MB, 121 MB more than in S38, since the file is kept byte for byte and what changed is added behind it (D-196). Longest stall: 54 ms. Measured in S40, alone on the computer. All within `SPECS.md` 5.3, which has no limit for the time of the work.
