# Text, Word, Excel and recognition in five languages (S42)

Question: what do `pdf-to-text`, `pdf-to-word`, `pdf-to-excel` and `ocr` get wrong in Spanish, Portuguese, French, German and Italian?

**Answer:** letters come out right, also ñ, ç, ß, œ, ã and joined letters such as fi. Wrong were words and numbers: hyphens at the ends of lines, spaces inside words, and thousands parted by a space. Most of that is corrected. Recognition loses about two in a hundred words with an accent on a clean page, and one in ten on a poor scan.

## How it was measured

- **54 documents of public bodies**, fetched on 30 December 2026: 37 with text of their own and 17 scans of paper, from 1950 to 2025, from Spain, Argentina, Colombia, Mexico, Portugal, Brazil, France, Canada, Germany, Austria, Switzerland, Italy and the European Union. Publisher and address of each are in `scripts/public-files/languages.txt`. The files are in `spike-files/languages/`, which Git ignores: `node scripts/public-files/languages-fetch.ts` fetches them.
- **Before** is the state of commit 0b0942b, **after** the end of lane E. Both were counted by the same script. The rules were made better on these same files, so the counts after are the best case.
- All commands need `PDF_TOOLS_FILES=<main folder>`. `--list` shows what stands behind a count.

| What is right | Where it comes from |
| --- | --- |
| Parted words | the other lines of all files in that language: the word stands there whole, or with a hyphen. Where neither does, it is "not known" and not counted |
| Numbers | nobody wrote them down. The tool itself holds each number against the places of the digits on its page. One page of 1975 with 47 rows was compared with its picture: all its numbers are right |
| Recognition of drawn pages | the text of the file |
| Recognition of real scans | some lines of one page of 14 scans, written from the picture by the model that made this study. **No person has checked them** |
| Pages read by eye | the picture, beside the text |

## Words parted at the end of a line, in Word

`node scripts/public-files/languages.ts words`, the first 60 pages of each file. A search or a spelling check finds only whole words.

| | Known words | Wrong before | Wrong after | Hyphen lost in PDF to text, before | after | Signs for "unknown", before | after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| German | 3,472 | 122 | 57 | 459 | 205 | 3,484 | 52 |
| Spanish | 1,670 | 88 | 5 | 1,360 | 30 | 0 | 0 |
| French | 1,545 | 106 | 50 | 496 | 151 | 116 | 4 |
| Italian | 1,717 | 29 | 17 | 148 | 35 | 0 | 0 |
| Portuguese | 833 | 32 | 15 | 267 | 67 | 0 | 0 |

- What was wrong: a hyphen of the word itself was lost ("porteparole"), one stayed that only parted the word, and a soft hyphen that the page shows was no hyphen to us. The rules: `docs/tools/pdf-to-blocks.md`, "Words that are parted".
- The signs for "unknown" were tabs in the text layers of old scans of the Bundestag.
- What is left: words parted by the end of a page or a column, and the index of a French record, whose entries hang.

## Numbers in Excel

`node scripts/public-files/languages.ts numbers`

| | Numbers before | after | With digits but text, before | after | Thousands with a space still text, before | after | Sign apart still text, before | after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| German | 62,410 | 66,938 | 9,254 | 8,407 | 1,284 | 63 | 50 | 10 |
| Spanish | 7,504 | 7,501 | 366 | 366 | 0 | 0 | 0 | 0 |
| French | 7,104 | 7,204 | 1,391 | 1,294 | 105 | 30 | 0 | 0 |
| Italian | 10,738 | 10,743 | 600 | 596 | 0 | 0 | 0 | 0 |
| Portuguese | 14,827 | 15,832 | 6,048 | 5,042 | 1,590 | 605 | 47 | 25 |

- Became numbers: `451 000`, `— 475 000`, `R$ 1.234,56`, `12 EUR`. An ordinary, a narrow and an unbreakable space count alike.
- `1.234` where nothing in its table decides stays text: 4,366 cells of one Austrian file, 290 of a Spanish one. Lane A of S42 lets the whole file decide, and is not in these counts.
- The three lost Spanish numbers never were any: on page 45 of `es-boe-1978`, running text in two columns was taken for a table, and the numbers were those of its clauses. The page has no table, and now gives none.
- The 605 Portuguese ones are in one scan of 1970 whose old text layer runs columns together.
- A date with the month as a word, "1 gennaio 2000", stays text. It stands in three cells of the set, and a wrong date is worse than a text.

## Recognition

`node scripts/public-files/languages.ts pages`: two pages of each file, drawn at 200 dpi, clean and made into a poor scan as in `docs/studies/ocr.md`.

| | Pages | Words with an accent | Missing, clean | Missing, poor scan | Numbers | Missing, clean | Missing, poor scan |
| --- | --- | --- | --- | --- | --- | --- | --- |
| German | 14 | 554 | 9 | 147 | 3,554 | 1,063 | 1,874 |
| Spanish | 8 | 483 | 6 | 22 | 690 | 79 | 366 |
| French | 18 | 1,187 | 30 | 95 | 2,320 | 795 | 1,223 |
| Italian | 16 | 157 | 0 | 9 | 1,895 | 575 | 1,263 |
| Portuguese | 13 | 892 | 24 | 83 | 1,117 | 336 | 684 |

`node scripts/public-files/languages.ts scans`, real scans:

| | Letters | Wrong | Words with an accent | Missing |
| --- | --- | --- | --- | --- |
| German, 3 pages | 1,883 | 2 | 35 | 0 |
| Spanish, 3 pages | 1,704 | 3 | 27 | 0 |
| French, 3 pages | 2,012 | 2 | 78 | 0 |
| Italian, 3 pages | 2,003 | 0 | 7 | 0 |
| Portuguese, 2 pages | 1,582 | 2 | 42 | 1 |

- **One rule was added:** the Spanish data reads the ü of "antigüedad" as ú, ii or ti, or without its dots. No Spanish word has these letters otherwise, so ü is put back (`apps/tool-frame/src/recognise/page.ts`). On a page of the Boletín Oficial 7 words with an accent were missing, and 1 is now.
- What is left on clean pages is mostly É and Í at the start of a word in large or coloured letters, and grey print: "(Redação do Decreto-Lei ...)" in pale grey is left out as a whole.
- Joined letters come as single ones everywhere. No sign such as ﬁ came out of any page.
- The numbers that are missing are mostly in dense tables. The first answer of the tool says so.

**Search in the unseen text layer** (`languages.ts search`, PDFium, as in Chrome): all 3,355 words with an accent and all 553 with ff, fi or fl were found on the page that `ocr` writes. Before and after are alike.

## Pages read by eye

One page of 13 files, text beside picture. A fault is a word or a number that reads otherwise, or a line in the wrong place.

| | Pages | Faults before | after | What is left |
| --- | --- | --- | --- | --- |
| Spanish | 2 | 1 | 0 | |
| Portuguese | 3 | 6 | 3 | two words that stand on the page almost without room, and one word with a gap |
| French | 3 | 5 | 5 | words in spaced capitals (2), boxes read in the middle of a column (2), an arrow without a letter |
| German | 3 | 41 | 4 | "i" for 1, in the text layer that the file brings |
| Italian | 2 | 0 | 0 | |

German before: 27 lines of one table held signs for "unknown", one word was cut, and 13 lines of `de-rki` had a space too many or too few. Pages: `es-boe-2007` 12, `es-indec` 7, `pt-dl-1991` 4, `pt-ibge-cnt` 16, `pt-bcb` 26, `fr-insee-ip2014` 2, `fr-insee-2024` 3, `fr-drees` 20, `de-bayern-jahrbuch` 6, `de-bt-1959` 27, `de-rki` 25, `it-bdi` 18, `it-entrate-2003` 43.

A tenth case was found on a page that a count had left out: `de-sachsen` 46 came out as "G e wi c ht u n g". Its letters are shapes with unseen text over them, in a font with one width for all. 17 of the 54 pages of that file are so. They read right now.

## The public files

These tools are public, so all 56 public files were compared before and after.

- `texts.ts`: 257 of 4,294 pages read differently. A program held every changed space against the words of the files, and samples were read. About 1,900 spaces came between words that ran together, three of four in Arabic. **One place was worse, and is right since S43:** "carrying ou t" on page 24 of the UN Charter, whose text is an old recognition. That space has half the usual room of its line, as right ones have there ("be fixed"). No Arabic word is cut: of the 1,330 new spaces between Arabic letters, the 250 with a rare word beside them, or whose two words also stand joined somewhere, were read. Outside of charts whose labels lie over each other, all are right. Charts whose labels lie over each other stay scrambled.
- `word.ts`: the same files, pages and tables as before. In the text of the first 80 pages of each file 428 places changed. A sample of about 70 was read: 140 words are whole that were in two lines, 90 hyphens are back ("two-thirds"), and none in the sample is worse.
- `excel.ts`: 30 more numbers (86,426), none lost. One more page is named by the check.

**Tried and left out:** no space within a Latin word where the file writes all others. It mended three words and lost 107 right spaces.
