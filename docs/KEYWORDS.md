# Keywords, titles and addresses

What people type when they look for these tools, and what the pages are called because of it. Decision D-076.

## Method

- **Date:** 2026-12-23, by the planning chat.
- **Source:** Google autocomplete for about 105 seed phrases, in English (`hl=en gl=us`) and in Arabic (`hl=ar gl=sa`), and the Arabic tool names of the largest competitor.
- **Limits:** no search volumes were available. Autocomplete says that a phrase is typed, not how often. The two countries stand for all English and all Arabic visitors, which they are not.
- **Review:** compare with the real queries in Google Search Console and Bing Webmaster Tools four to six weeks after the launch, see `PROJECT_STATE.md`.

## Evidence for `add-text`

Seen by the planning chat as Google autocomplete suggestions on 2026-12-24, with the method and the limits above:

- English: "add text to pdf", "write on pdf", "type on pdf".
- Arabic: «الكتابة على ملف pdf», also with «مجانًا», «بالجوال» and «بالعربي», and «اضافة نص على ملف pdf».

## Rules

- The title tag is the page part, " | " and `SITE_NAME`. The page part has at most 60 characters and is unique in its language.
- The description of a tool page and of the home page has 120 to 155 characters, and is a sentence with the primary phrase and one secondary phrase. The legal pages keep descriptions of their own, which the owner has still to approve.
- A description opens with the action and the primary phrase of its title. No two descriptions of a language start with the same three words, so a page for an exact need varies the verb ("Shrink a PDF to 200 KB", "Reduce a PDF to 300 KB") and names a use of its own.
- All Arabic text uses a direct verb («تعمل الأداة», «اضغط»), never «يتم» or «تتم» with a noun: descriptions, introductions, steps, answers and labels. Texts that changed are in `docs/sessions/S14-texts.md` and `S15-texts.md`.
- A description does not promise what was measured on examples. It says "usually" or «عادةً», or what a size suits (D-087).
- No question is asked on more than two tools, apart from the one on privacy (S25, in place of the three of D-086).
- Titles and descriptions say only what is true of the tool.
- "Also cover" phrases stand in the title, the description, the heading or a question of the page where they read naturally, never woven into the intro (S43), and among the words of the search on the home page. Never as a list on a page. A test reads the phrases from the tables below: all words of a phrase stand in one sentence of its page.
- Arabic units: the interface writes «ميجابايت» and «كيلوبايت» (D-048). Titles and addresses of pages for a size use what people type, «ميجا» and «كيلو بايت», and those pages use both. The search on the home page takes all of these as the same.
- Six Arabic pages write «بي دي اف» once, in a question: split, delete-pages, sign, add-text, fill-form and page-numbers.
- After the launch, a changed address needs a redirect.

`apps/web/src/lib/page-heads.test.ts` checks the lengths, that no two pages share a title, a description or the opening of one, the Arabic forms, and that pages for a size promise nothing. `apps/web/src/lib/page-bodies.test.ts` checks that pages do not repeat the text of others. `packages/tools/src/registry.test.ts` checks the addresses.

## Writing

How every text a visitor reads is written, since S25. `merge` and `compress` are the owner's model pages: read them before writing a new one. `apps/web/src/lib/page-writing.test.ts` checks what a test can check, and is named in brackets below as "tested".

- **How a text sounds:** the eight rules in `docs/LANGUAGES.md` (S43, tested). A summary is one short sentence, an intro two at most, and "nothing is uploaded" is read once. The words of a prompt are never the words of a text.
- **Tone:** plain and brief. Contractions and "you" are fine. No filler that sells: easily, simply, seamlessly, effortlessly, powerful, «بسهولة», «ببساطة» (tested). The lists of each language ban praise of the tool, not the plain meaning of a word: "einfache Tabelle" and "simplement" for "only" are fine (owner, S31).
- **Say what the screen does not show.** A sentence that describes a button, a list or a preview that is in view goes out.
- **The tool is rarely the subject.** "You get the smallest version", not "The tool makes".
- **Words people use:** click, tap, image (not picture), grayscale (not grey), rotate 90°, works offline, dpi, "isn't supported" (not "the tool declines"). Otherwise British spelling: colour, centre, organise. Quotation marks are curly, apostrophes straight.
- **Steps:** at most three, a few words each (tested: 14 words). None that only says to choose a file or to download, unless the page has nothing else to say. They name the button as it is on the screen.
- **Questions:** three to five, only what a person would ask. One about privacy, none about ads, which belong on the privacy page. Answers of at most 35 words, in one or two short sentences (tested).
- **Good to know:** a list under the questions with the rare facts, one line each, at most five (tested, and 28 words a line): what is kept, what is lost, limits. Only what a person could need. A line that repeats the screen or gives general advice goes out.
- **Buttons** carry the tool's name: "Merge PDF", "Extract text". While working: "Merging…". When done: "Your PDF is ready".
- **Messages** say what happened or what to do, in one sentence: "Select at least one page."
- **Length:** at least 180 words that a visitor reads on a tool page, with its headings and the names of the tools it links to (tested). Fill a thin page with useful facts, never with filler.
- **True:** nothing may say more than the tool does (D-087). Figures come from `docs/tools/measured-sizes.md`.
- **Arabic is written as Arabic,** not translated line by line: short sentences, a direct verb, «انقر» and «اضغط» on what is on the screen. An intro opens with the verb, as the model pages do («ادمج…», «صغّر…»): at most a quarter of the tools may open with «يمكنك» (tested). The number of steps, questions and facts is the same in both languages.

## The tables

As the planning chat gave them. "keep" means that the address or title stayed as it was. All of them shipped.

### English, tool pages (slug: new, or "keep")

| Language | Tool | Slug | Title, page part | Also cover |
| --- | --- | --- | --- | --- |
| en | merge | keep | Merge PDF files online free - combine PDFs into one | combine pdf, merge pdfs into one |
| en | split | keep | Split PDF online free - separate pages into files | split pdf pages, into multiple files, into individual pages |
| en | extract-pages | extract-pages-from-pdf | Extract pages from PDF online free | extract pages into a new pdf |
| en | delete-pages | delete-pages-from-pdf | Delete pages from PDF online free - remove PDF pages | remove pages from pdf |
| en | reorder | keep | Reorder PDF pages online free - rearrange and organize | rearrange pdf pages, organize pdf |
| en | rotate | keep | Rotate PDF pages online free and save them | rotate pdf and save |
| en | compress | keep | Compress PDF online free - reduce PDF file size | reduce pdf size, compress pdf file size |
| en | compress-to-size | compress-pdf-to-specific-size | Compress PDF to a specific size - 100KB to 10MB, free | exact size, certain size |
| en | images-to-pdf | keep | Image to PDF converter free - JPG, PNG and WebP to PDF | images to pdf, combine images into one pdf |
| en | pdf-to-images | keep | PDF to image converter free - PDF to JPG or PNG | pdf to images, high quality |
| en | resize-image | keep | Resize image online free - by pixels or to a size in KB | reduce image size in kb, compress image |
| en | protect | keep | Password protect PDF free - lock a PDF with a password | lock pdf, protect pdf with password |
| en | unlock | keep | Unlock PDF free - remove the password from a PDF | remove password from pdf, unlock pdf for editing |
| en | sign | keep | Sign PDF online free - no sign-up, draw or type | sign pdf documents |
| en | add-text | add-text-to-pdf | Add text to PDF online free - write or type on a PDF | write on pdf, type on pdf, fill in a pdf without form fields |
| en | fill-form | keep | Fill PDF form online free - no sign-up PDF filler | pdf filler, fill pdf form online |
| en | flatten | keep | Flatten PDF online free - make form fields permanent | flatten pdf meaning |
| en | watermark | keep | Add watermark to PDF online free - text or image | watermark pdf |
| en | page-numbers | keep | Add page numbers to PDF online free | |
| en | header-footer | keep | Add header and footer to PDF online free | |
| en | crop | keep | Crop PDF online free - trim PDF page margins | crop pdf pages |
| en | metadata | keep | Remove or edit PDF metadata free - PDF metadata remover | pdf metadata editor, remove metadata from pdf |

New H1 for compress-to-size: "Compress a PDF to a specific size".

### English, variant pages

- compress-to-size: title "Compress PDF to {N}{UNIT} online free". Add variants 3mb, 5mb, 10mb.
- images-to-pdf: title "{FORMAT} to PDF converter free online - no sign-up".
- pdf-to-images: title "PDF to {FORMAT} converter free online - no sign-up".
- resize-image: title "Resize image to {N}{UNIT} free - compress image to {N} {UNIT}". Add variants 500kb, 1mb, 2mb.
- resize-image, new pixel variant 480x640: slug resize-image-to-480x640, title "Resize image to 480 x 640 pixels online free". Options: exact size 480 by 640. Make no statement about any authority's photo rules.

### Arabic, tool pages

| Language | Tool | Slug | Title, page part | Also cover |
| --- | --- | --- | --- | --- |
| ar | merge | keep | دمج ملفات PDF في ملف واحد مجانًا - دمج PDF أونلاين | دمج pdf، دمج ملفات pdf بدون إنترنت |
| ar | split | keep | تقسيم ملف PDF إلى عدة ملفات مجانًا - فصل صفحات PDF | تقسيم pdf إلى صفحات، إلى أجزاء، إلى ملفين |
| ar | extract-pages | keep | استخراج صفحات من ملف PDF مجانًا - قص صفحات معينة | قص صفحات من ملف pdf، استخراج صفحات معينة |
| ar | delete-pages | keep | حذف صفحات من ملف PDF مجانًا أونلاين | حذف صفحة من pdf، حذف صفحة فارغة |
| ar | reorder | keep | ترتيب صفحات PDF مجانًا أونلاين - إعادة ترتيب الصفحات | ترتيب صفحات في ملف pdf |
| ar | rotate | keep | تدوير صفحات PDF وحفظها مجانًا - تدوير ملف PDF | تدوير pdf، تدوير ملف pdf وحفظه |
| ar | compress | keep | ضغط ملف PDF مجانًا - تصغير وتقليل حجم PDF | تصغير حجم pdf، تقليل حجم pdf، مع الحفاظ على الجودة |
| ar | compress-to-size | keep | ضغط PDF إلى حجم محدد مجانًا - 1 ميجا أو 500 كيلو بايت | ضغط pdf إلى 1 ميجا |
| ar | images-to-pdf | keep | تحويل الصور إلى PDF مجانًا - دمج الصور في ملف PDF واحد | تحويل صورة إلى pdf، بجودة عالية |
| ar | pdf-to-images | تحويل-pdf-إلى-صورة | تحويل PDF إلى صورة JPG أو PNG بجودة عالية مجانًا | تحويل pdf إلى صور |
| ar | resize-image | keep | تغيير حجم الصورة أونلاين مجانًا - بالبكسل أو بالكيلو بايت | تصغير حجم الصورة، ضغط الصورة |
| ar | protect | حماية-ملف-pdf-بكلمة-سر | حماية ملف PDF بكلمة سر مجانًا - قفل ملف PDF | قفل ملف pdf، كلمة مرور |
| ar | unlock | إزالة-كلمة-السر-من-ملف-pdf | فتح قفل ملف PDF مجانًا - إزالة كلمة السر من PDF | إزالة كلمة المرور من ملف pdf |
| ar | sign | keep | توقيع ملف PDF مجانًا أونلاين - أضف توقيعك على PDF | التوقيع على ملف pdf، إضافة توقيع |
| ar | add-text | الكتابة-على-ملف-pdf | الكتابة على ملف PDF بالعربي مجانًا - إضافة نص على PDF | إضافة نص على ملف pdf، الكتابة على ملف pdf بالجوال، بي دي اف |
| ar | fill-form | keep | تعبئة نموذج PDF بالعربي مجانًا - تعبئة ملف PDF أونلاين | تعبئة pdf، تعبئة استمارة pdf، بالجوال |
| ar | flatten | keep | keep | |
| ar | watermark | إضافة-علامة-مائية-على-pdf | إضافة علامة مائية على ملف PDF مجانًا - نص أو صورة | علامة مائية pdf |
| ar | page-numbers | keep | ترقيم صفحات PDF بالعربي مجانًا - إضافة أرقام الصفحات | إضافة أرقام الصفحات في pdf |
| ar | header-footer | keep | keep | |
| ar | crop | قص-هوامش-pdf | قص هوامش ملف PDF مجانًا - اقتصاص صفحات PDF | اقتصاص pdf |
| ar | metadata | keep | keep | |

New Arabic H1: watermark "إضافة علامة مائية على ملف PDF". crop "قص هوامش PDF". The interface keeps "كلمة المرور"; "كلمة السر" is for the two titles, the two slugs and one sentence on each page.

### Arabic, variant pages

- compress-to-size: slugs ضغط-pdf-إلى-{N}-ميجا and ضغط-pdf-إلى-{N}-كيلو-بايت. Title "ضغط PDF إلى {N} ميجا مجانًا - تصغير حجم ملف PDF" (or "{N} كيلو بايت"). Same new variants as English.
- images-to-pdf: slugs keep. Title "تحويل {FORMAT} إلى PDF مجانًا أونلاين - في ملف واحد وبجودة عالية".
- pdf-to-images: slugs keep. Title "تحويل PDF إلى {FORMAT} مجانًا أونلاين - بجودة عالية".
- resize-image: slugs تصغير-حجم-الصورة-إلى-{N}-كيلو-بايت and تصغير-حجم-الصورة-إلى-{N}-ميجا. Title "تصغير حجم الصورة إلى {N} كيلو بايت مجانًا - ضغط الصورة" (or "{N} ميجا"). Same new variants as English.
- resize-image 480x640: slug تغيير-حجم-الصورة-إلى-480-640, title "تغيير حجم الصورة إلى 480 × 640 بكسل مجانًا".

### Home pages

- EN title: "Free PDF tools online - merge, compress, convert, no sign-up".
- AR title: "أدوات PDF مجانية أونلاين - دمج وضغط وتحويل بدون تسجيل".
- Descriptions rewritten to match, keeping the privacy promise. The visible h1 of the home page stays.

### New FAQ entries, EN and AR, each answered only with what the tool does

- merge: can I merge without an internet connection? (same statement as the privacy page, which the zero-network tests support)
- rotate: is the rotation saved in the file?
- flatten: what does flattening a PDF mean?
- unlock: can I unlock a PDF without the password? (only a file that opens without one, per D-030; never guessing)
- crop: how do I take pages out of a PDF? (points to extract-pages; in Arabic this answers "قص صفحات")
- extract-pages, AR only: one sentence that uses "قص صفحات من ملف PDF".

## Tools of S22

From the planning chat (Google autocomplete, en-US and ar-SA, 2026-12-25). Titles and addresses are used exactly as written.

### English

| Language | Tool | Slug | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | repair | repair-pdf | Repair PDF online free - fix a corrupted or damaged PDF | Repair a PDF | pdf repair tool, fix corrupted pdf, pdf won't open |
| en | convert-image | image-converter | Image converter free online - JPG, PNG, WebP and more | Convert an image | |
| en | compress-image | compress-image | Compress image online free - reduce JPG and PNG file size | Compress an image | |
| en | pdf-to-text | pdf-to-text | PDF to text converter free online - extract text from PDF | Convert a PDF to text | pdf to txt, copy text from pdf |
| en | crop-image | crop-image | Crop image online free - crop a photo to an exact size | Crop an image | crop photo, crop image to circle |
| en | bates | bates-numbering-pdf | Bates numbering for PDF online free - add Bates stamps | Add Bates numbers to PDFs | bates stamp pdf, multiple pdfs |
| en | compare | compare-pdf | Compare PDF files online free - find the differences | Compare two PDFs | compare two pdfs side by side, highlight differences, pdf diff |
| en | redact | redact-pdf | Redact PDF online free - black out text permanently | Redact a PDF | blackout pdf, hide text in pdf, remove text from pdf |

### Arabic

| Language | Tool | Slug | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| ar | repair | إصلاح-ملف-pdf | إصلاح ملف PDF تالف مجانًا أونلاين - ملف PDF لا يفتح | إصلاح ملف PDF | معطوب، فتح ملف pdf تالف، ملف pdf لا يفتح |
| ar | convert-image | تحويل-صيغة-الصورة | تحويل صيغة الصورة إلى JPG أو PNG مجانًا أونلاين | تحويل صيغة الصورة | |
| ar | compress-image | ضغط-الصور | ضغط الصور مجانًا أونلاين - تصغير حجم صور JPG و PNG | ضغط الصور | |
| ar | pdf-to-text | تحويل-pdf-إلى-نص | تحويل PDF إلى نص قابل للنسخ مجانًا - استخراج النص من PDF | تحويل PDF إلى نص | txt، نسخ النص من pdf |
| ar | crop-image | قص-الصور | قص الصور أونلاين مجانًا - قص الصورة بمقاس محدد | قص الصور | قص الصورة 4×6، قص الصورة بشكل دائري |
| ar | bates | ترقيم-ملفات-pdf | ترقيم ملفات PDF بتسلسل واحد مجانًا - ترقيم Bates | ترقيم ملفات PDF بتسلسل واحد | |
| ar | compare | مقارنة-ملفين-pdf | مقارنة بين ملفين PDF مجانًا أونلاين - إظهار الفروق | مقارنة بين ملفين PDF | مقارنة ملفات pdf |
| ar | redact | حذف-نص-من-pdf | حذف نص من ملف PDF نهائيًا مجانًا - طمس وإخفاء النص | حذف نص من ملف PDF نهائيًا | مسح الكتابة من pdf |

- `convert-image`, pages for a pair of formats: slug `{a}-to-{b}` and `تحويل-{a}-إلى-{b}`. Titles "{A} to {B} converter free online - no sign-up" and "تحويل {A} إلى {B} مجانًا أونلاين - بجودة عالية". Pairs: png-to-jpg, jpg-to-png, webp-to-jpg, webp-to-png, jfif-to-jpg, avif-to-jpg. No page for HEIC.
- `repair`: never "recover" by itself, and nothing that reads like getting a password back.
- `pdf-to-text`: no «العربي» in the title yet (D-115).
- `redact`: never "edit text". The Arabic interface says «طمس».

## Spanish

From the planning chat (Google autocomplete, `hl=es gl=es`, eight phrases again with `hl=es-419 gl=mx`, and the names on ilovepdf.com, 2026-12-27), merged from `docs/unseenkit-names-five-languages.md` in S29. Public since S30. No search volumes, and one country stands for each side of the ocean.

- **Basis:** A = Google marks the phrase as a popular search. B = suggested with the usual additions (free, online). C = weak or no suggestions, and the first to check in Search Console later.
- **Addresses** are lower case and ASCII only: `paginas`, `contrasena`. After the language is public, changing one needs a redirect.
- **Neutral, with "tú":** archivo, teléfono, PC, "haz clic". Never ordenador, computadora, móvil, celular, fichero or "usted" (tested). Quotation marks are curly, as in English. Decimals with a comma, from `Intl`.
- **No filler:** fácil, fácilmente, simplemente, sencillamente, cómodamente, rápidamente, sin esfuerzo, sin complicaciones, en segundos, al instante, potente, intuitivo, perfecto (tested).
- **Never promised:** a password removed "sin saberla"; an "editable" text, OCR or Word from `pdf-to-text`; a signature with a certificate; a watermark taken out.

### Spanish, tool pages

| Language | Tool | Address | Title, page part | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| es | merge | `unir-pdf` | Unir PDF online gratis - juntar archivos PDF en uno | Unir archivos PDF | juntar pdf en uno solo; combinar pdf en un solo archivo | A |
| es | split | `dividir-pdf` | Dividir PDF online gratis - separar páginas en archivos | Dividir un PDF | separar pdf por páginas; separar pdf en dos | A |
| es | extract-pages | `extraer-paginas-pdf` | Extraer páginas de un PDF online gratis | Extraer páginas de un PDF | - | B |
| es | delete-pages | `eliminar-paginas-pdf` | Eliminar páginas de un PDF online gratis y sin registro | Eliminar páginas de un PDF | - | B |
| es | reorder | `ordenar-paginas-pdf` | Ordenar páginas de un PDF online gratis | Ordenar las páginas de un PDF | organizar pdf | B |
| es | rotate | `girar-pdf` | Girar PDF online gratis y guardarlo - rotar páginas | Girar las páginas de un PDF | rotar pdf; girar pdf 90 grados | A |
| es | compress | `comprimir-pdf` | Comprimir PDF online gratis - reducir el tamaño del PDF | Comprimir un PDF | reducir tamaño pdf sin perder calidad; comprimir pdf al máximo | A |
| es | compress-to-size | `comprimir-pdf-a-un-tamano` | Comprimir PDF a un tamaño concreto - de 100 KB a 10 MB | Comprimir un PDF a un tamaño concreto | comprimir pdf a 2mb | B |
| es | images-to-pdf | `imagen-a-pdf` | Convertir imagen a PDF gratis - JPG, PNG y WebP a PDF | Convertir imágenes a PDF | - | A |
| es | pdf-to-images | `pdf-a-imagen` | Convertir PDF a imagen gratis - PDF a JPG o PNG | Convertir un PDF a imágenes | pdf a imagen sin perder calidad; pdf a imagen alta calidad | A |
| es | resize-image | `redimensionar-imagen` | Redimensionar imagen online gratis - en píxeles o en KB | Redimensionar una imagen | cambiar tamaño de imagen | A |
| es | protect | `proteger-pdf-con-contrasena` | Proteger PDF con contraseña gratis - poner clave a un PDF | Proteger un PDF con contraseña | poner contraseña a un pdf | B |
| es | unlock | `quitar-contrasena-pdf` | Quitar contraseña de un PDF gratis - desbloquear PDF | Quitar la contraseña de un PDF | desbloquear pdf | A |
| es | sign | `firmar-pdf` | Firmar PDF online gratis - sin registro, dibuja o escribe | Firmar un PDF | - | C |
| es | add-text | `escribir-en-pdf` | Escribir en un PDF online gratis - añadir texto | Escribir en un PDF | añadir texto a pdf | B |
| es | fill-form | `rellenar-pdf` | Rellenar PDF online gratis - formularios sin registro | Rellenar un formulario PDF | rellenar pdf y firmar | B |
| es | flatten | `aplanar-pdf` | Aplanar PDF online gratis - fijar los campos del formulario | Aplanar un PDF | qué significa aplanar un pdf; para qué sirve aplanar pdf | B |
| es | watermark | `marca-de-agua-pdf` | Añadir marca de agua a un PDF gratis - texto o imagen | Añadir una marca de agua a un PDF | - | B |
| es | compare | `comparar-pdf` | Comparar PDF online gratis - encontrar las diferencias | Comparar dos PDF | - | B |
| es | redact | `censurar-pdf` | Censurar PDF online gratis - tachar texto para siempre | Censurar un PDF | tachar pdf en negro; ocultar texto pdf; testar pdf | B |
| es | page-numbers | `numerar-paginas-pdf` | Numerar páginas de un PDF online gratis | Numerar las páginas de un PDF | - | B |
| es | bates | `numeracion-bates-pdf` | Numeración Bates para PDF online gratis | Añadir numeración Bates a varios PDF | - | C |
| es | header-footer | `encabezado-y-pie-de-pagina-pdf` | Añadir encabezado y pie de página a un PDF gratis | Añadir encabezado y pie de página a un PDF | poner encabezado pdf | C |
| es | crop | `recortar-pdf` | Recortar PDF online gratis - quitar márgenes de página | Recortar un PDF | - | A |
| es | metadata | `metadatos-pdf` | Eliminar o editar metadatos de un PDF gratis | Editar o eliminar los metadatos de un PDF | ver metadatos pdf; borrar metadatos pdf | B |
| es | repair | `reparar-pdf` | Reparar PDF dañado online gratis - PDF corrupto | Reparar un PDF | reparar pdf corrupto | B |
| es | convert-image | `convertir-imagen` | Convertidor de imágenes gratis - JPG, PNG, WebP y más | Convertir una imagen | convertir imagen a jpg; convertir imagen a png | B |
| es | compress-image | `comprimir-imagen` | Comprimir imágenes online gratis - reducir JPG y PNG | Comprimir una imagen | comprimir imagen sin perder calidad | A |
| es | pdf-to-text | `pdf-a-texto` | Convertir PDF a texto gratis - extraer el texto de un PDF | Convertir un PDF a texto | pdf a texto plano; pdf a texto seleccionable | B |
| es | crop-image | `recortar-imagen` | Recortar imagen online gratis - a medida o en círculo | Recortar una imagen | recortar imagen en círculo | A |

### Spanish, pages for an exact need

- compress-to-size: `comprimir-pdf-a-{n}{unit}`, "Comprimir PDF a {N} {UNIT} online gratis".
- resize-image: `comprimir-imagen-a-{n}{unit}`, "Comprimir imagen a {N} {UNIT} gratis - reducir una foto". The size in pixels: `redimensionar-imagen-a-480x640`, "Redimensionar imagen a 480 x 640 píxeles online gratis".
- images-to-pdf, pdf-to-images, convert-image: `jpg-a-pdf`, `pdf-a-jpg`, `png-a-jpg` and so on, "{A} a {B} online gratis - convertir sin registro".
- Home page: "Herramientas PDF gratis online - unir, comprimir y convertir".

## German

From the planning chat (Google autocomplete, `hl=de gl=de`, and the names on ilovepdf.com, 2026-12-27), merged from `docs/unseenkit-names-five-languages.md` in S30. Public since S31. No search volumes, and Germany stands for Austria and Switzerland too.

- **Basis:** as for Spanish. The two phrases with "ohne Anmeldung" at `merge` and `split` come from the list of suggestions in the same file.
- **Addresses** are lower case and ASCII only: ä, ö, ü and ß are written ae, oe, ue and ss.
- **"Sie"**, and spelling as in Germany, with ß. "PDF" by itself is feminine ("eine PDF"). Compounds take a hyphen: PDF-Datei, PDF-Seiten. Quotation marks are „…“, around the names of buttons as well, since capitals do not set them apart. Decimals with a comma, from `Intl`.
- **Never** du, Natel, heuer, parkieren, "grösse", "schliessen", or English verbs and nouns where German has its own: Files, uploaden, downloaden, mergen, croppen, Passcode (tested).
- **No filler:** einfach, kinderleicht, mühelos, spielend, problemlos, bequem, blitzschnell, im Handumdrehen, in Sekunden, leistungsstark, intuitiv, perfekt, nahtlos (tested).
- **Never promised:** a password removed "ohne Passwort"; an editable text, OCR or Word from `pdf-to-text`; a signature with a certificate; a watermark taken out. "PDF reduzieren" means compressing and is not used for `flatten`.
- **`flatten` is "glätten"** (owner, S31). Autocomplete for Germany on 2026-12-27 has "pdf glätten" with bedeutung, online, für druck, pdf24, oder nicht, adobe, canva, kostenlos and mac, "pdf formular nicht mehr bearbeitbar machen" (marked popular) and "pdf formular schreibgeschützt speichern". Nothing on the page says "unveränderbar": a PDF editor can still change the file.
- **In the search of the home page only**, since no sentence holds them without bending: "pdf in bild umwandeln hohe auflösung", "pdf seitenzahlen einfügen ab seite 3" (S31).
- **No heading breaks inside "PDF-Tools" or "PDF-Datei"**: `headingPieces` in `packages/i18n` (tested).

### German, tool pages

| Language | Tool | Address | Title, page part | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| de | merge | `pdf-zusammenfuegen` | PDF zusammenfügen kostenlos online - ohne Anmeldung | PDF-Dateien zusammenfügen | pdf verbinden; pdf zusammenfügen ohne anmeldung | A |
| de | split | `pdf-teilen` | PDF teilen kostenlos online - Seiten trennen | PDF teilen | pdf trennen; pdf trennen ohne anmeldung | A |
| de | extract-pages | `pdf-seiten-extrahieren` | PDF-Seiten extrahieren kostenlos online | Seiten aus einer PDF extrahieren | - | B |
| de | delete-pages | `pdf-seiten-loeschen` | PDF-Seiten löschen kostenlos online | Seiten aus einer PDF löschen | - | A |
| de | reorder | `pdf-seiten-sortieren` | PDF-Seiten sortieren kostenlos online - neu anordnen | PDF-Seiten sortieren | pdf seiten neu anordnen | B |
| de | rotate | `pdf-drehen` | PDF drehen und speichern - kostenlos online | PDF-Seiten drehen | - | B |
| de | compress | `pdf-komprimieren` | PDF komprimieren kostenlos online - PDF verkleinern | PDF komprimieren | pdf verkleinern; pdf komprimieren ohne anmeldung | A |
| de | compress-to-size | `pdf-komprimieren-auf-groesse` | PDF auf bestimmte Größe komprimieren - 100 KB bis 10 MB | PDF auf eine bestimmte Größe komprimieren | pdf komprimieren auf 5 mb | B |
| de | images-to-pdf | `bild-in-pdf` | Bild in PDF umwandeln kostenlos - JPG, PNG und WebP | Bilder in PDF umwandeln | - | B |
| de | pdf-to-images | `pdf-in-bild` | PDF in Bild umwandeln kostenlos - PDF in JPG oder PNG | PDF in Bilder umwandeln | - | B |
| de | resize-image | `bild-verkleinern` | Bild verkleinern online kostenlos - Pixel oder KB | Bildgröße ändern | bildgröße ändern; bild verkleinern ohne qualitätsverlust | B |
| de | protect | `pdf-mit-passwort-schuetzen` | PDF mit Passwort schützen - kostenlos online | PDF mit Passwort schützen | - | B |
| de | unlock | `pdf-passwort-entfernen` | PDF-Passwort entfernen kostenlos - PDF entsperren | Passwort aus einer PDF entfernen | pdf entsperren | B |
| de | sign | `pdf-unterschreiben` | PDF unterschreiben online kostenlos - ohne Anmeldung | PDF unterschreiben | - | B |
| de | add-text | `text-in-pdf-einfuegen` | Text in PDF einfügen kostenlos online | Text in eine PDF einfügen | pdf text hinzufügen | B |
| de | fill-form | `pdf-formular-ausfuellen` | PDF-Formular ausfüllen kostenlos online | PDF-Formular ausfüllen | - | B |
| de | flatten | `pdf-glaetten` | PDF glätten online - Formular nicht mehr bearbeitbar machen | PDF glätten | was bedeutet pdf glätten; pdf glätten für druck; pdf formular nicht mehr bearbeitbar machen | B |
| de | watermark | `pdf-wasserzeichen-einfuegen` | PDF-Wasserzeichen einfügen kostenlos - Text oder Bild | Wasserzeichen in eine PDF einfügen | - | B |
| de | compare | `pdf-vergleichen` | PDF vergleichen online kostenlos - Unterschiede finden | Zwei PDFs vergleichen | - | B |
| de | redact | `pdf-schwaerzen` | PDF schwärzen kostenlos online - ohne Anmeldung | PDF schwärzen | - | B |
| de | page-numbers | `pdf-seitenzahlen-einfuegen` | PDF-Seitenzahlen einfügen kostenlos online | Seitenzahlen in eine PDF einfügen | - | B |
| de | bates | `bates-nummerierung-pdf` | Bates-Nummerierung für PDF kostenlos online | Bates-Nummern in PDFs einfügen | - | C |
| de | header-footer | `pdf-kopf-und-fusszeile-einfuegen` | Kopf- und Fußzeile in PDF einfügen - kostenlos | Kopf- und Fußzeile in eine PDF einfügen | pdf kopfzeile einfügen | C |
| de | crop | `pdf-zuschneiden` | PDF zuschneiden kostenlos online - Ränder entfernen | PDF zuschneiden | - | B |
| de | metadata | `pdf-metadaten` | PDF-Metadaten ändern oder entfernen - kostenlos | PDF-Metadaten ändern oder entfernen | pdf metadaten auslesen; pdf metadaten anzeigen | B |
| de | repair | `pdf-reparieren` | PDF reparieren online kostenlos - beschädigte PDF | PDF reparieren | - | B |
| de | convert-image | `bild-umwandeln` | Bild umwandeln kostenlos - JPG, PNG, WebP und mehr | Bild umwandeln | bild umwandeln in jpg; bild umwandeln in png | B |
| de | compress-image | `bild-komprimieren` | Bild komprimieren kostenlos online - JPG und PNG | Bild komprimieren | - | B |
| de | pdf-to-text | `pdf-in-text` | PDF in Text umwandeln kostenlos online | PDF in Text umwandeln | pdf in textdatei umwandeln | B |
| de | crop-image | `bild-zuschneiden` | Bild zuschneiden online kostenlos - Maß oder Kreis | Bild zuschneiden | - | B |

### German, pages for an exact need

- compress-to-size: `pdf-komprimieren-auf-{n}-{unit}`, "PDF auf {N} {UNIT} komprimieren - kostenlos online".
- resize-image: `bild-komprimieren-auf-{n}-{unit}`, "Bild auf {N} {UNIT} komprimieren kostenlos - Foto verkleinern". The size in pixels: `bildgroesse-aendern-480x640`, "Bildgröße auf 480 x 640 Pixel ändern - kostenlos online".
- images-to-pdf, pdf-to-images, convert-image: `jpg-in-pdf`, `pdf-in-jpg`, `png-in-jpg` and so on, "{A} in {B} umwandeln kostenlos online - ohne Anmeldung".
- Home page: "PDF-Tools kostenlos online - zusammenfügen, komprimieren".

## Italian

From the planning chat (Google autocomplete, `hl=it gl=it`, and the names on ilovepdf.com, 2026-12-27), merged from `docs/unseenkit-names-five-languages.md` in S30. Public since S31. No search volumes. The basis A, B, C is that of Spanish.

- **Addresses** are lower case and ASCII only. After the language is public, changing one needs a redirect.
- **With "tu":** file, telefono, computer, "fai clic". Buttons are commands ("Unisci PDF"), titles and headings infinitives ("Unire PDF"). Never natel, classatore, formulario (Switzerland), files, upload, uploadare, downloadare, settare, editare, device, tool, "clicca" or "Lei" (tested). Quotation marks are curly, as in English. Decimals with a comma, from `Intl`.
- **No filler:** facile, facilmente, semplicemente, comodamente, rapidamente, velocemente, senza sforzo, senza fatica, in pochi secondi, in un attimo, all'istante, potente, intuitivo, perfetto (tested).
- **Never promised:** a password removed "senza conoscerla"; an "editabile" text, OCR or Word from `pdf-to-text`; a "firma digitale", which the page `sign` says it is not; a watermark taken out.

### Italian, tool pages

| Language | Tool | Address | Title, page part | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| it | merge | `unire-pdf` | Unire PDF online gratis - in un unico file | Unire file PDF | unire pdf senza registrazione | A |
| it | split | `dividere-pdf` | Dividere PDF online gratis - separare le pagine | Dividere un PDF | separare pdf; dividere pdf in pagine singole | B |
| it | extract-pages | `estrarre-pagine-pdf` | Estrarre pagine da PDF online gratis | Estrarre pagine da un PDF | - | B |
| it | delete-pages | `eliminare-pagine-pdf` | Eliminare pagine da PDF online gratis | Eliminare pagine da un PDF | - | B |
| it | reorder | `ordinare-pagine-pdf` | Ordinare pagine PDF online gratis - riordinare | Ordinare le pagine di un PDF | riordinare pagine pdf | B |
| it | rotate | `ruotare-pdf` | Ruotare PDF online gratis e salvarlo | Ruotare le pagine di un PDF | ruotare pdf da orizzontale a verticale | B |
| it | compress | `comprimere-pdf` | Comprimere PDF online gratis - ridurre la dimensione | Comprimere un PDF | ridurre dimensione pdf | A |
| it | compress-to-size | `comprimere-pdf-a-una-dimensione` | Comprimere PDF a una dimensione precisa - 100 KB-10 MB | Comprimere un PDF a una dimensione precisa | comprimere pdf a 1 mb | B |
| it | images-to-pdf | `immagine-in-pdf` | Convertire immagine in PDF gratis - JPG, PNG e WebP | Convertire immagini in PDF | - | B |
| it | pdf-to-images | `pdf-in-immagine` | Convertire PDF in immagine gratis - PDF in JPG o PNG | Convertire un PDF in immagini | trasforma pdf in immagine jpg | B |
| it | resize-image | `ridimensionare-immagine` | Ridimensionare immagine online gratis - pixel o KB | Ridimensionare un'immagine | ridimensionare immagine mantenendo proporzioni | B |
| it | protect | `proteggere-pdf-con-password` | Proteggere PDF con password gratis online | Proteggere un PDF con password | - | B |
| it | unlock | `rimuovere-password-pdf` | Rimuovere password da PDF gratis - sbloccare PDF | Rimuovere la password da un PDF | sbloccare pdf protetto | B |
| it | sign | `firmare-pdf` | Firmare PDF online gratis - senza registrazione | Firmare un PDF | - | B |
| it | add-text | `scrivere-su-pdf` | Scrivere su PDF online gratis - aggiungere testo | Scrivere su un PDF | - | B |
| it | fill-form | `compilare-pdf` | Compilare PDF online gratis - senza registrazione | Compilare un modulo PDF | - | B |
| it | flatten | `appiattire-pdf` | Appiattire PDF online gratis - bloccare i campi modulo | Appiattire un PDF | appiattire pdf significato | B |
| it | watermark | `filigrana-pdf` | Aggiungere filigrana a PDF gratis - testo o immagine | Aggiungere una filigrana a un PDF | - | B |
| it | compare | `confrontare-pdf` | Confrontare due PDF online gratis - trovare le differenze | Confrontare due PDF | - | B |
| it | redact | `oscurare-pdf` | Oscurare PDF online gratis - nascondere testo e dati | Oscurare un PDF | oscurare dati sensibili pdf; censurare pdf | B |
| it | page-numbers | `numerare-pagine-pdf` | Numerare pagine PDF online gratis | Numerare le pagine di un PDF | - | B |
| it | bates | `numerazione-bates-pdf` | Numerazione Bates per PDF online gratis | Aggiungere la numerazione Bates ai PDF | - | C |
| it | header-footer | `intestazione-e-pie-di-pagina-pdf` | Aggiungere intestazione e piè di pagina a PDF gratis | Aggiungere intestazione e piè di pagina a un PDF | - | C |
| it | crop | `ritagliare-pdf` | Ritagliare PDF online gratis - tagliare i margini | Ritagliare un PDF | - | B |
| it | metadata | `metadati-pdf` | Rimuovere o modificare metadati PDF gratis | Modificare o rimuovere i metadati di un PDF | visualizzare metadati pdf | B |
| it | repair | `riparare-pdf` | Riparare PDF danneggiato online gratis | Riparare un PDF | riparare pdf che non si apre; riparare file pdf corrotto | B |
| it | convert-image | `convertire-immagine` | Convertitore di immagini gratis - JPG, PNG, WebP e altro | Convertire un'immagine | convertire immagine in jpg; convertire immagine in png | B |
| it | compress-image | `comprimere-immagine` | Comprimere immagine online gratis - ridurre JPG e PNG | Comprimere un'immagine | - | B |
| it | pdf-to-text | `pdf-in-testo` | Convertire PDF in testo gratis - estrarre il testo | Convertire un PDF in testo | trasforma pdf in testo | C |
| it | crop-image | `ritagliare-immagine` | Ritagliare immagine online gratis - su misura o rotonda | Ritagliare un'immagine | ritagliare immagine rotonda | B |

### Italian, pages for an exact need

- compress-to-size: `comprimere-pdf-a-{n}-{unit}`, "Comprimere PDF a {N} {UNIT} online gratis".
- resize-image: `comprimere-immagine-a-{n}-{unit}`, "Comprimere immagine a {N} {UNIT} gratis - ridurre una foto". The size in pixels: `ridimensionare-immagine-a-480x640`, "Ridimensionare immagine a 480 x 640 pixel online gratis".
- images-to-pdf, pdf-to-images, convert-image: `jpg-in-pdf`, `pdf-in-jpg`, `png-in-jpg` and so on, "{A} in {B} online gratis - convertire senza registrazione".
- Home page: "Strumenti PDF gratis online - unire, comprimere e convertire".

## French

From the planning chat (Google autocomplete, `hl=fr gl=fr`, and the names on ilovepdf.com, 2026-12-27), merged from `docs/unseenkit-names-five-languages.md` in S30. Public since S31. No search volumes, and France stands for every country. The basis is as for Spanish.

- **Addresses** are lower case and ASCII only: `metadonnees`, `a-propos`.
- **"Vous", and the words of every country:** téléphone, e-mail, PC as "ordinateur". Never courriel, téléverser, cellulaire (Quebec), GSM (Belgium), natel (Switzerland), septante, nonante, nor uploader, digital, supporté for "pris en charge" (tested).
- **Sizes** are Ko and Mo in titles, texts and the interface, also in the addresses.
- **Typography:** a narrow no-break space before ? ! : ; and % and inside « », and in thousands. The files have ordinary spaces and `packages/i18n/src/typeset-french.ts` sets the narrow ones (tested). Apostrophes are straight, as in English.
- **No filler:** facile, facilement, tout simplement, rapidement, sans effort, en quelques secondes, en quelques clics, instantanément, puissant, intuitif, parfait (tested). "Simplement" for "only" is allowed.
- **Never promised:** a password removed "sans mot de passe"; an editable text, OCR or Word from `pdf-to-text`; a signature with a certificate; a watermark taken out. "Filigrane pdf gouv" is a service of the state, which no page alludes to.
- **In the search of the home page only**, since no sentence holds them without bending: "protéger pdf avec mot de passe", "censurer pdf", "pdf en image haute qualité" (S31).

### French, tool pages

| Language | Tool | Address | Title, page part | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| fr | merge | `fusionner-pdf` | Fusionner PDF gratuit en ligne - combiner en un seul | Fusionner des fichiers PDF | combiner pdf en un seul; assembler pdf | A |
| fr | split | `diviser-pdf` | Diviser PDF gratuit en ligne - séparer les pages | Diviser un PDF | séparer pdf en plusieurs; diviser pdf en 2 | A |
| fr | extract-pages | `extraire-pages-pdf` | Extraire des pages d'un PDF gratuit en ligne | Extraire des pages d'un PDF | - | B |
| fr | delete-pages | `supprimer-pages-pdf` | Supprimer des pages d'un PDF gratuit en ligne | Supprimer des pages d'un PDF | - | B |
| fr | reorder | `reorganiser-pages-pdf` | Réorganiser les pages d'un PDF gratuit en ligne | Réorganiser les pages d'un PDF | organiser pages pdf | B |
| fr | rotate | `pivoter-pdf` | Pivoter PDF gratuit en ligne - tourner et enregistrer | Faire pivoter les pages d'un PDF | tourner pdf; pivoter pdf page par page | B |
| fr | compress | `compresser-pdf` | Compresser PDF gratuit en ligne - réduire la taille | Compresser un PDF | réduire taille pdf; compresser pdf sans inscription | A |
| fr | compress-to-size | `compresser-pdf-a-une-taille` | Compresser PDF à une taille précise - de 100 Ko à 10 Mo | Compresser un PDF à une taille précise | compresser pdf 1 mo | B |
| fr | images-to-pdf | `image-en-pdf` | Convertir image en PDF gratuit - JPG, PNG et WebP | Convertir des images en PDF | convertisseur image en pdf | A |
| fr | pdf-to-images | `pdf-en-image` | Convertir PDF en image gratuit - PDF en JPG ou PNG | Convertir un PDF en images | - | B |
| fr | resize-image | `redimensionner-image` | Redimensionner image en ligne gratuit - pixels ou Ko | Redimensionner une image | redimensionner image pixel | A |
| fr | protect | `proteger-pdf-mot-de-passe` | Protéger PDF par mot de passe gratuit en ligne | Protéger un PDF par mot de passe | - | B |
| fr | unlock | `deverrouiller-pdf` | Déverrouiller PDF gratuit - enlever le mot de passe | Enlever le mot de passe d'un PDF | enlever mot de passe pdf; supprimer mot de passe pdf | B |
| fr | sign | `signer-pdf` | Signer PDF en ligne gratuit - sans inscription | Signer un PDF | - | A |
| fr | add-text | `ecrire-sur-pdf` | Écrire sur un PDF gratuit en ligne - ajouter du texte | Écrire sur un PDF | ajouter texte pdf | B |
| fr | fill-form | `remplir-pdf` | Remplir PDF en ligne gratuit - sans inscription | Remplir un formulaire PDF | - | B |
| fr | flatten | `aplatir-pdf` | Aplatir PDF gratuit en ligne - figer les champs | Aplatir un PDF | - | B |
| fr | watermark | `filigrane-pdf` | Ajouter un filigrane à un PDF gratuit - texte ou image | Ajouter un filigrane à un PDF | ajouter filigrane pdf | B |
| fr | compare | `comparer-pdf` | Comparer PDF en ligne gratuit - trouver les différences | Comparer deux PDF | - | B |
| fr | redact | `caviarder-pdf` | Caviarder PDF gratuit en ligne - masquer du texte | Caviarder un PDF | masquer texte pdf | B |
| fr | page-numbers | `numeroter-pages-pdf` | Numéroter les pages d'un PDF gratuit en ligne | Numéroter les pages d'un PDF | - | B |
| fr | bates | `numerotation-bates-pdf` | Numérotation Bates pour PDF gratuit en ligne | Ajouter une numérotation Bates à des PDF | - | C |
| fr | header-footer | `en-tete-et-pied-de-page-pdf` | Ajouter en-tête et pied de page à un PDF gratuit | Ajouter un en-tête et un pied de page à un PDF | - | C |
| fr | crop | `rogner-pdf` | Rogner PDF gratuit en ligne - couper les marges | Rogner un PDF | - | B |
| fr | metadata | `metadonnees-pdf` | Supprimer ou modifier les métadonnées d'un PDF | Modifier ou supprimer les métadonnées d'un PDF | lire métadonnées pdf; effacer métadonnées pdf | B |
| fr | repair | `reparer-pdf` | Réparer PDF en ligne gratuit - corrompu ou endommagé | Réparer un PDF | réparer pdf corrompu | B |
| fr | convert-image | `convertir-image` | Convertisseur d'images gratuit - JPG, PNG, WebP et plus | Convertir une image | convertir image en jpg; convertir image en png | B |
| fr | compress-image | `compresser-image` | Compresser image gratuit en ligne - réduire JPG et PNG | Compresser une image | - | A |
| fr | pdf-to-text | `pdf-en-texte` | Convertir PDF en texte gratuit - extraire le texte | Convertir un PDF en texte | extraire pdf en texte | B |
| fr | crop-image | `rogner-image` | Rogner image en ligne gratuit - sur mesure ou en rond | Rogner une image | rogner image rond | B |

### French, pages for an exact need

- compress-to-size: `compresser-pdf-{n}-{unit}`, "Compresser PDF à {N} {UNIT} en ligne gratuit".
- resize-image: `compresser-image-{n}-{unit}`, "Compresser image à {N} {UNIT} gratuit - réduire une photo". The size in pixels: `redimensionner-image-480x640`, "Redimensionner image en 480 x 640 pixels gratuit en ligne".
- images-to-pdf, pdf-to-images, convert-image: `jpg-en-pdf`, `pdf-en-jpg`, `png-en-jpg` and so on, "{A} en {B} gratuit en ligne - convertir sans inscription".
- Home page: "Outils PDF gratuits en ligne - fusionner et compresser".

## Portuguese of Brazil

From `docs/unseenkit-names-five-languages.md`, researched with Google autocomplete for `hl=pt-BR gl=br` and the names at a competitor. No search volumes.

- **Basis** and **addresses** as for Spanish: `paginas`, `numeracao`.
- **Brazilian, with "você":** arquivo, baixar, senha, cadastro, celular, computador, "clique em". Never ficheiro, utilizador, descarregar, ecrã, telemóvel, palavra-passe, registo, contacto, secção, partilhar (tested). Quotation marks are curly, as in English. Decimals with a comma, from `Intl`.
- **Uploading** is "enviar". It is also said of e-mail, so the question about privacy ends in "para algum servidor", and mail is "mandar".
- **No filler:** fácil, facilmente, simplesmente, rapidamente, instantaneamente, tranquilamente, sem esforço, sem complicação, em segundos, num instante, poderoso, intuitivo, perfeito (tested).
- **Never promised:** a password removed "sem saber a senha"; an "editável" text, OCR or Word from `pdf-to-text`; a signature like that of gov.br or with a "certificado digital", which one question on `sign` says; a watermark taken out.

### Portuguese of Brazil, tool pages

| Language | Tool | Address | Title, page part | H1 | Also cover | Basis |
| --- | --- | --- | --- | --- | --- | --- |
| pt | merge | `juntar-pdf` | Juntar PDF online grátis - unir PDFs em um só arquivo | Juntar arquivos PDF | unir pdf; mesclar pdf | A |
| pt | split | `dividir-pdf` | Dividir PDF online grátis - separar páginas em arquivos | Dividir um PDF | separar pdf por páginas; dividir pdf por tamanho; dividir pdf em dois | A |
| pt | extract-pages | `extrair-paginas-pdf` | Extrair páginas de PDF online grátis | Extrair páginas de um PDF | - | B |
| pt | delete-pages | `excluir-paginas-pdf` | Excluir páginas de PDF online grátis - remover páginas | Excluir páginas de um PDF | remover páginas pdf | B |
| pt | reorder | `organizar-pdf` | Organizar PDF online grátis - reordenar as páginas | Organizar as páginas de um PDF | organizar pdf páginas | A |
| pt | rotate | `girar-pdf` | Girar PDF online grátis e salvar - rodar páginas | Girar as páginas de um PDF | rodar pdf; girar pdf página por página | A |
| pt | compress | `comprimir-pdf` | Comprimir PDF grátis - compactar e reduzir o tamanho | Comprimir um PDF | compactar pdf; reduzir tamanho pdf sem perder qualidade | A |
| pt | compress-to-size | `comprimir-pdf-para-um-tamanho` | Comprimir PDF para um tamanho exato - de 100 KB a 10 MB | Comprimir um PDF para um tamanho exato | comprimir pdf para 1mb | B |
| pt | images-to-pdf | `imagem-para-pdf` | Converter imagem para PDF grátis - JPG, PNG e WebP | Converter imagens para PDF | - | A |
| pt | pdf-to-images | `pdf-para-imagem` | Converter PDF para imagem grátis - PDF para JPG ou PNG | Converter um PDF para imagens | pdf para imagem alta qualidade | A |
| pt | resize-image | `redimensionar-imagem` | Redimensionar imagem online grátis - em pixels ou KB | Redimensionar uma imagem | redimensionar imagem sem perder qualidade | A |
| pt | protect | `proteger-pdf-com-senha` | Proteger PDF com senha grátis - colocar senha em PDF | Proteger um PDF com senha | - | B |
| pt | unlock | `remover-senha-pdf` | Remover senha de PDF grátis - desbloquear PDF | Remover a senha de um PDF | desbloquear pdf | A |
| pt | sign | `assinar-pdf` | Assinar PDF online grátis - sem cadastro | Assinar um PDF | - | B |
| pt | add-text | `escrever-em-pdf` | Escrever em PDF online grátis - adicionar texto | Escrever em um PDF | - | B |
| pt | fill-form | `preencher-pdf` | Preencher PDF online grátis - formulários sem cadastro | Preencher um formulário PDF | preencher pdf pelo celular | B |
| pt | flatten | `achatar-pdf` | Achatar PDF online grátis - fixar campos de formulário | Achatar um PDF | achatar pdf para que serve; o que significa achatar pdf | B |
| pt | watermark | `marca-dagua-pdf` | Inserir marca d'água em PDF grátis - texto ou imagem | Inserir marca d'água em um PDF | - | B |
| pt | compare | `comparar-pdf` | Comparar PDF online grátis - encontrar as diferenças | Comparar dois PDFs | - | B |
| pt | redact | `tarjar-pdf` | Tarjar PDF online grátis - ocultar texto para sempre | Tarjar um PDF | tarjar documento pdf; ocultar texto pdf | B |
| pt | page-numbers | `numerar-paginas-pdf` | Numerar páginas de PDF online grátis | Numerar as páginas de um PDF | - | B |
| pt | bates | `numeracao-bates-pdf` | Numeração Bates para PDF online grátis | Adicionar numeração Bates a vários PDFs | - | C |
| pt | header-footer | `cabecalho-e-rodape-pdf` | Inserir cabeçalho e rodapé em PDF grátis | Inserir cabeçalho e rodapé em um PDF | - | C |
| pt | crop | `recortar-pdf` | Recortar PDF online grátis - cortar as margens | Recortar um PDF | cortar pdf | A |
| pt | metadata | `metadados-pdf` | Remover ou editar metadados de PDF grátis | Editar ou remover os metadados de um PDF | ver metadados pdf; limpar metadados pdf | B |
| pt | repair | `reparar-pdf` | Reparar PDF corrompido ou danificado online grátis | Reparar um PDF | reparar pdf danificado | B |
| pt | convert-image | `converter-imagem` | Conversor de imagens grátis - JPG, PNG, WebP e mais | Converter uma imagem | converter imagem em jpg; converter imagem para png | B |
| pt | compress-image | `comprimir-imagem` | Comprimir imagem online grátis - reduzir JPG e PNG | Comprimir uma imagem | comprimir imagem sem perder qualidade | A |
| pt | pdf-to-text | `pdf-para-texto` | Converter PDF para texto grátis - extrair o texto | Converter um PDF para texto | transcrever pdf para texto | B |
| pt | crop-image | `recortar-imagem` | Recortar imagem online grátis - sob medida ou em círculo | Recortar uma imagem | recortar imagem redonda | A |

### Portuguese of Brazil, pages for an exact need

- compress-to-size: `comprimir-pdf-para-{n}{unit}`, "Comprimir PDF para {N} {UNIT} online grátis".
- resize-image: `comprimir-imagem-para-{n}{unit}`, "Comprimir imagem para {N} {UNIT} grátis - reduzir uma foto". One size more than elsewhere, 70 KB: Brazil types "comprimir imagem para 70k" and "70kb", and no other language does. The size in pixels: `redimensionar-imagem-para-480x640`, "Redimensionar imagem para 480 x 640 pixels online grátis".
- images-to-pdf, pdf-to-images, convert-image: `jpg-para-pdf`, `pdf-para-jpg`, `png-para-jpg` and so on, "{A} para {B} online grátis - converter sem cadastro".
- Home page: "Ferramentas PDF grátis - juntar, comprimir e converter".

## Hidden data

The tool `inspect` (S35), chosen by the planning chat. Public since S37 (D-185).

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | inspect | `sanitize-pdf` | Sanitize PDF online free - find and remove hidden data | Find and remove hidden data in a PDF | pdf metadata viewer, pdf hidden text finder, pdf hidden layers, remove hidden information pdf, check pdf for metadata |
| ar | inspect | `إزالة-البيانات-المخفية-من-pdf` | إزالة البيانات المخفية من ملف PDF - فحص مجاني بدون رفع | افحص ملف PDF وأزل بياناته المخفية | مسح بيانات من ملف pdf، فحص ملف pdf |
| es | inspect | `ver-metadatos-pdf` | Ver metadatos y datos ocultos de un PDF - online gratis | Ver y quitar los datos ocultos de un PDF | ver metadatos pdf online gratis |
| pt | inspect | `ver-metadados-pdf` | Ver metadados e dados ocultos de um PDF - online grátis | Ver e remover os dados ocultos de um PDF | - |
| fr | inspect | `lire-metadonnees-pdf` | Lire les métadonnées et données cachées d'un PDF en ligne | Voir et supprimer les données cachées d'un PDF | lire métadonnées pdf en ligne |
| de | inspect | `pdf-metadaten-auslesen` | PDF-Metadaten auslesen online - versteckte Daten entfernen | Versteckte Daten in einer PDF finden und entfernen | pdf metadaten anzeigen |
| it | inspect | `visualizzare-metadati-pdf` | Visualizzare metadati e dati nascosti di un PDF - online | Vedere e rimuovere i dati nascosti di un PDF | verifica metadati pdf |

### What this tool never says

- No verdict on a file: safe, clean, harmless. "Save a clean copy" is about what the button does. A test checks this in every language (`verdicts` in `apps/web/src/lib/writing-rules.ts`), for the page, the labels and the messages.
- No word of programs that look for viruses: antivirus, malware, threat, "scan for". People do search for "check pdf for virus", so one question on each page answers it: this is no virus check. The word stands there and nowhere else.
- Not that something was hidden on purpose, or by whom.
- The report says what was looked for and what was found. With nothing found, the lists of what was looked for and of what cannot be found are in view.

| Language | Never |
| --- | --- |
| en | safe, secure, harmless, antivirus, malware, threat, infected, scan for, "is clean", on purpose, deliberately |
| ar | آمن، سليم، خالٍ، غير ضار، برمجيات خبيثة، تهديد، مضاد، مصاب، ملف نظيف، عمدًا، عن قصد |
| es | seguro, inofensivo, antivirus, malware, amenaza, infectado, "está limpio", a propósito |
| pt | seguro, inofensivo, antivírus, malware, ameaça, infectado, "está limpo", de propósito |
| fr | sûr, sécurisé, inoffensif, antivirus, logiciel malveillant, menace, infecté, "est propre", exprès, volontairement |
| de | sicher, unbedenklich, harmlos, Antivirus, Schadsoftware, Bedrohung, infiziert, "ist sauber", absichtlich |
| it | sicuro, innocuo, antivirus, malware, minaccia, infetto, "è pulito", apposta, di proposito |

## ID photos

Pages under `crop-image`, since S32 (D-166), public since S33. Names, phrases and evidence: `docs/unseenkit-id-photo-pages.md`. Sizes and their sources: `docs/tools/id-photos.md`.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | crop-image/id-photo | `crop-photo-to-passport-size` | Crop a photo to passport size - free, no upload | Crop a photo to passport size | passport photo cropper; passport size photo size in cm; passport size photo size in pixels; 2x2 photo; 35x45 photo |
| en | crop-image/us-visa | `us-visa-photo-2x2` | US visa photo 2x2 - crop to 600 x 600 px, free | Crop a photo for a US visa (2 x 2 inches) | 2x2 photo converter; 2x2 photo for passport; 2x2 photo for uscis |
| en | crop-image/dv-lottery | `dv-lottery-photo` | DV lottery photo 600x600 - crop and size it, free | Crop a photo for the DV lottery (600 x 600 px) | dv lottery photo size; dv lottery photo tool; dv lottery photo requirements; green card photo size |
| en | crop-image/photo-signature | `photo-and-signature-resize` | Photo and signature resize in KB, cm and pixels - free | Resize a photo and signature for an online form | pan card photo and signature size; signature resize 10 to 20 kb; photo and signature resizer; photo and signature resizer for ssc; photo and signature resizer for rrb; photo and signature resizer for tnpsc; photo and signature resizer for gds |
| ar | crop-image/id-photo | `قص-صورة-شخصية-4-6` | قص صورة شخصية 4×6 مجانًا - بدون رفع الصورة | قص صورة شخصية بمقاس 4×6 | صورة 4*6 كم بكسل، صورة 4*6 بالجوال، مقاس الصورة الشخصية، 3×4 |
| ar | crop-image/us-visa | `قص-صورة-الفيزا-الأمريكية` | مقاس صورة الفيزا الأمريكية 5×5 - قص الصورة مجانًا | قص صورة للفيزا الأمريكية (5×5 سم) | مقاس صورة الفيزا الأمريكية، صورة 5×5 |
| ar | crop-image/dv-lottery | `قص-صورة-اللوتري-الأمريكي` | مقاس صورة اللوتري الأمريكي 600×600 - قص مجاني | قص صورة للوتري الأمريكي (600×600 بكسل) | مقاس صورة اللوتري، الهجرة العشوائية، مقاس صورة الهجرة لأمريكا |
| es | crop-image/id-photo | `recortar-foto-carnet` | Recortar foto carnet online gratis - tamaño DNI y más | Recortar una foto tamaño carnet | foto carnet medidas; foto tamaño infantil medidas; foto 4x4; foto 3x4; foto tamaño pasaporte |
| es | crop-image/us-visa | `foto-visa-americana` | Foto visa americana 5x5 cm - recortar gratis online | Recortar una foto para la visa americana | tamaño foto visa americana; foto para visa usa; requisitos foto |
| pt | crop-image/id-photo | `foto-3x4` | Foto 3x4 online grátis - recortar no tamanho certo | Fazer uma foto 3x4 | recortar foto 3x4; foto 3x4 no celular; foto 3x4 tamanho; foto 3x4 digital; foto 5x7 |
| pt | crop-image/us-visa | `foto-visto-americano` | Foto visto americano 5x5 cm - recortar grátis online | Recortar uma foto para o visto americano | tamanho foto visto americano; foto visto americano bebê; foto visto americano criança; foto 5x7 visto americano |
| fr | crop-image/id-photo | `recadrer-photo-identite` | Recadrer une photo d'identité en ligne - 35 x 45 mm | Recadrer une photo au format photo d'identité | photo 35x45 en pixel; format photo d'identité; photo d'identité en ligne |
| fr | crop-image/us-visa | `photo-visa-usa` | Photo visa USA 5 x 5 cm - recadrer gratuitement en ligne | Recadrer une photo pour un visa américain | photo visa américain; format photo visa américain |
| de | crop-image/id-photo | `passbild-zuschneiden` | Passbild zuschneiden online kostenlos - 35 x 45 mm | Passbild zuschneiden | passbild größe; passbild format; passbild maße; passfoto selber machen; bewerbungsfoto zuschneiden |
| de | crop-image/us-visa | `visum-foto-usa` | Visum-Foto USA 5 x 5 cm - online kostenlos zuschneiden | Foto für ein US-Visum zuschneiden | visum foto größe; visum foto selber machen |
| it | crop-image/id-photo | `ritagliare-fototessera` | Ritagliare una fototessera online gratis - 35 x 45 mm | Ritagliare una fototessera | fototessera dimensioni; foto tessera misura; fototessera online gratis; fototessera digitale |
| it | crop-image/us-visa | `foto-visto-usa` | Foto visto USA 5x5 cm - ritagliare gratis online | Ritagliare una foto per il visto USA | foto visto americano; foto visto usa dimensioni; foto visto usa gratis |

The page of sizes, `crop-image/photo-sizes`, has no tool. The search of the home page does not offer it, but a line under the card for ID photos leads to it. Its questions come from "What people search by country" in `docs/unseenkit-id-photo-pages.md`:

| Language | Address | Title | H1 |
| --- | --- | --- | --- |
| en | `passport-photo-sizes-by-country` | Passport photo size by country - mm, cm and pixels | Passport, visa and ID photo sizes by country |
| ar | `مقاسات-الصور-الشخصية-حسب-البلد` | مقاس الصورة الشخصية حسب البلد - جواز، هوية، فيزا | مقاسات صور الجواز والهوية والفيزا حسب البلد |
| es | `medidas-foto-por-pais` | Medidas de foto carnet y pasaporte por país - cm y píxeles | Medidas de la foto de carnet, pasaporte y visa por país |
| pt | `tamanho-foto-por-pais` | Tamanho da foto para documentos por país - cm e pixels | Tamanho da foto de passaporte, identidade e visto por país |
| fr | `format-photo-identite-par-pays` | Format photo d'identité par pays - mm et pixels | Format des photos d'identité, de passeport et de visa par pays |
| de | `passbild-groesse-nach-land` | Passbild-Größe nach Land - mm und Pixel | Passbild-Größen für Pass, Ausweis und Visum nach Land |
| it | `misure-fototessera-per-paese` | Misure fototessera per paese - mm e pixel | Misure della fototessera per passaporto, documenti e visto |

### How these pages are written

The rules above hold, and these too. `apps/web/src/lib/id-photo-pages.test.ts` checks the first three, in the pages and in the words of the tool.

- **Never say that an office takes the photo, or that the tool judges it.** The tool sets size, pixels and file size. The office decides. So these words never stand there, in any form: accepted, approved, compliant, biometric, official photo, guaranteed, checker, "checks your photo". Per language, the pattern in `id-photo-rules.ts` has:

  | Language | Never |
  | --- | --- |
  | en | accept…, approve…, compliant, comply, biometric, official photo, guarantee…, checker, checks your photo, valid |
  | ar | مقبول، معتمد، مطابق، بيومتري، صورة رسمية، مضمون، ضمان، صالح، مدقق، فاحص |
  | es | acept…, aprob…, homologado, cumple, biométrico, foto oficial, garantiz…, verificador, comprobador, válido |
  | pt | aceit…, aprov…, homologado, conforme, biométrico, foto oficial, garant…, verificador, validador, válido |
  | fr | accept…, approuv…, homologu…, conforme, biométrique, photo officielle, garanti, vérificateur, validé, valable |
  | de | akzeptiert, anerkannt, genehmigt, zugelassen, konform, biometrisch, offizielles Foto, garantiert, geprüft, …prüfer, gültig |
  | it | accett…, approvat…, omologato, conforme, biometrico, foto ufficiale, garantito, verificatore, validatore, valido |

  "Cabine agréée" is what the French office calls the booth, and may stand.
- **A figure comes from a row of grade A or B,** or is one of the sizes that people choose themselves. A size of grade C may stand in the tables, marked, and in a sentence that says it is only usual.
- **The first question is the honest one:** whether this office takes a photo made at home.
- **Never write how many countries there are.** `{countries}` stands for the number, and the words are "countries and regions".
- **Never say that the background can be changed.** The answer is no, and how to stand in front of a plain wall.
- **A notice has one or two sentences:** what the office does not take, and what the photo is still good for.

## Arabic text

The tool `repair-arabic` (S38). Public since S39, in English and Arabic only.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | repair-arabic | `fix-arabic-text-pdf` | Fix Arabic text in a PDF - for copying and searching | Fix Arabic text that copies wrong from a PDF | copy arabic text from pdf, copying arabic text from pdf to word |
| ar | repair-arabic | `حل-مشكلة-نسخ-النص-العربي-من-pdf` | حل مشكلة نسخ النص العربي من PDF - مجانًا بدون رفع | أصلح النص العربي في ملف PDF ليُنسخ ويُبحث فيه | حل مشكلة اللغة العربية في pdf، نسخ النص العربي من ملف pdf، النسخ من ملف pdf يطلع رموز، البحث في ملف pdf عربي |

- The guide `arabic-text` (S42, on staging) is for people who ask why: مقلوبة، معكوس، متقطعة, backwards, gibberish. The tool keeps the phrases for having it done. The searches of each page: `docs/GUIDES.md`.
- It never says that the text is right now, only how many letters were repaired. The first question says what it cannot repair.

## Text recognition

The tool `ocr` (S40), public since S43, in seven languages.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | ocr | `ocr-pdf` | OCR PDF online free - make a scanned PDF searchable | Make a scanned PDF searchable | scanned pdf to text, scanned pdf to searchable pdf, image to text |
| ar | ocr | `تحويل-pdf-ممسوح-ضوئيا-الى-نص` | OCR عربي مجاني - تحويل PDF ممسوح ضوئيًا إلى نص قابل للبحث | اجعل ملف PDF الممسوح ضوئيًا قابلًا للبحث والنسخ | استخراج النص من ملف pdf ممسوح ضوئيًا، تحويل pdf إلى نص قابل للنسخ، تحويل الصورة إلى نص |
| es | ocr | `ocr-pdf` | OCR PDF gratis online - de PDF escaneado a texto | Reconocer el texto de un PDF escaneado | pdf escaneado a pdf editable, ocr pdf sin límite |
| pt | ocr | `ocr-pdf` | OCR PDF grátis online - tornar PDF pesquisável | Tornar pesquisável um PDF digitalizado | ocr pdf gratuito |
| fr | ocr | `ocr-pdf` | OCR PDF gratuit en ligne - PDF scanné en texte | Reconnaître le texte d'un PDF scanné | ocr pdf gratuit en ligne |
| de | ocr | `pdf-durchsuchbar-machen` | PDF durchsuchbar machen - OCR online kostenlos | Gescannte PDF durchsuchbar machen | pdf ocr online kostenlos, pdf ocr fähig machen |
| it | ocr | `ocr-pdf` | OCR PDF gratis online - da PDF scansionato a testo | Riconoscere il testo di un PDF scansionato | pdf scansionato in testo |

- **Never said, in any language:** accurate, perfect, exact, every language, and handwriting as something it reads. `promises` and `byHand` in `apps/web/src/lib/writing-rules.ts` hold them. The first answer says what it cannot read: handwriting, old print, vowel marks, poor photos.
- Never say that it reads the digits ٠ to ٩ reliably, and quote no share of them. One line in the tool says that they are often read wrong.
- Nor that it reads Latin words in Arabic scans reliably. It may say that a few of them need no second language.
- `ocr` never says that vowel marks are read right.

## PDF to Word

The tool `pdf-to-word` (S40), public since S41, in seven languages.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | pdf-to-word | `pdf-to-word` | PDF to Word converter free - no sign up, no upload | Convert a PDF to an editable Word file | arabic pdf to word; pdf to word free offline |
| ar | pdf-to-word | `تحويل-pdf-الى-word` | تحويل PDF إلى Word يدعم العربية - مجانًا بدون رفع | حوّل ملف PDF إلى Word قابل للتعديل | تحويل pdf إلى word قابل للتعديل، تحويل pdf إلى word مجانًا أونلاين |
| es | pdf-to-word | `pdf-a-word` | PDF a Word gratis - editable, sin registro ni subir archivos | Convertir un PDF a Word editable | pdf a word gratis sin programas |
| pt | pdf-to-word | `pdf-para-word` | PDF para Word grátis - editável, sem cadastro nem upload | Converter um PDF para Word editável | pdf para word online |
| fr | pdf-to-word | `pdf-en-word` | PDF en Word gratuit - modifiable, sans inscription | Convertir un PDF en Word modifiable | pdf en word gratuit en ligne |
| de | pdf-to-word | `pdf-in-word` | PDF in Word umwandeln - kostenlos, ohne Anmeldung | PDF in Word umwandeln und bearbeiten | pdf in word umwandeln kostenlos ohne anmeldung |
| it | pdf-to-word | `pdf-in-word` | Da PDF a Word gratis - modificabile, senza registrazione | Convertire un PDF in Word modificabile | da pdf a word gratis senza registrazione |

- It keeps the layout or gives the text alone (public since S43). It never says that the Word file has the same look, is identical or exact, has no errors, or is 100% anything. A test holds the words in every language (`packages/i18n/src/content/pdf-to-word.test.ts`).
- "Word" names the format that a person gets. No logo, and no word of a connection with its maker.

### A scanned PDF to Word

The page `scan` of `pdf-to-word` (S41), public since S43, with `ocr`.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | pdf-to-word/scan | `scanned-pdf-to-word` | Scanned PDF to Word free - text you can edit, no upload | Turn a scanned PDF into a Word file | - |
| ar | pdf-to-word/scan | `تحويل-pdf-ممسوح-ضوئيا-الى-word` | تحويل PDF ممسوح ضوئيًا إلى Word مجانًا - يدعم العربية | حوّل ملف PDF ممسوحًا ضوئيًا إلى Word | - |
| es | pdf-to-word/scan | `pdf-escaneado-a-word` | PDF escaneado a Word editable gratis - con OCR | Pasar un PDF escaneado a Word | - |
| pt | pdf-to-word/scan | `pdf-digitalizado-para-word` | PDF digitalizado para Word editável grátis - com OCR | Passar um PDF digitalizado para Word | - |
| fr | pdf-to-word/scan | `pdf-scanne-en-word` | PDF scanné en Word modifiable gratuit - avec OCR | Convertir un PDF scanné en Word | - |
| de | pdf-to-word/scan | `gescannte-pdf-in-word` | Gescannte PDF in Word umwandeln - kostenlos mit OCR | Gescannte PDF in Word umwandeln | - |
| it | pdf-to-word/scan | `pdf-scansionato-in-word` | PDF scansionato in Word modificabile gratis - con OCR | Convertire un PDF scansionato in Word | - |

- It says that the text was read from images and must be checked, and never that it was read right.
- PDF to Word never says identical, the same look, 100% or without errors. It says that fonts which are missing are replaced, and that long edits move what follows.

## PDF to Excel

The tool `pdf-to-excel` (S41), public since S42, in seven languages. Only the English and the Arabic titles were checked against searches.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | pdf-to-excel | `pdf-to-excel` | PDF to Excel converter free - no sign up, no upload | Convert the tables of a PDF to Excel | - |
| ar | pdf-to-excel | `تحويل-pdf-الى-excel` | تحويل PDF إلى Excel يدعم العربية - مجانًا بدون رفع | حوّل جداول ملف PDF إلى Excel | - |
| es | pdf-to-excel | `pdf-a-excel` | PDF a Excel gratis - sin registro ni subir archivos | Convertir las tablas de un PDF a Excel | - |
| pt | pdf-to-excel | `pdf-para-excel` | PDF para Excel grátis - sem cadastro nem upload | Converter as tabelas de um PDF para Excel | - |
| fr | pdf-to-excel | `pdf-en-excel` | PDF en Excel gratuit - sans inscription | Convertir les tableaux d'un PDF en Excel | - |
| de | pdf-to-excel | `pdf-in-excel` | PDF in Excel umwandeln - kostenlos, ohne Anmeldung | Tabellen aus einer PDF in Excel umwandeln | - |
| it | pdf-to-excel | `pdf-in-excel` | Convertire PDF in Excel gratis senza registrazione | Convertire le tabelle di un PDF in Excel | - |

The page `scan` of `pdf-to-excel` (S44), on staging only, in English and Arabic. Its Arabic words follow the page for Word above, and were not checked against searches.

| Language | Page | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | pdf-to-excel/scan | `scanned-pdf-to-excel` | Scanned PDF to Excel free - OCR, no upload | Convert a scanned PDF to Excel | - |
| ar | pdf-to-excel/scan | `تحويل-pdf-ممسوح-ضوئيا-الى-excel` | تحويل PDF ممسوح ضوئيًا إلى Excel مجانًا - يدعم العربية | حوّل ملف PDF ممسوحًا ضوئيًا إلى Excel | - |


- **Never said, in any language:** every table, exact, accurate, without errors, 100%. The first answer says that tables without lines are often missed.
- "Excel" names the format that a person gets. No logo, and no word of a connection with its maker.

## ZIP

The tools `zip`, in seven languages, and `unzip`, in English and Arabic (S41), public since S42.

| Language | Tool | Address | Title | H1 | Also cover |
| --- | --- | --- | --- | --- | --- |
| en | zip | `pdf-to-zip` | PDF to ZIP free - zip files online, with a password | PDF to ZIP | zip files online, create zip file to send via email |
| ar | zip | `تحويل-pdf-الى-zip` | تحويل PDF إلى ZIP مجانًا - ضغط الملفات في ملف واحد | تحويل PDF إلى ZIP | ضغط الملفات zip اون لاين، ضغط ملفات pdf في ملف واحد |
| es | zip | `pdf-a-zip` | PDF a ZIP gratis - comprimir archivos online | PDF a ZIP | comprimir archivos zip para enviar por correo |
| pt | zip | `pdf-para-zip` | PDF para ZIP grátis - compactar arquivos online | PDF para ZIP | compactar arquivos para enviar por email |
| fr | zip | `pdf-en-zip` | PDF en ZIP gratuit - compresser des fichiers en ligne | PDF en ZIP | compresser fichier zip pour mail |
| de | zip | `pdf-in-zip` | PDF in ZIP umwandeln - ZIP-Datei online erstellen | PDF in ZIP umwandeln | zip datei erstellen |
| it | zip | `pdf-in-zip` | Da PDF a ZIP gratis - comprimere file online | Da PDF a ZIP | comprimere file zip |
| en | unzip | `unzip-files` | Unzip files online free - open a ZIP, no upload | Unzip files online | - |
| ar | unzip | `فتح-ملف-zip` | فتح ملف ZIP أون لاين مجانًا - بدون رفع | فتح ملف ZIP | - |

- `zip` and `unzip` judge no password: never weak, strong or cracked, in any language (`packages/i18n/src/content/zip.test.ts`). `zip` says which programs open a ZIP with a password, and `unzip` that older ZIP passwords are opened too.
- `unzip` never says that a file is safe, clean or without a virus. It guesses no password.
- The card lines and search words of both leave out "password": a search for it on the home page has to lead to `protect`. So the text of the pages says that a ZIP can have a password, and the search of the home page does not know it (S41).

## The editor

The tool `edit-pdf` (S43 to S45): reading, text, changed lines, a signature, drawings, pages and forms in one file, in seven languages. The owner has chosen the name "Edit PDF", and the titles and addresses.

| Language | Address | Title |
| --- | --- | --- |
| en | `edit-pdf` | Edit PDF online free - no sign up, nothing uploaded |
| ar | `تعديل-ملف-pdf` | تعديل PDF مجانًا أون لاين - يدعم العربية وبدون رفع |
| es | `editar-pdf` | Editar PDF online gratis - sin registro |
| pt | `editar-pdf` | Editar PDF online grátis - sem cadastro |
| fr | `modifier-pdf` | Modifier un PDF en ligne gratuit - sans inscription |
| de | `pdf-bearbeiten` | PDF bearbeiten kostenlos online - ohne Anmeldung |
| it | `modificare-pdf` | Modificare PDF online gratis - senza registrazione |

- Searched on 2026-12-31: "edit pdf online free no sign up", "edit pdf text", «تعديل pdf مجاني اون لاين», «تعديل pdf عربي», «تعديل pdf حذف صفحات», "editar pdf online gratis sin registro", "editar pdf online gratuito", "modifier pdf en ligne gratuit sans inscription", "pdf bearbeiten online kostenlos ohne anmeldung", "modificare pdf online gratis senza registrazione".
- The signature is called visual, never digital.

- Also cover: edit pdf, pdf editor, تعديل ملف pdf.
- Since S45 a line that is in the file can be changed. The page says one line at a time, in the font of the file, and its first answer says where that does not work: scans, images, Arabic text. It never says that any text can be changed, nor that a word is gone after a line was changed.
- It never says that a drawing, a box or a stamp covers, hides or removes anything, and names "Redact a PDF" for that. It never calls a QR code safe or checked: the address is not opened.
- When it is public, "PDF reader", "search in PDF" and "copy text from PDF" could become search words of it.
