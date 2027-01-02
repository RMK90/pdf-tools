# Building forms

S46, 1 January 2027. A study. There is no page and no tool. `fill-form` fills in a form that somebody else made. The question: can we let people make one, what does it have to be made of so that others can fill it in, and can the fields of a printed form be found without placing each by hand? It is phase 6 of `docs/EDITOR_PLAN.md`, and step 6 of `docs/studies/builder.md`.

**Answer:** yes, in the browser and without a new library. The engine has no call that makes a field, so we write the entries ourselves, in about 310 lines for twelve kinds. Chrome, Edge, Firefox and Acrobat took answers in nearly all of them, and sums came out right in all four. Three things shape the work. **Arabic answers are kept right everywhere, but not drawn right everywhere:** Chrome sets the letters apart, and the file that Firefox saves has no drawing of them. We found no way to mend that from inside the form. **Sums are small scripts:** Safari's engine has no code that would run them, our own tool does not either, and `inspect` takes them out. **Fields can be found:** plain rules found 77% of 380 places on eleven public forms they had not been tried on, with 28 wrong ones, so it is a suggestion to look through and never a finished form. **Begin with placing fields by hand** in the tab "Form" of the editor, without sums. But first mend `fill-form`: the trial found three faults in it, and one of them writes a code word in plain letters.

## Faults in our own tool, found on the way

**All three are mended in S47**, in `fill-form` and in the editor alike: `docs/tools/signing.md`, "Fill in a form". The table says what the study saw in S46.

| Fault | What we saw | Where | Since S47 |
| --- | --- | --- | --- |
| **A code word is saved in plain letters** | The screen shows dots. The saved page shows "geheim" for everyone to read, in Chrome too. Chrome, Edge and Acrobat draw stars or dots | `Appearances.write` in `packages/pdf-core/src/forms/index.ts` makes stars, sees that the engine can write them, and then lets the engine draw the value instead | Never written, and one that the file had is taken out |
| **A chosen entry of a drop-down is not drawn** | We chose "Germany". The file holds it, and the field is drawn empty. In the form of our own fixtures the field has no drawing at all, after the first and after the second save. With Arabic entries it is right, since we draw those ourselves | The same place: `widget.update()` draws nothing when the engine has not seen a change | Drawn at every save, as the entry that people read |
| **Frame and background go** | After an Arabic answer, and after any choice in a list, the field is bare text on the page | `writeAppearance` in `forms/appearance.ts` draws only the text, not what `MK` and `BS` say | Drawn by `frame.ts`, all five kinds, turned too |

`node scripts/spikes/forms/our-looks.ts <made/kinds-en.pdf>` showed the first two. Readers that draw fields anew may hide the second. We did not look how many public forms meet it. With "Make answers permanent" the code word would have become a part of the page. That followed from the code; a test holds it now.

## The kinds, and what people make with them

The uses are general knowledge and not from a source. "Counted" is from the 22 public forms below.

| Kind | Made for | In the file | For us |
| --- | --- | --- | --- |
| **Text, one line** | Names, numbers, nearly everything. 528 of the 815 places counted are for text | `Tx` | Step 1 |
| **Text, several lines** | Addresses, reasons, remarks | `Tx` with a flag | Step 1 |
| **Comb**, one cell a letter | Postcodes, tax numbers, French and Austrian forms | `Tx`, a flag and a length | Step 2, since the finder meets them |
| **Date** | Birth, travel, signature | `Tx` with two scripts | Step 3. Before that plain text with a hint |
| **Number with a format** | Amounts | `Tx` with two scripts | Step 3 |
| **Code word** | Hardly anything on paper | `Tx` with a flag | **Not at all.** Chrome, Edge and we save it readable in the file, and Firefox does not save it |
| **Box to tick** | Yes, consent, several of many. 257 counted, with the next kind | `Btn` | Step 1 |
| **One of several** | Yes or no, sizes | `Btn`, one field with several places | Step 1 |
| **Drop-down** | Countries, departments | `Ch` | Step 1 |
| **List** | Several of many | `Ch` | Later. Boxes to tick do the same and can be printed |
| **Button** | Clear, print, send | `Btn` with an action | Clear only, later. **Never one that sends:** the answers would go to an address in the file |
| **Place for a signature** | Certificates | `Sig` | With phase 7. Until then a line to sign on |
| **Barcode of the answers** | Forms that are printed and scanned again | A text field that Acrobat draws as a barcode | Not recommended. We did not make one |

Every field can also be required, read-only, limited in length, and carry a **help text** (`TU`). That is what a screen reader says, and what our own tool shows as the name.

## What others offer

Read on 1 January 2027, public pages only, through a service that reads a page and answers questions on it. **Nothing was tried:** no account was made and nothing was uploaded. "Not said" means that the page does not say it. Prices stand here only from the maker's own page.

| | Kinds of fields | Finds fields | Account | Paid, or limited | Where the file goes |
| --- | --- | --- | --- | --- | --- |
| Acrobat [1][2] | No list on these pages. Sums, checks of an answer and scripts are named | Yes: "automatically recognizes static form fields" | Not said | "Create, fill, sign, and send forms" is in all three plans: $14.99, $19.99 and $24.99 a month, bound for a year. Without the year $24.99, $29.99 and $34.99 | Not asked |
| Sejda [3][4] | Text, several lines, one of several, boxes, drop-down, signature | Not said | None: "no signup" | 3 tasks an hour, 200 pages or 50 MB. Elsewhere on the same page 20 pages. $5 a week, $63 a year | Uploaded, "deleted after 2 hours" |
| PDF24 [5] | The same, lists and buttons | Not said | "No registration required" | Free, with ads | Edited in the browser, but "our server creates the finished PDF". Deleted after one hour |
| iLovePDF [6][7] | Text, boxes, one of several, lists, drop-down, signature | **Yes, with AI, and only in Premium** | Not said | Premium is $7 a month, or $48 a year | Uploaded, deleted after 2 hours |
| Jotform [8][9] | Text, boxes, one of several, drop-down, date, signature | It "will then detect all the form fields in your PDF file". Whether that means lines on paper, the page leaves open | **Yes**: "log in to your Jotform account" | Free: 5 forms, 100 answers a month. Then from $39 a month | Its servers |
| Formester [10] | Text, several lines, boxes, one of several, drop-down, date, signature | Not said | "No signup" | Free, 10 MB and 50 pages | "Your file never leaves this tab" |
| PDFgear [11] | Text, boxes, one of several, drop-down | Not said | Not said | Free, 100 MB | "Processed locally in your browser" |
| Syncfusion [12] | The widest of the free ones: also date, code word, buttons, barcode | Not said | "No sign-up needed" | Not said | "Runs directly in the browser" |

- **Placing fields by hand is free in many places**, and two pages say that the file stays in the browser. By itself it sets nobody apart.
- **Finding fields is what costs something:** a plan at Acrobat and iLovePDF, an account at Jotform. The page of iLovePDF does not say where it is done, and we did not look for it at the other two.
- What their forms do with an Arabic answer we do not know.
- Sums we saw named by Acrobat alone.

Acrobat's own finder is not perfect either. A guide of Clemson University [13] says: "Automatic detection may not identify all fields", and it "may identify some fields as the incorrect type".

## What the engine can write

MuPDF fills fields and has no call that makes one. We write the field, its place on the page and its drawing as plain objects. `form.ts` does it for all kinds above but the barcode.

- **We have to draw every field ourselves.** The engine draws nothing for a field that did not change, leaves Arabic entries out of a list, writes dots for an Arabic button, and paints an orange "SIGN" into an empty place for a signature.
- **Size:** forms with six to twelve fields are 6 to 13 KB. Those with a whole Arabic font inside are 91 and 98 KB.
- **Never give a field our own Arabic font.** It looks like the answer to the Arabic question, and is the opposite. Edge and Firefox then write the letters backwards and apart. Acrobat alone used it well. With the ordinary Helvetica, Edge and Acrobat draw Arabic right.

## Filled in by others

Ten made forms: one field of every kind in English and in Arabic, sums, dates, and six for the order of the Tab key. A script filled them in with mouse and keys at the speed of a person, each viewer saved its file with its own means, and the files were opened again and read.

Chrome 159.0.8154.113, Edge 159.0.4402.78, both as installed, with new profiles. Firefox 162.0.1, the one that Playwright brings, with its viewer turned on. Acrobat 26.3.22210.0.

**In Acrobat nothing was saved.** That is a rule of the owner for the program on this computer: files with the read-only mark, nothing stored, closed afterwards. So one can fill in, tab through and see sums there, but what Acrobat would write into a file we do not know. Its values were set through its interface for scripts, not typed. Only the order of the Tab key was tried with keys.

| | Chrome | Edge | Firefox | Acrobat | Our `fill-form` |
| --- | --- | --- | --- | --- | --- |
| Values kept after saving | All | All | All but the code word | Not saved | All |
| Arabic, on the screen | Right order, **letters not joined** | Right | Right | Right, a little small | Right |
| Arabic, drawn in the saved file | Names a font that is not inside. Our engine draws wrong signs | Right | **No drawing at all**, or wrong signs in a list | Not saved | Right, and with the frame since S47 |
| Sums | Right | Right | Right | Right | **None.** The sums stay empty |
| Numbers as "1,234.50" | Yes | Yes | Yes | Yes | No, as typed |
| Dates in five formats | Right | Right | Its own date picker, see below | Right | As typed, not checked |
| Comb | Yes | Yes | Yes, without the lines between | Yes | Yes |
| Required | No mark | No mark | Red edge | Red edge | Red edge |

- **The answer itself was never damaged.** In all saved files the Arabic value is the one that was typed. What differs is the drawing beside it. A reader that draws anew shows it right, one that trusts the drawing does not.
- **An Arabic form filled in with our tool looks right in Chrome.** Chrome keeps the drawing that it finds until somebody changes the field. The file that Firefox had saved it draws anew, with the letters apart, and the list with wrong signs.
- **Firefox puts its own date picker into a date field** (`dates-in-firefox.ts`): on a click the field becomes the browser's. Our script typed 05/03/1990 as day and month into "dd/mm/yyyy" and got 3 May, since the picker takes the month first. It did so with the browser set to American and to British English. Somebody who types without looking gets a wrong date, and the form cannot prevent it.
- **Edge:** Microsoft's own page says "JavaScript forms aren't supported" [14]. The version here did run them, our own line for the tax included.
- Once Acrobat showed a window, "Preparing document for reading", and the keys of that run went astray. The run was repeated and came out as below. It also offered a translation and a summary by its AI assistant. Neither was touched. In the English form the code word stayed empty in Acrobat, and in the Arabic one it did not. We do not know why.

### The order of the Tab key

Six fields in two columns and three rows, written into the file in a mixed order.

| The page says | Chrome | Edge | Firefox | Acrobat |
| --- | --- | --- | --- | --- |
| Nothing | Order of the file | By rows | By rows | Order of the file |
| `/Tabs /R`, rows | By rows, **from the right, in English too** | By rows | By rows | By rows |
| `/Tabs /C`, columns | By columns | By rows | By rows | By columns |
| `/Tabs /W`, order of the file | Order of the file | By rows | By rows | Order of the file |
| `/Tabs /S`, order of the tags | Order of the file | By rows | By rows | Order of the file |
| Rows, and the file reads from the right | By rows, from the right | By rows, from the right | By rows, **from the left** | By rows, from the right |

**So:** write the fields in the order in which people read, say nothing about rows, and mark Arabic files as read from the right. Chrome and Acrobat then follow the file. Edge and Firefox go by rows whatever the file says. In an Arabic form with two fields side by side, Firefox goes the wrong way, and we cannot change it. We tried the mark for Arabic only together with `/R`. When the file gets tags, `/S` belongs to it, because the rules for accessible PDFs ask for it [15], and it did no harm here.

### Safari

**Not tried.** The WebKit that Playwright brings has no PDF viewer: it downloads the file, and shows nothing in a page. Safari itself runs only on Apple's computers.

What is known:

- **WebKit's source** [16]: the one place that looks at scripts of a PDF reads those of the document, not those of fields. It only searches them for a call to print, and runs none.
- A user wrote in 2022 that calculated fields stayed empty on several iPhones and iPads [17]. In 2025 another lost formats and sums after using Safari and Preview, and experts in the forum of Adobe warn of both [18].
- We found no page of Apple that says it. Apple's guide to Preview speaks of typing into fields and of filling in names from the contacts [19].
- In a search result we saw reports to Apple that fields vanish after saving with version 27 of its systems. The pages could not be opened, so this is unproved. **It is the first thing to try on a real Mac.**

Somebody with an iPhone should therefore be expected to see **empty sums**, without a word about why.

## Sums

A sum is a line such as `AFSimple_Calculate("SUM", …)` in the field, and a list of the order in which to work them out. Ours had quantity times price in three lines, a net sum, 15% tax by a script of our own, and a total: 139.48 in Chrome, Edge, Firefox and Acrobat alike.

**What somebody sees where no script runs:** empty fields. So a form with sums has to be worth filling in by hand: the sum fields must take typing. Ours were read-only, as most are, and then nobody can enter a total at all.

**What `inspect` says about our own form:**

| | It names | After its copy |
| --- | --- | --- |
| A form without formats | Nothing | |
| One field of every kind | 4 scripts, and 1 answer: the value that was there from the start | 14 fields, no script |
| Dates | 10 scripts | 6 fields, no format |
| Sums | **30 scripts** | 12 fields, **and no sum is worked out any more** |

It is right to say so, since a script is a script. But people would make a form with us, look at it with us, and read of 30 scripts. Two ways out, both for the owner:

1. `inspect` compares a script with the few that we write, letter by letter, and says "30 scripts that format and add up fields". Never that they are harmless.
2. We write no scripts, and our own tool works out the sums. Then they work nowhere else. Not recommended.

## Finding the fields

**The forms.** 22 public forms that cannot be filled in, one page of each: 8 in English, 5 in Arabic, 2 in Arabic beside German or English, 3 in Italian (two of them with English), 2 in French, 1 in Spanish and 1 in German. All places to write or tick were counted from pictures, once, by Claude and not by a person, and committed **before there was a finder** (`by-eye.json`): 528 for text, 257 to tick, and 30 more with room but without any line or box.

**The finder** (`find-fields.ts`, about 640 lines) draws the page without its letters. What is of one colour and hangs together is an area, and a light rectangle is a cell, however it was drawn. To that come single lines, rows of dots and strokes, brackets, signs of a font that look like a box, and rows of small cells. It uses no model and no data from elsewhere.

**How to read the numbers.** Every second form was used to make the rules, with pictures of each mistake. The other eleven were run **at the end**, and no rule was changed afterwards. Only their line says what the finder is worth. It may still flatter: whoever wrote the rules had counted these eleven by eye before, and so knew what they look like.

| | Places | Right | Found as the other kind | Missed | Wrong, nothing is there |
| --- | --- | --- | --- | --- | --- |
| The eleven forms it was made with | 405 | 389 (96%) | 0 | 16 (4%) | 10 |
| **The eleven it was not tried on before** | **380** | **294 (77%)** | **29 (8%)** | **57 (15%)** | **28** |

Without any line or box it found 3 of 30. It does not look for them.

| New form | Places | Right | Other kind | Missed | Wrong | Why |
| --- | --- | --- | --- | --- | --- | --- |
| Visa, German mission in Iraq | 49 | 49 | 0 | 0 | 6 | Headings in cells with room left |
| Jordan, ministry of energy | 16 | 16 | 0 | 0 | 1 | |
| West Norfolk, licence | 16 | 16 | 0 | 0 | 0 | |
| Planning permission, England | 10 | 10 | 0 | 0 | 0 | |
| Kuwait, ministry of justice | 46 | 44 | 0 | 2 | 2 | |
| Valladolid, school books | 52 | 46 | 0 | 6 | 0 | |
| Saudi university, leave | 20 | 18 | 0 | 2 | 10 | Ten cells for one number, just too wide for a comb |
| Visa, Czech mission | 40 | 31 | 0 | 9 | 1 | Small room beside or under the words of a cell |
| Austria, register of voters | 44 | 31 | 0 | 13 | 3 | Several answers in one cell |
| France, building notice | 48 | 23 | 0 | 25 | 1 | Combs that are open above, boxes with a shadow |
| Dover, volunteers | 39 | 10 | 29 | 0 | 4 | "____" before a word is there to be ticked |

- **Most mistakes repeat.** Two forms hold 54 of the 86 places that were missed or taken for the other kind. In such a form one correction for all alike would save most of the work.
- **A right place is not yet a finished field.** The count says that a field lies on the place. It does not say that its size is good.
- The finder also takes the words beside a place as its name. In the pictures many are right, some are only the end of a sentence, and in Arabic the words can stand in the wrong order. **We did not count them.**
- **Scans were not tried.** The finder needs the lines of the file, not their picture. `drawn-lines.ts` finds lines in a picture, for tables in scans, and could lead there.
- What the project had already would not have done alone: the rules and shapes of `packages/reading` give lines and edges, but not whether an area between them is empty.
- Acrobat's own finder was not held against ours. It changes the open file, and the rule was to leave files alone.

## The steps

It is a part of the editor and not a second tool (`docs/EDITOR_PLAN.md`): the tab "Form" gets a second way, "Add fields". `form-builder` of `ROADMAP.md` is then a page that opens the editor there. Each step could be public by itself.

| Step | What a visitor gets | What it takes | What it risks |
| --- | --- | --- | --- |
| **0. Mend `fill-form`** | Answers that show as they were given, and a code word that stays hidden | The three faults above, each with a test in the bytes and in the picture | Nothing. It is public now |
| **1. Fields by hand** | "Draw a field, give it a name, save." Text in one or several lines, boxes, one of several, drop-down. Required, limit, help text. Copy, line up, order | `form.ts` made fit for `packages/pdf-core`, with golden cases. A layer in the editor to draw and move fields, which drawing and stamps have. A list of the fields in their order, which the keyboard needs too | Crowded on a phone. Names that are given twice join two fields |
| **2. Suggested fields** | "We found 31 places. Look through them." Each can be taken, changed or thrown away, and all alike together. Combs | The finder, made better on new forms, and counted again on others that nobody has looked at before | People trust it and send a form with a missing field. So it never saves by itself |
| **3. Formats and sums** | Dates, amounts, sum, product and share of a field | The few scripts, never a free one. The words of `inspect`. A note beside each sum: "Some apps leave this empty. People can type it" | Empty sums on iPhones. The date picker of Firefox |
| **4. A form from nothing** | A page with questions, from a layout | The builder's engine that sets text on pages, and its layouts | Waits for the builder |
| **5. Tags for screen readers** | Forms that can be used without seeing them | The tags of phase 9. The help text is there since step 1 | We may not say "accessible" before somebody has tried it |

**Why not begin with step 2?** It is the one that others sell. But what it finds has to be corrected, and step 1 is the place where that is done.

### Built once and shared

- **The engine that sets text** (`shapeText`) draws names, entries and the first value. `writeAppearance` has to learn frame, background and comb in step 0, and the builder of fields then uses the same code. Two ways of drawing a field would part soon.
- **Saving:** new fields come after changes of text and before pages are moved. A field on a page of another file needs its line in `sourcesOf`, and fields with the same name from two files must not join.
- **The builder** starts from a layout. A layout with fields is step 4.
- **Editable data:** a form needs none. Its fields are in the file and can be read again.

### Recommendation

Step 0 at once, as a correction. Then step 1 on staging, and step 2 as soon as it stands, because only both together save work. Step 3 after the owner has chosen what `inspect` says, and after somebody has opened such a form on an iPhone. Before step 1 is public, somebody who reads Arabic should fill in an Arabic form in Chrome and say whether the letters apart are bearable. If not, the page should name a better way to fill it in: our own tool.

### Never promise

- "Finds all fields", or a share of them
- That a form works, or looks the same, in every app
- That sums are worked out everywhere
- That an Arabic answer looks right in the reader of whoever fills it in
- That a required field has to be filled in. The mark is a wish to the reader, and we did not try who keeps to it
- That a code word in a form is protected
- That a form is accessible, official or accepted

## What was not done

- **Safari, Preview, iPhones and Android phones:** nothing tried.
- **Acrobat:** nothing saved, so nothing known about its files. Values not typed, but set.
- No tool of another maker was used.
- No form was filled in by a person, and no screen reader was used.
- No names of found fields were counted, no scans tried, no time taken.
- The 22 forms are what a search found, mostly of public bodies. Forms of schools, clubs and firms may be drawn differently. They were counted once, by Claude, and nobody has checked the count.
- `/Tabs` left out together with the mark for Arabic, a barcode, and forms of more than one page were not tried.
- Fields in files with a signature, and what `compress`, `merge` and `redact` do to new fields, were not looked at.

## The scripts

In `scripts/spikes/forms/`. `<folder>` is any folder for the results.

| Command | Shows |
| --- | --- |
| `node scripts/spikes/forms/make.ts <folder>/made` | Writes the ten forms, and a picture of each |
| `node scripts/spikes/forms/browsers.ts chrome\|msedge\|firefox <folder> [<form>]` | Fills them in with an installed browser and saves them |
| `powershell -File scripts/spikes/forms/in-desktop-reader.ps1 -Folder <folder>` | The same in Acrobat, read-only, where it is installed |
| `node scripts/spikes/forms/our-tool.ts <folder>` | The same in `fill-form` as built, in three browsers. `pnpm build` first |
| `node scripts/spikes/forms/read.ts <pdf>…` | Values, and the words that are drawn, of saved forms |
| `node scripts/spikes/forms/dates-in-firefox.ts <folder>` | The date picker of Firefox |
| `node scripts/spikes/forms/our-looks.ts <folder>/made/kinds-en.pdf` | Two faults of `fill-form` |
| `node scripts/spikes/forms/inspected.ts <folder>/copies <pdf>…` | What `inspect` says, and its copy |
| `node scripts/spikes/forms/fetch.ts` | Fetches the public forms, and says which have no fields |
| `node scripts/spikes/forms/count.ts [--half=first\|second] [--names] [--pictures=<folder>]` | The finder against the count by eye |

## The public forms

Fetched on 1 January 2027 into `spike-files/s46-forms/`, which is not in Git. They were used to count and are not passed on. **We looked for no licence**, and most name none. Those of `gov.uk` are usually under the Open Government Licence. `addresses.txt` in the folder of the scripts has all addresses that were asked, also those with fields or no longer there.

| Form | Size | Address |
| --- | --- | --- |
| Verona, goods for events | 516 KB | https://www.comune.verona.it/content/download/8531/178759/file/Modello_richiesta_nolo_materiale_per_manifestazioni_-_2025_(1).pdf |
| France, building notice (cerfa 13404) | 159 KB | https://www.cantal.gouv.fr/contenu/telechargement/5118/64922/file/FormulaireCerfa13404-01_DeclarationPrealableTravaux_CodeUrbanisme_cle256c88.pdf |
| Ottawa, Italian certificates | 578 KB | https://ambottawa.esteri.it/wp-content/uploads/2025/06/modulo_richiesta_certificati_comune-UPDATE-2023_NOV.pdf |
| Jordan, ministry of energy | 368 KB | https://www.memr.gov.jo/ebv4.0/root_storage/ar/eb_list_page/e3a4f891-609b-4533-a992-4de2c9d5ca35.pdf |
| England, permission in principle | 220 KB | https://assets.publishing.service.gov.uk/media/5b06d04440f0b67320446b6a/Form037_england_en.pdf |
| Visa, German mission in Iraq | 248 KB | https://irak.diplo.de/resource/blob/1349174/5a685cb3b1640a5c51ff4d5f424cda32/antragsformular-schengen-ku-de-ar-data.pdf |
| France, register of voters (cerfa 12670) | 291 KB | https://brignais.com/wp-content/uploads/cerfa_12670-02-election-municipale.pdf |
| Planning permission, England | 837 KB | https://assets.publishing.service.gov.uk/media/65c6133a14b83c000ea715e8/App_Form_-_04_-_Application_for_Planning_Permission.pdf |
| Perth, Italian civil records | 232 KB | https://consperth.esteri.it/wp-content/uploads/2025/06/Modulo-richiesta-atti-di-stato-civile-ai-comuni-italiani.pdf |
| Dover, volunteers | 52 KB | https://www.dover.nh.gov/Assets/government/city-operations/1form/executive/human-resources/volunteer-program/CityofDover.VolunteerApplication.pdf |
| El Paso, volunteers | 27 KB | https://elpasotexas.gov/assets/Documents/CoEP/Environmental-Services/Forms/Volunteer-Application.pdf |
| West Norfolk, licence | 346 KB | https://www.west-norfolk.gov.uk/download/downloads/id/1132/premises_licence_transfer_application_form.pdf |
| Hull, householder application | 274 KB | https://hull.gov.uk/downloads/file/3602/HouseholderApplication.pdf |
| Visa, Czech mission | 413 KB | https://mzv.gov.cz/file/3846682/Arabic_and_English.pdf |
| Florida, liability release | 29 KB | https://SFWMD.gov/sites/default/files/documents/form_1165_liability_release_parent_guardian.pdf |
| Valladolid, school books | 122 KB | https://www.valladolid.es/en/actualidad/noticias/ayuda-material-escolar-curso-2023-2024.files/855749-Solicitud%20de%20ayuda%20material%20escolar%202023-2024.pdf |
| Saudi university, staff card | 148 KB | https://seu.edu.sa/media/1117931/نموذج-طلب-إصدار-بطاقة-الجامعه013.pdf |
| Saudi university, leave | 317 KB | https://seu.edu.sa/media/1117932/نموذج-حسم012.pdf |
| England, lawful development certificate | 1205 KB | https://assets.publishing.service.gov.uk/media/67dbf586cb8c6838d74b4f7f/LDC_application_template.pdf |
| Austria, register of voters | 386 KB | https://www.bmi.gv.at/412/europawahlen/europawahl_2004/files/gelb_blatt1.pdf |
| Saudi ministry of health, permit | 917 KB | https://www.moh.gov.sa/Documents/17-3-2025.pdf |
| Kuwait, ministry of justice | 153 KB | https://www.moj.gov.kw/ar/Documents/HeadOffice/Perusal-Request.pdf |

## Sources

All read on 1 January 2027.

1. https://www.adobe.com/acrobat/pricing.html
2. https://www.adobe.com/acrobat/how-to/create-fillable-pdf-forms-creator.html
3. https://www.sejda.com/pdf-forms
4. https://www.sejda.com/pricing
5. https://tools.pdf24.org/en/pdf-form-editor
6. https://www.ilovepdf.com/blog/pdf-forms-fillable-pdf-tool-ai-detect (11 May 2026)
7. https://www.ilovepdf.com/pricing
8. https://www.jotform.com/fillable-pdf-form-creator/
9. https://www.jotform.com/pricing/
10. https://formester.com/tools/fillable-pdf-creator/
11. https://www.pdfgear.com/create-fillable-pdf/
12. https://www.syncfusion.com/free-tools/online-pdf-form-designer/
13. https://www.clemson.edu/accessibility/digital/guides/pdf/remediation/forms.html
14. https://learn.microsoft.com/en-us/deployedge/microsoft-edge-pdf
15. The Matterhorn Protocol 1.1, checks 28-008 and 28-009, from the summary of a search and not read itself
16. https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebKit/WebProcess/Plugins/PDF/PDFScriptEvaluation.mm
17. https://community.adobe.com/t5/acrobat-reader-discussions/pdf-document-with-calculated-fields-does-not-calculate-in-ios/m-p/13203668
18. https://community.adobe.com/questions-9/fillable-form-field-properties-disappear-after-i-open-the-pdf-outside-of-acrobat-1302027
19. https://support.apple.com/guide/preview/fill-out-and-sign-pdf-forms-prvw35725/mac

Not read, because the sites refused: the help pages of Adobe on fields and barcodes, and the forum of Apple's developers. Two pages of Smallpdf gave only their title.
