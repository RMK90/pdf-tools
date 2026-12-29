# Repairing Arabic text

How `repair-arabic` works, for whoever changes it. Code: `packages/pdf-core/src/repair-arabic/`, view: `packages/ui/src/letters-tool.tsx`. The study behind it, with its numbers: `docs/studies/arabic-text.md`. Public since S39, in English and Arabic only.

A PDF draws signs, and a table in each font (`ToUnicode`) says which letters they are. Where that table is missing or wrong, the page looks right and copying and searching go wrong. The tool writes these tables anew from what the fonts themselves say. It touches nothing else, and it guesses nothing.

## Four rules

1. **Names.** The name that the font gives a sign: `uni0649`, `tehmarbutafinal` (`names.ts`).
2. **The font's own list** from letters to signs (`font-list.ts`).
3. **Pairs as one sign.** Chrome turns the two letters of لا round. Unicode has one sign for most such pairs, and then there is nothing to turn (`packages/pdf-core/src/text/pairs.ts`).
4. **No second space.** Where a table has a space that pages write, entries that call a number no page writes a space are dropped. Chrome measures gaps by the space of the table, and such a filler tears words apart.

## What it leaves alone

- Fonts without Arabic, and numbers that no page writes. Their entries are copied as they are, but for rule 4.
- An entry whose sources contradict each other, or that only differs in the shape of the same letter.
- An entry that is a letter already, unless its source names another Arabic letter that looks different. So a mirrored bracket is not "corrected".
- Names and lists that only say a letter without its dots, a private sign or a control sign.
- Fonts that are not in the file, fonts that the engine cannot open, tables that two readers read in two ways, and codes other than `Identity` for signs of two bytes.
- Not read as sources: the names in `post`, the names in CFF fonts, OpenType in `FontFile3`.

## Fonts without a table

The text is never called right when it is written with a font that has no table, unless every reader knows its numbers: by a list that the format has (`WinAnsiEncoding` and the like), by names in its `Encoding`, or by the names inside a Type 1 font. A TrueType font of its own kind has none of these, and its letters count as unreadable (`hasUsualNames` in `plan.ts`). LibreOffice writes all its fonts so. With their tables, its files are repaired like others; without them nothing is left that says what a sign is. Corrected in S39: until then such a file was called right.

The table (`ToUnicode`) decides, not the reader of one program: of the 56 public files, none has such a font without one.

## Labels for copying

A program can put a label (`ActualText`) around signs, with the letters they stand for. Chrome, Firefox and LibreOffice do so where a table cannot say it: a font such as Noto Naskh Arabic draws ب, ت and ن with the same shape and with dots as signs of their own, so neither the shape nor the dots are one letter. Skia, which prints for both browsers, gives them the entry U+0000. A sign inside a label that names letters is therefore not counted as unreadable (`labels.ts`). A label that is empty, or holds only control signs, names nothing. Corrected in S39: until then a page of 148 words printed with that font was said to have 384 letters that could not be read, and one of the public files (`cb4474ar`) 119 of them, where it is 110.

## The report

It comes by itself after a file is chosen. `letters` counts all that the pages write, `repairs` those whose entry changes, `unreadable` those whose font says nothing. The words before and after are read as Chrome reads them.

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
4. No entry is lost but a second space.

A signature goes, as in `inspect`: it would no longer hold. How it looks on the page stays. The password stays.

## Tests

- `fixtures/broken-arabic.ts` makes a file for each kind of trouble. Golden cases: `repair-arabic-*`.
- `node scripts/public-files/arabic.ts` repairs the nine public Arabic files and counts right words in Chrome, Firefox and `pdf-to-text`. It fails when a count falls. About 70 seconds, never in CI. **Its paragraphs have not been checked by a person yet.**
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
| Chromium | 1,067 | 6,080 | 25,521 |
| Firefox | 872 | 4,610 | 21,721 |
| WebKit | 1,010 | 5,384 | 25,166 |

Engine memory for 200 MB: 527 MB. Longest stall: 52 ms. Measured in S38, alone on the computer. All within `SPECS.md` 5.3, which has no limit for the time of the work.
