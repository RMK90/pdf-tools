# A builder for the documents people make again and again

> **Decided after this study** (D-263, `docs/EDITOR_PLAN.md`): the builder is the editor started from a layout, not a second tool. One way keeps editable data in a PDF, where the study advises a file beside it. The kit carries signature and stamps too. What the study found about the risks of both still holds.

S45, 31 December 2026. A study. There is no page and no tool. People make the same few documents over and over: a letter, an invoice, a receipt, a CV. The question: what would a builder for them need, how could such a document be opened again without an account, and where should we begin?

**Answer:** it can be built, in the browser and without a new library. We have the parts that set text, write fonts and make Word files. What is missing is one part that puts blocks on pages, and a trial of it in about 110 lines set letters and invoices of up to four pages in English and Arabic. To open a document again, the person keeps **a file beside the PDF**, not data inside it. The same kind of file, without the content, is the kit with logo and address. **Begin with the letter on one's own letterhead:** it has no table, no sums and no tax law, and needs the kit. Quotation, delivery note and receipt come next. The invoice comes after them, with a plain limit in its first answer: in several countries a PDF is no longer enough between businesses. Never "compliant", never "legally valid".

## The kinds, and how they are usually laid out

From the pages named, and where no number stands, from general knowledge and not from a source.

| Kind | Usual parts, from top to bottom | What repeats from one to the next | What it asks of the engine |
| --- | --- | --- | --- |
| **Letter**, personal or of a company | Letterhead or sender, date, address, greeting, paragraphs, closing, room for a signature, enclosures [1]. All at the start side, or date and closing from the middle [1] | Letterhead, closing, signature | Paragraphs over several pages |
| **Cover letter** | A letter of one page | Sender | The same |
| **CV** | Name and contact, then sections with dated entries. One column, or a narrow one beside a wide one. Often a photo | Nearly everything | Two columns, dates beside text, entries that stay whole |
| **Invoice** | Letterhead, customer, number, dates, table of items, sums, tax, how to pay, terms [2] | Letterhead, bank details, terms, often the customer | A table over several pages, sums |
| **Quotation** | An invoice without the duty to pay: valid until, terms, room to accept | As for the invoice | The same |
| **Delivery note** | Both parties, dates, goods and quantities, usually no prices, often a signature of the receiver [3] | Letterhead | The same table with fewer columns |
| **Receipt**, «سند قبض» | Number, date, amount in digits and in words, from whom, for what, how it was paid, signatures, stamp [4] | Letterhead, stamp | One small page, often two on a sheet |
| **Memo, notice, circular** | Title, to, from, date, subject, a few paragraphs | Letterhead, list of receivers | Paragraphs, lists, large letters for a notice |
| **Sign-up sheet** | Title, a line of explanation, an empty table | The table | Empty rows down to the end of the page |
| **Form to fill in** | Title, labels with fields, boxes to tick, room to sign | Letterhead, consent text | Real form fields, which our engine fills but no tool of ours makes |

Three families come out of it: **papers with a table** (invoice, quotation, delivery note, receipt, sign-up sheet), **papers with running text** (letters, memos, notices) and **the CV**, which is a design of its own. In the first the person fills in fields. In the second the person writes freely, and needs bold words and lists in the middle of it.

## What others offer

Read on 31 December 2026, public pages only. **Nothing was tried:** no account was made and nothing was uploaded. "Not said" means that the page does not say it. A price stands here only where the maker's own page gave it.

| | Makes | Account | Paid, or limited | Open it again later | Where the data go |
| --- | --- | --- | --- | --- | --- |
| Invoice-Generator.com [5] | Invoices | "No signup required" | Nothing said to be paid | Not said | Not said |
| PDF24 [6] | Invoices, also as ZUGFeRD and XRechnung | "No registration required" | Free, with ads | Not said | Made on its servers, deleted after one hour |
| Shopify [7] | Invoices | None, but the invoice comes to an email address | Free | Not said | Not said |
| Zoho [8] | Invoices | To "save online" | Not said | With the account | Not said |
| Invoice Home [9] | Invoices | Sign up is offered | Free up to $100 invoiced in 30 days, with a watermark. $5 a month without | In the account | Its servers: "unlimited storage" |
| Tradelle [10], Arabic too | Invoices | None | Free, no watermark | Sender and logo in the storage of the browser | "On your device" |
| Qoyod [11], Arabic | Invoices as PDF, Word and Excel | None | Not said | The last invoice, in the same browser | Stays in the browser |
| Jotform [12][13], Arabic too | Forms, and PDFs from their answers | Yes | Free: 5 forms, 100 answers a month, its branding. More is paid | In the account | Its servers |
| Canva [14][15] | Nearly everything, from templates | Not said on these pages | Free: one brand kit with three colours. Pro: $18 a month, five kits | In the account | Its servers |
| resume.io [16] | CVs | Not said | Free: "only in TXT format". $2.95 for 7 days, then $29.95 every 4 weeks | In the account | Not said |
| Novoresume [17] | CVs, letters | Not said | Free: one page, its branding on the PDF. Prices not in the text | In the account | Not said |
| FlowCV [18] | CVs | "Only required when you want to save your progress, download your PDF" | One CV is free, more are Pro | In the account | Its servers |
| StylingCV [19], Arabic | CVs | Yes | One free PDF a month. Prices not on this page | In the account | Not said |
| Europass [20] | CVs, letters | None as a guest | Free, by the European Union | **From its own PDF** | Kept for 48 hours for guests |
| OpenResume [21], open source | CVs | None | Free | Reads a PDF by guessing its parts | Stays in the browser |
| Reactive Resume [22], open source | CVs, as PDF, Word and JSON | Yes, or a server of one's own | Free | In the account, or from its JSON file | Its servers |
| Sejda [23] | Form fields, also from an empty page | None for free use | 3 tasks an hour, 200 pages or 50 MB | From the PDF, as fields | Uploaded, deleted after 2 hours |
| Formester [24] | Form fields, also from an empty page | None | 10 MB, 50 pages | Not said | "Never leaves this tab" |

**Where they ask.** For invoices most ask for nothing, and the account comes with saving. For CVs the account or the price comes at the download, after the work is done. A kit with logo and colours is a paid point at Canva: five instead of one.

**What nobody here offers together:** no account, the file on the device, and a document that can be opened again on another computer. Those that keep it in the browser lose it with the browser. Europass and Reactive Resume give a file that can be opened again, and the first does it with the PDF itself.

**For receipts in Arabic we found no builder at all.** A search for «سند قبض» with "make online" gave templates to download as Word, Excel or PDF, one of them [4] only for a name, a mobile number and an email address.

## What people search for

**What we had:** the suggestions of Google for 25 English phrases (`hl=en gl=us`), 24 Arabic ones (`hl=ar gl=sa`) and 6 more for Egypt, fetched on 31 December 2026, and the titles of the pages that a web search gave for eleven phrases. **What it cannot show:** how often anything is typed. The two countries stand for all visitors, which they are not. The web search was one for the United States, also for the Arabic phrases.

| Kind | English: suggested | Arabic: suggested |
| --- | --- | --- |
| Invoice | "invoice generator free no sign up", "create invoice online free pdf", "invoice maker app" | «انشاء فاتورة مجانا»، «نموذج فاتورة word»، «فاتورة pdf». Many more are for a **tax or electronic** invoice: «انشاء فاتورة ضريبية»، «انشاء فاتورة الكترونية» |
| Quotation | "quotation maker online free" | «نموذج عرض سعر pdf»، «word»، «قابل للتعديل» |
| Receipt | "receipt maker free no watermark". Also "receipt generator brands" | «سند قبض pdf»، «word»، «جاهز للتعديل»، «جاهز للطباعة». Also official ones: «سند قبض ناجز» |
| CV | "resume builder free no sign up", "cv maker free download", "cv maker cancel subscription" | «انشاء سيرة ذاتية مجانية»، «عمل سيرة ذاتية مجانا pdf»، «ats», with AI |
| Cover letter | "cover letter generator free", mostly with AI | «رسالة تغطية جاهزة بالعربي word» |
| Letter | "formal letter template word", "business letter template google docs" | «نموذج خطاب رسمي جاهز word»، «خطاب رسمي لجهة حكومية» |
| Letterhead | "letterhead maker online free", "letterhead template word" | «تصميم ورق رسمي للشركات»، «word مجاني» |
| Delivery note | "delivery note template excel", "word", "pdf" | «سند تسليم بضاعة word»، «نموذج استلام وتسليم» |
| Memo, notice, sign-up sheet | "memo template word", "notice template for work", "sign up sheet template google docs" | «مذكرة داخلية نموذج»، «تعميم» names decrees, not documents to make |
| Forms | "create fillable pdf online free", "from word" | «انشاء ملف pdf قابل للتعبئة» |

- **"Maker" and "generator" go with invoices, receipts, quotations and CVs. "Template" goes with letters, memos and delivery notes**, and there with "Word". Who looks for a template wants a file to change in a program that they have.
- "No sign up", "no watermark" and "cancel subscription" are typed by people themselves. That is what we would answer.
- In Arabic "Word" and «قابل للتعديل», "can be edited", stand beside nearly every kind. A builder that gives a PDF alone misses that.
- "Receipt generator brands" asks for receipts that look like those of shops. We should offer no layout that imitates one.

## Opening it again without an account

### Where the data can be

Measured with `carry.ts`: a made PDF of two pages, 82 bytes of data at four places, our own `inspect`, and the engine call behind each tool. "Kept" means that the builder would find the data again.

| | Attachment | Private entry of a program (`PieceInfo`) | Properties (XMP) | An entry of our own in the catalogue |
| --- | --- | --- | --- | --- |
| `inspect` names it | Yes, as `invoice.json` | Yes, as a private note of "Builder" | Yes, with its text | **No** |
| The copy that `inspect` makes with its own choices | Gone | Gone | Gone | **Still there** |
| `compress` | Kept | Kept | Kept | Kept |
| `compress`, properties removed | Kept | Gone | Gone | Kept |
| `metadata`, another title | Kept | Kept | Gone | Kept |
| `metadata`, everything removed | Kept | Gone | Gone | Kept |
| `protect`, `unlock`, `crop`, `flatten` | Kept | Kept | Kept | Kept |
| `sign`, `add-text`, `watermark`, `page-numbers`, `edit-pdf` with no page moved | **Kept, but the page has changed** | the same | the same | the same |
| `merge`, `split`, `reorder`, `rotate`, `delete-pages`, `extract-pages`, `edit-pdf` with a page moved | Gone | Gone | Gone | Gone |
| `redact` | Gone | Gone | Gone | Gone |

A file **beside** the PDF is not in this table, because nothing that happens to the PDF touches it. It can only be lost.

- The fourth place is the one that nobody finds. `docs/tools/inspect.md` says that such entries are not named. It must not be ours.
- After `merge` or a moved page the way back is lost without a word.
- After `crop` the drawing of the page is the same, and the page is not. A fingerprint has to take in the size and turn of each page, and its notes and fields.

### What data inside the PDF means for the person

A builder's PDF is made to be sent. Whoever gets it gets everything in it.

- **It can hold what the page does not show:** the price of an earlier draft, a line that was taken out, a note, the saved list of customers. So such data may hold only what the finished pages show. Never a history, never fields that are filled in and not printed.
- **It makes the parts easy to take out.** A signature on a page is a picture that can be taken out too, but data for editing hand it over whole, with a transparent ground and beside the text it stood under. A signature never goes into them.
- **It makes the document easy to change.** Any PDF can be changed, but not by opening it, typing another amount and saving.
- **It grows old.** Another tool of ours can write on the pages and leave the data as they were (the table above). Opened again, the builder would show the document without the signature or the added line. So the data need a fingerprint of the pages, and a sentence when it no longer fits: "This PDF was changed after it was made here. What was added is not in the version you can edit."
- **Others do it.** LibreOffice can put the ODF file into the PDF [35], draw.io a copy of the diagram [36], Europass reads its own PDFs again [20]. In the first two it is a switch that the person sees.

**The advice:** a file beside the PDF, as the usual way. Two buttons at the end: "Download PDF", to send, and "Save to edit later", to keep. The second file is plain, says in its name what it is, and never leaves the device unless the person sends it. The data inside the PDF come later, if people ask for them, as a switch that is off, with the words "Whoever gets this PDF can open and change it". Then as an ordinary attachment, which many viewers list and our own `inspect` names and removes. **Never in a place that `inspect` does not see.** We would be hiding data in files, with a tool on the same site that promises to find such things.

A third way needs no new file at all: **a Word file beside the PDF.** The writer exists: the eight trial documents went through it by the contract `DocumentBlocks`, and every word was in the file (`to-word.ts`; Word itself did not open them). It can be edited anywhere, for years, without us, and it is what many of the searches above ask for. It does not come back into the builder, though: we have no reader of Word files that gives blocks.

### The kit

What stays the same from one document to the next, in one file that the person keeps and drops in: name, address, tax number and bank details as text, the logo, paragraphs such as terms and closings, the look (font, colour, layout), the next number.

- **A file and not the storage of the browser.** The storage is lost with the browser and is there for the next person at a shared computer. D-130 lets us store ids of tools and nothing else, and the privacy page says so. Tradelle and Qoyod do store the sender's data in the browser. A drawn signature is already saved as a file (D-242), and the kit is the same thought with more in it.
- **One format for both.** The kit is a document without its content, so "Save to edit later" and "Save my details" can write the same kind of file. A ZIP of one JSON file and the pictures would do: we write and read ZIPs, and the person can open it and see what is inside. The JSON has a version number, and whatever reads it checks every field and every size, as with any file from outside: a kit can come from a stranger. It may hold no address to load from and no HTML.
- **The signature and the stamp are the difficult part.** A file with name, address, bank details, signature and stamp is all that somebody needs to write a letter in another's name. So they are not in the kit by default. The person can add them, with one line that says what it means, and then a password should be offered. Our encryption is that of PDF, inside of the engine. A kit with a password would need the browser's own (`crypto.subtle`, no dependency), and a forgotten password means a new kit. Nobody can help, and the page says so. In the first version the signature stays out: `sign` is one step further, and the drawn one is a PNG already.
- **The number of the next invoice** can be in the kit only as a proposal. Two computers with the same kit give the same number twice.

## The engine that sets text on a page

### What we have

| | Where | What it lacks for a builder |
| --- | --- | --- |
| Shapes text, joins Arabic, orders mixed lines, breaks lines | `packages/pdf-core/src/text/shape.ts` | One size and one weight for a whole call. Lines always 1.6 high. No even right edge, no underline, no hyphens |
| Breaks lines to a width, finds the direction | `text/wrap.ts` | The same |
| Writes letters into a PDF with a part of the font, and so that text can be copied and searched | `text/font-sheet.ts` | Nothing |
| Loads fonts | `text/fonts.ts`, `text/font-files.ts` | Regular and bold of one sans for each script. No serif, no italic |
| Places text, pictures and lines on pages that exist | `stamp/index.ts` | No table, no flow, no new page |
| A document as blocks: headings, paragraphs with runs, lists, tables with joined cells and borders, pictures, headers and footers | `packages/reading/src/blocks.ts` | A page is a page of a PDF that was read. A flowing document needs the same blocks without it |
| Writes those blocks as a Word file | `packages/pdf-core/src/docx/write/` | Nothing for the kinds here, see below |
| Reads PDFs back, compares pictures | `packages/reading`, `packages/golden` | Nothing: this is how such a tool would check itself |

**The gap is one part: from blocks to pages of a PDF.** Everything before and after it exists.

### Who else needs it

- **Lane C of this session**, changing a line of a file, needs one line in the font of that file, its width, and a fit. No blocks, no tables, no pages. It shares the measuring, not this part. Its later steps, a similar font and Arabic lines, want the same fonts as a builder: serif, italic, narrow. Whoever adds them first adds them for both.
- **`office-to-pdf`** (Phase 2, on a server by plan) is the large version of the same: a reader of Word files in front of this part. `docs/studies/office-to-pdf.md` says what that takes. A setter made for a builder is a beginning of it, and not more: it sets what we lay out, not what Word did.
- **`edit-full`** (Phase 4), paragraphs that flow in the editor, needs the runs and the line breaks, not the tables.

### Four ways

| Way | Tried | What came out |
| --- | --- | --- |
| **A. The whole document as HTML**, set by MuPDF, its letters taken from there and written by us | Yes, `as-html.ts` | **Letters are good**, with an even right edge, in Arabic too. **Tables are not:** widths in percent do nothing (in points they do), the columns are not mirrored in Arabic, the head does not come again on the next page, and a row at the end of a page loses its lines |
| **B. Our own blocks**, each text set by `shapeText` | Yes, `by-blocks.ts`, 110 lines | Tables with widths, mirrored in Arabic, the head on every page, whole rows, "Page 2 of 4". Paragraphs go on to the next page with two lines at least. Not there: bold words in a line, an even edge, lists, columns |
| **C. The browser** lays out, we read the places | No | Each browser breaks lines in its own way, so the same document would differ, and our golden files with it |
| **D. A library** | No | Typst: made for this, says that it sets right to left [39]. Its package for browsers has 28.4 MB unpacked. pdfmake, MIT: right to left has been asked for since 2015 and is open [40]. Each would bring a second engine that writes PDFs |

Eight documents were set in both ways: letters of 3 and 12 paragraphs and invoices of 6 and 60 lines, in both languages. Our own reader got every word back, but for one number, see below. A file has 8 to 58 KB. The engine held 207 MB after all of them.

**The advice is B, with a paragraph as in A.** `shapeText` already asks the engine for each line. Asked for a whole paragraph with runs, it can give bold words and an even edge, which the trial A shows. Tables, pages, heads and footers stay ours. It needs, in this order: runs, line height and an even edge; blocks on pages; tables; lists; two columns.

### A fault that an invoice would meet at once

"2026-17" after Arabic words stands as **17-2026** on the page. That is no error of ours: the rules of Unicode for mixed text ask for it, since the digits follow Arabic letters. Nobody wants it in the number of an invoice. When the same number begins a new line that we broke, it stands as 2026-17, because each of our lines is ordered by itself. In the long Arabic letter both stand on the same page. Our reader then reads it as 17-2026.

So a builder has to wrap numbers, dates, telephone numbers and bank accounts in the signs that hold them together (U+2066 and U+2069). Tried: with them it stands as 2026-17. A field "Number" can do that by itself. In free text it needs a rule. **`add-text` breaks lines with the same code**, so there too the order of such a number depends on where the line breaks. That is worth a look of its own, outside of this study.

## Fonts

We have Vazirmatn and Noto Sans, regular and bold. For letters and CVs people expect a serif as well, and italics. Sizes in KB, in brackets with Brotli, measured with `fonts.ts`. All are under the OFL 1.1, read in each font's `OFL.txt` [38].

| Font | One weight | Scripts | Every Arabic word read back | Remarks |
| --- | --- | --- | --- | --- |
| Noto Sans (have it) | 629 (228) | Latin, Greek, Cyrillic | | Italic 642 (234) |
| **Noto Serif** | 505 (187) | The same | | Bold 507 (197), italic 534 (210) |
| Source Serif 4 | 330 (83) | Latin, Greek, Cyrillic | | |
| Caladea | 77 (35) | Latin | | As wide as Cambria. Digits of different widths, bad in a table |
| Vazirmatn (have it) | 127 (59) | Arabic, Latin | Yes, but for the number above | |
| **Amiri** | 421 (160) | Arabic, Latin | Letter yes. In the invoice «ريال» came back as «ر يال», 6 of 6 times | Bold 404 (151). A book face, drawn smaller: it needs a larger size beside Noto Serif |
| Noto Naskh Arabic | 200 (79) | Arabic, Latin | **No: 25 of 150** | Dots are signs of their own, as S10 found |
| Scheherazade New | 327 (134) | Arabic, Latin | 140 of 150: «إ» and «أ» are lost | Reserved font name |
| IBM Plex Sans Arabic | 227 (81) | Arabic, Latin | Yes | Reserved font name |
| Cairo | 94 (40) | Arabic, Latin | Yes | A face for headings |

Greek and Cyrillic are from general knowledge of these fonts. The script looked only for the letters of our languages, Persian and signs of money.

- **The advice: Amiri with Noto Serif**, five files, 2.4 MB, 0.9 MB packed, loaded only when somebody chooses the serif. Noto Sans Italic comes with the first tool that has italics. Before that the gap in «ريال» has to be understood: it is our reader's judgement, and other programs may see it alike.
- Only the letters used go into the PDF. The OFL allows that, as a part of a font too (questions 1.11 and 1.12 of its FAQ [37]).
- A font with a **reserved name** may not be served changed under that name (question 2.6). A smaller file for the web is a change. So fonts without one are better: all in the table but two.
- **The new sign of the Saudi riyal (U+20C1)** is in Noto Naskh Arabic and Scheherazade New alone, and not in the fonts we have. A builder writes «ريال» or SAR.
- Arabic has no italics. The button has to be off there, not to do something else.
## Invoices: what we could never say

An invoice is a document of tax law, and each country has its own. Read on 31 December 2026:

| Where | What the source says |
| --- | --- |
| European Union [25] | A full VAT invoice needs among others a sequential number that identifies it, the VAT number of the seller, names and addresses of both, quantity and kind, unit price without tax, rate and amount of tax, and a set wording for special cases |
| United Kingdom [2] | A unique number, both names and addresses, what is charged for, the date of supply and of the invoice, the amounts, VAT if it applies |
| Germany [26][27] | A PDF by email has been no electronic invoice since 2025, but an "other invoice". Between businesses electronic ones become a duty on 1 January 2027 above a turnover of 800,000 euros, and on 1 January 2028 for the others. Small amounts up to 250 euros and small businesses are exempt |
| France [28] | Large and middle-sized companies issue electronic invoices since 1 September 2026, small ones from 1 September 2027. All must be able to receive them |
| Saudi Arabia [29][30] | Those who are subject to VAT must issue invoices from an electronic system that meets the rules, since 4 December 2021. Handwritten ones do not count. Simplified invoices need a QR code. In the second phase, in waves since January 2023, the form is XML or PDF/A-3 and the system is connected to the authority |
| United Arab Emirates [31] | "Unstructured invoice formats such as pdf, word document, images, scanned copies and emails are not eInvoices". By the press the duty begins on 1 January 2027 for large companies [32] |

This is not a full list, and no lawyer has read it. The German ministry's own page did not answer on that day, so the source is a chamber of commerce and a maker of accounting programs.

**What it means:**

- The page says in its first answer that it makes an ordinary PDF and no electronic invoice, and that the rules of the country decide whether that is enough. Qoyod says the same of its own free page: the file "is not a tax invoice" [11].
- In Arabic we must not use «فاتورة ضريبية» or «فاتورة إلكترونية» as a promise, although people search for just that.
- **We cannot keep the order of numbers.** Nothing is stored, so the tool does not know the last one. It can only offer the next number after the one in the opened document.
- Factur-X and ZUGFeRD are a PDF/A-3 with an XML file inside [33][34]. We could write such a file one day. It needs PDF/A, which we do not have, the exact rules of each country and a check by somebody who knows them. It is not part of this proposal.
- Never "compliant", "legally valid", "tax invoice" or "accepted by the authorities".

## The steps

Each can be public by itself. All run in the browser, and none needs a new library. Step 3 needs two packages with fonts, whose licence is checked above.

| Step | What a visitor gets | What it takes | What it risks |
| --- | --- | --- | --- |
| **1. Letter** | One's own letterhead, address, text, closing. PDF and Word. "Save to edit later" and "Save my details" | Runs, even edge and page breaks in the engine. The file format with its checks. A first form with a preview. No new font: the two we have | People look for a "template" of a letter more than for a maker. But "letterhead maker online free" and «تصميم ورق رسمي» are searched, and that is this tool |
| **2. Quotation, delivery note, receipt** | Three tools on one form with lines. Sums, discount, tax as a rate that the person types | Tables over pages. Sums in whole cents, never in fractions of the computer. The amount in words, in each language | Wrong sums are the worst fault such a tool can have. Receipts can be made up: no layouts of known shops, no sample stamps |
| **3. Serif and more looks** | A second font and two or three layouts for all of step 1 and 2 | Amiri, Noto Serif, Noto Sans Italic | Weight of the pages. Every layout is tested in seven languages |
| **4. Invoice** | The form of step 2 with number, dates, tax numbers, how to pay | Little code. The texts, and somebody who knows the rules of the main countries | People expect a tax or an electronic invoice, above all in Arabic. The first answer has to say that it is neither |
| **5. CV and cover letter** | Two or three plain layouts, a photo, sections to move | Two columns, entries that stay whole, a longer form | The most crowded field. What we have to offer is no account and no price at the download. No promise about programs that read CVs |
| **6. Forms** | Fields that others fill in | Real fields: `form-builder`, a tool of Phase 4 | A study of its own |

Notices, memos and sign-up sheets need no step: they are layouts of step 1 and an empty table of step 2.

**Why the letter first.** It is the smallest part of the engine that is worth something, and all later steps stand on it. It proves the file beside the PDF and the kit, on which the owner's idea rests, before a table and sums are built. No law asks anything of it. And nobody loses money if a line stands wrong.

**What speaks against it:** the searches are stronger for step 2, in English for "maker" and in Arabic for «سند قبض» and «عرض سعر». If the owner wants visitors first, begin with the quotation. It then takes the table along, so the first step is larger.

### What we advise against

- **An editor where everything can be moved**, as at Canva. Fields and a few layouts give a right document, and work on a phone.
- **Data hidden in the PDF**, and any storage in the browser.
- **An invoice as the first tool**, and electronic invoices at all without somebody who knows the rules.
- **Hundreds of templates.** Two or three that hold with long names, with Arabic and over several pages.
- **Texts of contracts and terms.** The kit holds the person's own. We write none.
- **A list of customers, numbers in a row, reminders.** That is an accounting program, and it needs a memory that we do not have.

### Never promise

- that a document is compliant, legally valid, official, or accepted by an authority, a bank or an employer
- that a file is a tax invoice or an electronic invoice
- that numbers follow each other without a gap
- that we can bring a lost file back: nothing is stored here
## What was not done

- No tool of another maker was used. How good their documents look, and whether they keep Arabic whole, we do not know.
- No numbers on searches: suggestions only, on one evening.
- No lawyer, and no accountant, has read the part on invoices.
- No interface was drawn. How the fields of an invoice fit a phone is the hardest open question of the first tool with a table.
- Nobody was asked. Whether people keep a kit file and find it again is a guess, and the only honest test is to publish a first step.
- Bold words in a line, lists, two columns and pictures were not tried, so no CV was set.
- Time was taken later, on 2027-01-01, alone on the computer, with our own blocks: a page takes 35 to 62 ms, a letter of 30 paragraphs on four pages 495 to 516 ms, an invoice with 200 lines on ten pages 923 to 965 ms. The layout of MuPDF needs 2 to 38 ms for the same. `SPECS.md` has no budget for it. We propose 100 ms for a letter of one page, which holds, and to set only the page at hand while somebody types.

## The scripts

In `scripts/spikes/builder/`. The fonts are only for `fonts.ts` and `pair.ts`: first `npm ci --ignore-scripts` in that folder.

| Command | Shows |
| --- | --- |
| `node scripts/spikes/builder/carry.ts` | Places for data, `inspect`, and what our tools keep |
| `node scripts/spikes/builder/set.ts <folder>` | The eight documents in two ways, with pictures, and the order of "2026-17" |
| `node scripts/spikes/builder/to-word.ts <folder>` | The same as Word files |
| `node scripts/spikes/builder/fonts.ts <picture.png>` | Sizes and letters of the fonts |
| `node scripts/spikes/builder/pair.ts amiri noto-serif <picture.png>` | Arabic documents in another pair of fonts |
| `node scripts/spikes/builder/time.ts` | Time of one setting, on a computer that does nothing else. Run on 2027-01-01 |
## Sources

All read on 31 December 2026.

1. https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/basic_business_letters/index.html
2. https://www.gov.uk/invoicing-and-taking-payment-from-customers/invoices-what-they-must-include
3. https://www.sumup.com/en-gb/invoices/dictionary/delivery-note/
4. https://www.qoyod.com/templates/نموذج-سند-قبض/ and, with the same parts and no such questions, https://www.daftra.com/templates/نموذج-سند-القبض
5. https://invoice-generator.com/
6. https://tools.pdf24.org/en/create-invoice
7. https://www.shopify.com/tools/invoice-generator
8. https://www.zoho.com/invoice/free-invoice-generator.html
9. https://www.invoicehome.com/pricing (prices as shown for the United Arab Emirates, in US dollars)
10. https://www.tradelle.io/ar/tools/invoice-generator/
11. https://www.qoyod.com/invoice-generator/
12. https://www.jotform.com/ar/online-invoice-generator/
13. https://www.jotform.com/pricing/
14. https://www.canva.com/create/invoices/
15. https://www.canva.com/pricing/
16. https://resume.io/pricing
17. https://novoresume.com/page/pricing
18. https://flowcv.com/
19. https://stylingcv.com/ar/siradhatia-pdf/
20. https://europass.europa.eu/en/faq?page=1 and https://europass.europa.eu/en/faq?page=2
21. https://github.com/xitanggg/open-resume
22. https://docs.rxresu.me/ and https://github.com/amruthpillai/reactive-resume
23. https://www.sejda.com/pdf-forms
24. https://formester.com/tools/fillable-pdf-creator/
25. https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02006L0112-20250101 (Article 226)
26. https://www.ihk.de/magdeburg/recht/steuerrecht/obligatorische-e-rechnungen-ab-2025-6195316
27. https://www.sage.com/de-de/blog/e-rechnung-2026-was-bedeuten-die-neuen-bmf-klarstellungen-fuer-unternehmen/
28. https://entreprendre.service-public.gouv.fr/actualites/A15683
29. https://zatca.gov.sa/en/E-Invoicing/Introduction/Pages/What-is-e-invoicing.aspx
30. https://www.zatca.gov.sa/ar/E-Invoicing/Documents/Einvoicing_FAQ_AR.3.pdf
31. https://mof.gov.ae/einvoicing/
32. https://www.clydeco.com/en/insights/2026/12/uae-einvoicing-goes-live-on-1-january (its title and a summary by the search, not the page)
33. https://fnfe-mpe.org/factur-x/factur-x_en/
34. https://www.pdflib.com/pdf-knowledge-base/zugferd-and-factur-x/
35. https://help.libreoffice.org/latest/en-US/text/shared/01/ref_pdf_export_general.html
36. https://www.drawio.com/docs/manual/export/export-to-pdf/
37. https://openfontlicense.org/ofl-faq/
38. https://github.com/google/fonts, folder `ofl`, `OFL.txt` and `METADATA.pb` of each font
39. https://typst.app/docs/reference/text/text/
40. https://github.com/bpampuch/pdfmake/issues/184
