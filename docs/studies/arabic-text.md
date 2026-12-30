# PDFs whose Arabic text comes out broken (S37)

Question: why does Arabic text copy or search badly although the page looks right, how often, and what can be repaired without guessing?

**Answer:** in Chromium's viewer all 9 public Arabic files lose words when copied, and one gives nothing at all. On one page of each, 62% of the words come out right. With only the tables of the fonts written anew, from what the fonts themselves say, it is 91%, and every page looks the same to the pixel. A tool is possible with what we have, with no new dependency.

**S38:** the tool is built (`docs/tools/repair-arabic.md`). Its numbers in three readers, Firefox among them, are under "The tool in three readers". The sections before that are the study of S37, as it was.

## How it was measured

- The 9 Arabic files among the 56 public ones (`scripts/public-files/`), one page of each. Nine files show what happens, not how common it is.
- The reference is a paragraph of 44 to 88 words per page, written down from the picture of the page by the model that made this study. **The owner has checked all nine, and they are right (S42). The counts may be quoted.** Six stood as they were (S40). Those of A75/1, `p1ar` and WIPO 450 were written anew in S40, and the first count of S37, 63% before the repair, became 62%.
- **Counted twice since S40:** words, and numbers with their signs (%, / and -) in the order they are read. "10/75" for "75/10" is right as words and wrong as a number.
- A word counts as right when it stands in the text that comes out. Vowel marks and stretching signs are left out.
- Readers: the viewer of Chromium, asked for its own selection; PDFium 5.16, its engine, for the counts (the two gave the same letters on 7 of the 9 pages, and on the other two the page was not found as one piece in the copy of the whole file); our `pdf-to-text`; `pdftotext` of Xpdf 4.06.
- Search was measured as "is the word in the text that the engine has". The search field of the viewer itself cannot be operated by a script. Acrobat, Firefox and Safari were **not** measured.

## What "broken" is

`node scripts/spikes/arabic-text/made.ts` makes a file for each kind and reads it in Chromium and with `pdf-to-text`. Right lines of 7:

| Kind | Chromium | Ours | Public files with it, of 9 |
| --- | --- | --- | --- |
| **Pairs swapped.** One drawn sign is two letters, such as لا. The file is right, Chromium turns the pair round: «للاختبار» becomes «لالختبار» | 3 | 5 | 7 |
| **No table.** Nobody can tell letters from signs | 0 | 0 | 1 |
| **Wrong or missing entries.** «أعلى» becomes «أعى», a stretching sign becomes ي | 1 and 3 | 1 and 3 | 4 |
| **Letters apart.** Room between letters is taken for a space | 0 | 0 | 1 |
| **Order.** Signs placed one by one from the right, brackets, Latin words, ranges such as 2021-2030 | 0 | 6 | at least 4 |
| **Shapes instead of letters** (U+FB50 to U+FEFE) | 6 | 5 | 0 |

- Search finds nothing wherever a word is broken: it looks through the same text.
- **Numbers:** no digits were reversed inside a number. What turns round is what stands between numbers: "14-3" comes out as "3-14", "1." as ".1".
- Shapes instead of letters are harmless in both readers. Of the lines that `pdf-to-text` misses in a right file, both have vowel marks at the start, a known limit.

## The public files

Words of the paragraph that come out right, in per cent, measured in S40 and again in S42, with the same result. "After" is its repair. Chromium and ours have changed nothing else since but the correction of `pdf-to-text` for WIPO 450, which had 59 in S37.

| File | What is wrong | Chromium | After | Ours | After |
| --- | --- | --- | --- | --- | --- |
| WHO constitution | no table | 0 | 100 | 0 | 100 |
| WHO A75/1 | four signs without an entry | 76 | 76 | 74 | 74 |
| WHO A76/4 | stretching sign written as ي (624 times on the page), pairs | 60 | 94 | 71 | 96 |
| FAO `ca9692ar` | pairs, and لى and ير that lost a letter | 64 | 100 | 93 | 100 |
| FAO `cb4474ar` | the same | 59 | 95 | 93 | 100 |
| IRS `p1ar` | pairs | 68 | 97 | 100 | 100 |
| USCIS `M-618-a` | pairs, Latin words turned round | 98 | 100 | 100 | 100 |
| WIPO 450 | pairs | 90 | 96 | 100 | 100 |
| WIPO 909 | letters apart, pairs | 40 | 64 | 86 | 86 |
| **Middle of all** (mean) | | **62** | **91** | **80** | **95** |

**Our own fault:** on that page of WIPO 450 `pdf-to-text` mixes the letters of several lines into one unreadable line, where Xpdf reads all words right. The cause: large letters of 372 points stand behind the text as decoration. `rowsOf` in `packages/reading/src/lines.ts` takes letters for one line when they are apart by up to a third of the size of the **larger** one, here 130 points. Correction: hold that against the smaller one too, for example no more than three times its size. Half an hour with a test. Not done here, since this was to be a study. **Corrected in S38:** all 49 words. The limit is six times the size, not three: with three, seven pages of that file still mix.

## What can be repaired without guessing

A table (`ToUnicode`) is written anew. The page itself is not touched.

1. **From the names of the signs.** Fonts name them: `uni0649`, `uni06440649`, `tehmarbutafinal`. This gave the constitution 1,783 of 1,864 letters, and the FAO reports their لى and ير. A name also corrects an entry that contradicts it.
2. **From the font's own list of letters** (`cmap`), which many embedded fonts still have. This corrected 697 letters on the page of A76/4.
3. **Pairs as one sign.** Unicode has one sign for most pairs of Arabic letters (لا is U+FEFB). Written so, Chromium has nothing to turn round, and our reader and Xpdf read as before. Turning the pair round in the table helps Chromium as much but breaks the others: `ca9692ar` falls from 100 to 63 in ours.
4. **Shapes** back to letters: not needed in any reader measured.

The prototype was thrown away. It is the four rules above, applied to the fonts of one page.

## What cannot

- Signs with neither name nor list, as the four of A75/1. Their drawings could be compared with those of a known font, but that is a guess.
- Letters apart, and the order of a line. They come from places on the page, not from a table. It would take text written anew under the page, or labels for copying (`ActualText`): not tried in S37, see "Labels for copying".
- Pairs for which Unicode has no single sign.
- Text that is a picture. That is work for text recognition.

## The check

As in `redact` and `inspect`, the finished file is opened again and no file is handed over if a check fails:

1. Every page is drawn before and after and must be the same to the pixel. It was, on all 9 pages.
2. Nothing but tables of fonts differs.
3. Each new entry has its source, a name or a list. Where two sources of one font contradict each other, the entry stays as it was.
4. For the tests: the paragraphs of the public files, checked by a person, and the made files. The number of right words may only rise.

## The tool in three readers

Measured in S38 with the finished engine. Whole files were repaired, and the same page of each was read as before.

- **Chrome:** the viewer of Chromium, asked for its own selection.
- **Firefox:** pdf.js, its reader, as the package `pdfjs-dist` 6.5.438 (<https://www.npmjs.com/package/pdfjs-dist>, Apache-2.0, 38 MB installed without its optional parts). For tests only, in `scripts/spikes/arabic-text/`. Firefox itself was not opened.
- **Ours:** `pdf-to-text`.

**The made files**, right lines of 7, before and after (`node scripts/spikes/arabic-text/made.ts`). Shapes and single signs count as the letters they stand for, which the table of S37 did not do for Chromium:

| Kind | Chrome | Firefox | Ours |
| --- | --- | --- | --- |
| As programs write it now (pairs swapped) | 4 to 7 | 3 to 5 | 5 to 5 |
| The same, a pair as one sign | 7 to 7 | 5 to 5 | 5 to 5 |
| Shapes instead of letters | 7 to 7 | 5 to 5 | 5 to 5 |
| No table | 0 to 7 | 0 to 5 | 0 to 5 |
| No table, but names | 0 to 7 | 0 to 5 | 0 to 5 |
| No table, and a font that says nothing | 0 to 0 | 0 to 0 | 0 to 0 |
| A wrong letter in the table | 1 to 7 | 1 to 5 | 1 to 5 |
| A pair that lost its first letter | 4 to 7 | 3 to 5 | 3 to 5 |
| A wrong letter, and a font that contradicts itself | 1 to 1 | 1 to 1 | 1 to 1 |
| Letters apart | 0 to 0 | 0 to 0 | 0 to 0 |
| Written from the right, letter by letter | 3 to 6 | 0 to 0 | 7 to 7 |

**The public files**, words of the paragraph that come out right, in per cent (`node scripts/public-files/arabic.ts`). Counted again in S42, against nine paragraphs that the owner has checked:

| File | Chrome | Firefox | Ours | Letters repaired in the whole file |
| --- | --- | --- | --- | --- |
| WHO constitution | 0 to 100 | 0 to 96 | 0 to 100 | 20,280 of 27,728 |
| WHO A75/1 | 76 to 76 | 41 to 41 | 74 to 74 | none, 142 unreadable |
| WHO A76/4 | 60 to 94 | 50 to 81 | 71 to 96 | 34,494 of 198,665 (33,811 before S41) |
| FAO `ca9692ar` | 64 to 100 | 64 to 69 | 93 to 100 | 49,607 of 1,063,853, 133 unreadable |
| FAO `cb4474ar` | 59 to 95 | 45 to 48 | 93 to 100 | 39,647 of 828,857, 110 unreadable (119 before S39) |
| IRS `p1ar` | 68 to 97 | 68 to 73 | 100 to 100 | 491 of 10,102 |
| USCIS `M-618-a` | 98 to 100 | 98 to 100 | 100 to 100 | 2,279 of 150,195 |
| WIPO 450 | 90 to 96 | 95 to 100 | 100 to 100 | 374 of 27,629 |
| WIPO 909 | 40 to 64 | 66 to 80 | 86 to 86 | 581 of 55,760 |
| **Mean** | **62 to 91** | **59 to 76** | **80 to 95** | |

**Numbers and signs** of the same paragraphs, before and after, or once where nothing changed:

| File | Of | Chrome | Firefox | Ours |
| --- | --- | --- | --- | --- |
| WHO constitution | 1 | 0 to 1 | 0 to 1 | 0 to 1 |
| WHO A75/1 | 11 | 2 | 11 | 7 |
| WHO A76/4 | 1 | 0 | 0 | 0 to 1 |
| FAO `ca9692ar` | 7 | 7 | 7 | 7 |
| FAO `cb4474ar` | 3 | 2 | 2 | 3 |
| IRS `p1ar` | 2 | 2 | 2 | 2 |
| USCIS `M-618-a` | 0 | | | |
| WIPO 450 | 1 | 1 | 1 | 1 |
| WIPO 909 | 1 | 1 | 1 | 1 |
| **All** | **27** | **15 to 16** | **24 to 25** | **21 to 23** |

- **S42 against S40:** every count of words and of numbers is the same, in all nine files and all three readers, since the paragraphs that were still to be checked were right as they stood. One figure moved: 683 letters more are repaired in A76/4. They are its digits, which the tool has given one kind since S41 (`docs/tools/repair-arabic.md`). They change none of these counts.
- Of the 27, 11 stand in one paragraph: this shows kinds of faults, not how common they are.
- **A75/1 shows "10/75" where its number is typed "75/10".** Chrome and ours give what the eye sees. pdf.js gives the order in which the file wrote it.

- No count fell, in any file or reader. The script fails if one ever does.
- **Firefox turns pairs round too**, as Chrome does, and the same single sign cures it.
- **Firefox gains less.** pdf.js puts the pieces of a line in another order and joins words without a space. That comes from places on the page, which no table changes.
- **Firefox copies the single sign as it is.** «لا» arrives as the one sign U+FEFB. It looks right, and the search of Firefox finds it, but a program that compares sign by sign may not. Chrome and ours give two letters.
- **A fourth thing to repair was found in WIPO 909.** Its tables fill every unused number, so the number 32 is a second space, with the width of another sign. Chrome measures gaps by it and tears words apart. Without this one entry, which no page writes, the page rises from 48 to 64 in Chrome.
- Over the 47 public files that are not Arabic, the tool finds nothing to repair.

## Labels for copying

The question left open above: would a label (`ActualText`) around a word or a line cure letters apart and the order of a line? One try in S38, on the page of WIPO 909, with `node scripts/spikes/arabic-text/labels.ts`. Nothing of it is in the tool.

**Answer: no.** Only Chrome reads such labels, and it reads them in a way that would harm others.

Right words of the 50 of the paragraph, in per cent. The owner checked the paragraph and found it right (S40).

| WIPO 909 | Chrome | Firefox | Ours |
| --- | --- | --- | --- |
| The file | 40 | 66 | 86 |
| Repaired, as the tool does it | 64 | 80 | 86 |
| and a label for each piece, with the letters it writes | 4 | 24 | 86 |
| and a label for each word, up to a written space | 4 | 22 | 86 |
| and a label for each line | 4 | 78 | 86 |
| and a label for each line, with the spaces that our reader finds | 38 | 78 | 86 |
| the same, with the last letter of the line first | 76 | 78 | 86 |

- **Chrome turns the letters of a label round**, as if they were signs on a page. Only a label written backwards comes out right there. A program that takes a label as it stands would then get every line backwards.
- **Firefox and ours do not read labels at all.** With a label that says "LABEL", the word came out in Chrome alone. In Firefox a label even costs words, since pdf.js ends a piece of text at each one.
- **The file does not say where its words end.** It writes spaces inside words («المصن فات»). The best row takes the spaces from our own reader, which judges by the gaps. That is a guess, and the rule of this tool is to write nothing without a source.
- In the last two rows 34 of 53 lines have a label. In the others the letters of our reader stand in another order.
- All these pages look the same as the file.

Not measured: Safari, programs that read aloud, and any other file.

**Proposal:** do not build it. What is left to gain is in our own reader, where 86% comes out without any label.

## Proposal

**What the tool does:** "Repair Arabic text in a PDF": choose a file, press one button. It runs in the browser. The result says how many letters were repaired, and shows a few words before and after, since only a person can say whether they are right.

**What it says when it cannot:**

- nothing to repair: "The text of this file is already right as far as its fonts tell", and no copy;
- only pictures: "The pages are images. There is no text to repair";
- signs that nothing names: the copy, with "{count} letters could not be read. Their font does not say what they are".

It never says that the text is right now, only what was repaired.

**Sessions:** two to three. One for the repair with its check and tests on the public files; one for the tool in seven languages, on staging; half a one for letters apart, if a try shows that labels for copying help. The same work in `repair` instead of a tool of its own would save about half a session, but few people would find it.

**Before that:** the fault of `pdf-to-text` on WIPO 450, because that tool is public. Also worth a look: whether files that our own tools write, with add text or header and footer, have swapped pairs in Chromium. If so, rule 3 cures them in a few lines.

No paid service, and nothing goes over the network.
