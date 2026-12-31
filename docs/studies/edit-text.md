# Changing text that is already in a PDF

S44, 31 December 2026. "Edit PDF" makes people think of a wrong date or a misspelt name in the file itself. Our editor cannot change that, and says so. The question: could it, how often, and what may we promise?

**Answer:** yes, for one line at a time. Most fonts in a PDF are cut down to the letters that the file uses, but nearly every new word can still be written with those. In a trial on 540 words of 90 files, 86% could be changed in the very font of the file, 3% needed a font of ours, and 11% did not fit in their line. Build it as a step of the editor, first in the file's own font and with a plain refusal where that does not work. Text that flows on to the next line is not part of it.

All figures are from public files: the 56 public files, 54 files in five languages, and the nine Arabic files, which are among the 56 but are also counted by themselves. The scripts are in `scripts/spikes/edit-text/`.

**Since S45** its first step is a part of the editor: `docs/tools/edit-pdf-line.md`. The reader of font programs and the writer of lines moved to `packages/pdf-core/src/lines/`, and the trial uses them from there.

## Which fonts the text stands in

`node scripts/spikes/edit-text/count.ts`, 45 seconds. Share of letters:

| | Letters | Whole alphabet | Cut down | No usable table | Not in the file | Unseen, over a scan |
| --- | --- | --- | --- | --- | --- | --- |
| 56 public files | 10,426,174 | 63% | 29% | 0.2% | 5.3% | 2.2% |
| 54 files, five languages | 7,484,308 | 2.0% | 41% | 0.0% | 15% | 41% |
| Arabic letters of the nine files | 1,723,592 | 54% | 45% | 1.1% | 0 | 0 |

Letters drawn by the file itself (Type 3) are under 0.05% everywhere. The 63% come from a few very long files. By file and by page it looks different:

| At least 90% of the letters stand in | Whole | Cut down | No table | Not in the file | Unseen | Mixed |
| --- | --- | --- | --- | --- | --- | --- |
| Public files (55 with text) | 9 | 34 | 1 | 5 | 2 | 4 |
| Five languages (54) | 0 | 22 | 0 | 8 | 17 | 7 |
| Arabic letters (9) | 0 | 5 | 1 | 0 | 0 | 3 |
| Pages, public (4,249) | 2,247 | 1,127 | 18 | 170 | 124 | 563 |
| Pages, five languages (2,687) | 30 | 1,165 | 0 | 452 | 941 | 99 |
| Pages, Arabic letters (834) | 209 | 344 | 18 | 1 | 0 | 262 |

**How it was decided.** From the font program, never from the name: our own code reads TrueType, CFF and Type 1. A font holds the alphabet when every letter of the language, large and small, has a sign with a drawing in it and there is a way to reach that sign. An empty sign does not count. For Arabic every joining shape has to be there, and lam-alef. "No usable table" means that a reader who copies the text gets nothing. A number of the file also counts only if the font program does not contradict it: one WHO file calls a stretching line "yeh".

**Checked by eye** with `sheet.ts`, which draws each sign under the letter we think it is: DeVinne (132 letters), Helvetica Bold, ArialNarrow (47 letters, without H, J and K, as counted) and three Arabic fonts. All were right but the "yeh" above, which led to that rule.

## Which new words could be written

What decides is not the whole alphabet but the next word. Each figure is the share of words that the font of a letter could write, on average over the letters in embedded fonts:

| | Words of the same file | Over 100 common words of the language | All ten digits |
| --- | --- | --- | --- |
| Public, cut-down fonts | 95% | 94% | 95% |
| Five languages, cut-down fonts | 99% | 98% | 98% |
| Arabic letters, cut-down fonts | 88% | 89% | 92% |
| Public, all embedded | 98% | 98% | 98% |
| Five languages, all embedded | 99% | 98% | 98% |
| Arabic letters, all embedded | 94% | 95% | 96% |

**The weak spots are short files and headings.** Common words by the length of the file, as a mean of files:

| Pages | Files | Mean | Worst file | The font used most | The other fonts |
| --- | --- | --- | --- | --- | --- |
| 1 to 3 | 9 | 89% | 68% | 93% | 67% |
| 4 to 20 | 22 | 93% | 66% | 96% | 82% |
| 21 to 100 | 37 | 95% | 25% | 96% | 88% |
| More | 14 | 93% | 30% | 95% | 93% |

A letter or an invoice is short, and what people correct there is often a name or a heading. So expect less than the averages for them. Our files hold hardly any letters or invoices.

## What stands in the way

| | Public | Five languages | What it means |
| --- | --- | --- | --- |
| Tagged for screen readers | 48% | 67% | The tags stay. A replacement text inside them (`ActualText`) has to go or change |
| `ActualText` over the letters | 0.1% | 0.3% | It would still say the old word |
| Inside a form XObject | 0.4% | 2.7% (Portuguese 25%) | Can be changed like a page |
| Such a form on several pages | 0.2% | 0.2% | A change would show on all of them. Refused |
| A word in several pieces | 3.0% | 1.5% | Must be joined first. The trial does |
| A word in two fonts | 0.0% | 0.1% | Rare |
| Turned text | 2.0% | 0.1% | Works along its own line |
| Signed files | 5 of 56 | 2 of 54 | No signature holds after a change |
| Scans | 3 files | 17 files | The words are a picture. Refused |

Shares are of letters. Text that is drawn twice, for a shadow or false bold, stands on 36 pages of the public files (`node scripts/spikes/word/drawn-twice.ts`). Both drawings have to change.

## What changing a word takes

1. **The letters.** First the font of the word, with the numbers it already has. Then the same font program with a new list of numbers, for letters that are there and never used. Then another part of the same font in the file. Last a font of ours.
2. **The line.** The rest of the line moves up or back. In justified text the difference goes into the spaces, each at 65% to 200% of what it was. Centred and right-aligned lines keep their middle or their end. The lines above and below tell which it is.
3. **The paragraph.** It is left alone. A word that needs more room than its line has is refused.
4. **Arabic.** The new word is joined by shape, and written in the order in which the file writes its letters. A font names only some shapes, so the others are learned from the words of the file.
5. **Copying and searching.** The new letters need an entry in the font's table. With our font we write it. With the file's font we rely on its own.
6. **The save.** The file is written anew. Added at the end, the old word would stay in the bytes.

**Not changed by it:** links and underlines, which are drawn apart from the letters and stay where they were; bookmarks, the title, form fields and notes that say the same word; the same word elsewhere in the file.

### How near our fonts come

We have Noto Sans and Vazirmatn, regular and bold. Noto Sans is 10.6% wider than the fonts of the public files, 7.4% in the five languages and 34% beside Arabic, where condensed Latin is common. The trial sets the size between 82% and 112% so that the old word would be as wide as before. The look cannot be corrected: 49% of the letters in the public files have serifs and 20% in the five languages, and we have no font with serifs. We have no italics (2.5% and 2.8%) either.

## The trial

`node scripts/spikes/edit-text/try.ts`, a minute and a half: up to six words in each file, chosen by fixed numbers, each replaced by a common word at most two letters longer or shorter. Every result is saved, opened again and compared.

| | Words | In the file's font | Another part of it | Our font | Does not fit |
| --- | --- | --- | --- | --- | --- |
| Public files | 265 | 229 | 0 | 3 | 33 |
| Five languages | 222 | 196 | 0 | 9 | 17 |
| Arabic words | 53 | 39 | 2 | 4 | 8 |
| **All** | **540** | **464 (86%)** | **2** | **16 (3%)** | **58 (11%)** |

Of a new word that is one or two letters longer, 20% do not fit. The other 20 files had no word to change: on their pages is only a picture, some with unseen text over it.

**After opening the 482 changed files again:** the old word stood at its place in none, no pixel outside the line changed in any, and the neighbouring pages and the first one read the same. The page read the new word instead of the old one in 476. The other six: four are in the WHO constitution, whose text reads as nothing before and after; in one the engine turns lam and alef round, before and after alike; one word lies outside the page, where nobody sees it.

With `--route="our font"`, 483 of the 540 could be changed, the text was right in 481 and nothing moved outside the line. This run found a fault of the trial: going back to the old font rounded its size, and later letters of the page shifted by a hair. It is corrected and has a test. No reader would have seen it, so a tool needs this comparison too.

### With pictures

`node scripts/spikes/edit-text/show.ts`, half a minute, for the cases of `cases.json`. It writes each file and a picture before and after to `spike-files/s44-c/`. Our own reader looked for the old word as numbers in the unpacked content: it stood there once less in all 26 cases. The engine and Xpdf looked for the new word in the text: both found it in all but one, the WHO constitution in its own font. No pixel outside the line and no other page changed.

| Kind | Files | Changed | What the picture shows |
| --- | --- | --- | --- |
| Whole alphabet | A bill (DeVinne), PLOS ONE (Helvetica), a law (Century) | Homeland > Maritime, decline > quarter, crash > puzzle | Not to be told from the original |
| Cut down, letters there | US price index (Times), German constitution (DejaVu), Spanish law (Arial) | gasoline > electricity, genießen > erhalten, Acreditación > Creación | The same. The line of the price index has slightly narrower spaces |
| Cut down, letters missing | Flu leaflet (Minion), Italian price index (ArialNarrow), fact sheet (Univers Condensed) | protection > quiz, ricettivi > jazz, August > July | **It shows.** A word without serifs among serifs, wide letters among narrow ones. With the whole line in our font the line is even in itself but stands out from the paragraph |
| No table | WHO constitution (Arabic); the German constitution and an IRS leaflet with their tables taken out | مفتوحة > واسعة, genießen > erhalten, withholding > reporting | Looks right. In the file's own font the Arabic word still cannot be copied or searched, in ours it can. The IRS line, justified by mistake, has wide spaces |
| Arabic, own font | WIPO 450, a USCIS guide, FAO | الحماية > التسجيل, عنوانك > اسمك, المزارع > الحقول | Joined right, in place |
| Arabic, our font | The same | The same | Near for WIPO. For the other two the style is plainly another |
| Not in the file | German constitution in English, Portuguese law, form G-28 | political > economic, rendimentos > salários, attorney > lawyer | Looks right here. Each reader supplies its own font, so it can differ elsewhere |

Only one real file has no table, so two were made. Of the not embedded fonts, only Arial and Times were tried. A justified line in Nimbus Roman with a word of ours (those > average) has narrower spaces and a word that stands out.

In IRS text with a ragged edge, two lines of like length were taken for justified text. A tool should look at the whole paragraph.

## What others say

Read on 31 December 2026, public pages only. **Nothing was tried:** no file was uploaded and no account made. "Not said" means that the page does not say it.

| | Changes text that is there | Letters that the font lacks | Scans | Arabic |
| --- | --- | --- | --- | --- |
| Sejda [1] | Yes: "Click any existing text to start editing" | "The original font is missing some of the characters you typed", then a choice of another font | "Not supported" | Not said |
| iLovePDF [2] | Yes: "Select text to edit, move, or delete the existing content" | Not said | Not said | **"Does not currently support Right-to-Left (RTL) languages"** |
| Smallpdf [3] | "Requires a Pro subscription" | Not said | Text recognition first | Not said |
| Xodo [4] | "Advanced text editing" is paid | Not said | Not said | Not said |
| PDF24 [5] | No: "not an easy thing to do". It advises PDF to Word and back | | | |
| Qoppa [6], desktop | Yes | Explains cut-down fonts and advises a standard font | Not said | Not said |
| Nutrient [7], for developers | Yes | Not said | Not said | Not said. Widely spaced lines open as separate blocks |

The release notes of Stirling PDF 2.1.0 name a text editor for text that is there [8]. We saw them only in a search result.

**What it means:** the free tools that change text upload the file. One of them rules out Arabic, and none says that it works. Sejda meets the same missing letters as we do and asks the user. Changing a line on the device, in Arabic too, would be rare.

## The steps

Each could be public by itself.

| Step | What a visitor gets, in plain words | What it takes | What it risks |
| --- | --- | --- | --- |
| **1. A line in its own font** | "Click a line and correct it. It keeps its font. If a letter is missing or the line gets too long, we say so." Latin letters, digits and signs | The reader of font programs and the writer of lines from this study, made fit for `packages/pdf-core`. A click on a line in the editor, with a field over it. The check of the result. Golden cases | The refusals, about one change in seven, and more in short files. Links and underlines that no longer fit the words |
| **2. A font for missing letters** | "This font has no Q. Use a similar one for the line?" with a preview | A choice of fonts, with serifs, italics and a narrow one. Their licence and size have to be checked first | It is seen. More to load, so only when it is needed |
| **3. Arabic lines** | The same as step 1, for Arabic | The learned shapes, which need a look through the whole file first. A test by people who read Arabic | A wrong table gives a wrong letter. Text that looks right and copies wrong, as in files today |
| **4. Text that flows on** | A longer sentence, and the paragraph makes room | The blocks of `packages/reading`, new line breaks, hyphens, everything below | Paragraphs taken apart wrongly. **Not recommended:** PDF to Word does it better |

### In the editor

- A third kind of work beside "Text" and "Pages". The pointer shows the lines that can be changed. A click opens a field over the line with its text.
- While typing, each letter that the font lacks is marked, and so is the end of the room. The refusal comes before the save, not after it.
- The changed line is shown on the page at once, drawn by the engine from the file as it will be saved.
- One undo step for each line. The list keeps the line and its new text, not a copy of the file.
- In the order of saving it comes first, before fields, added text and pages, since it goes by the places in the file as it was opened.
- On a scan, the click says that the words are a picture and leads to text recognition.
- On a signed file, one line says before the change that the signature will no longer hold.

### The old word

People will change a price or a name and believe that the old one is gone. The rule should be that of `redact` (D-181). After saving, the tool opens its result and looks for the old line at its place, in the text and in the content. If it is still there, there is no file. If the same word stands elsewhere, on another page, in a bookmark, in the title or in a label for screen readers, the result says so and names `redact`. It must not say that the word is gone from the file.

### Never promise

- "Edit any PDF", or "edit your PDF like in Word".
- That the font always stays the same, or that nobody can see the change.
- That a word is removed from the whole file. That is what `redact` is for.
- That scans can be changed.
- That a signed file stays valid.
- That a changed Arabic text can be copied and searched, where the file's own table is wrong.

## Recommendation

**Build step 1**, on staging first, as a part of the editor and not as a tool of its own. It answers what people expect of "Edit PDF", it needs no new dependency, and its result is either right or refused. Do not wait for step 2, but let the refusal name the missing letter.

Then step 3, as soon as somebody who reads Arabic has looked at 50 changed lines. Step 2 after that, when the count of refusals on staging shows that it is worth the fonts. Leave step 4.

**Before step 1 is public** three things are open: links that lie over a moved word should move with it; the kind of line should be judged from the whole paragraph; and somebody has to try it on ordinary letters and invoices, which our files do not cover.

## Sources

1. https://www.sejda.com/pdf-editor
2. https://www.ilovepdf.com/edit-pdf
3. https://smallpdf.com/edit-pdf
4. https://xodo.com/pdf-editor
5. https://tools.pdf24.org/en/edit-pdf
6. https://kbpdfstudio.qoppa.com/text-content-editing-with-subsetted-fonts/
7. https://www.nutrient.io/guides/web/troubleshooting/content-editor/known-limitations/
8. https://sourceforge.net/projects/stirling-pdf/files/v2.1.0/
