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
- "Also cover" phrases stand in the intro or the questions of the page where they read naturally, and among the words of the search on the home page. Never as a list on a page. A test reads the phrases from the tables below: all words of a phrase stand in one sentence of its page.
- Arabic units: the interface writes «ميجابايت» and «كيلوبايت» (D-048). Titles and addresses of pages for a size use what people type, «ميجا» and «كيلو بايت», and those pages use both. The search on the home page takes all of these as the same.
- Six Arabic pages write «بي دي اف» once in their intro: split, delete-pages, sign, add-text, fill-form and page-numbers.
- After the launch, a changed address needs a redirect.

`apps/web/src/lib/page-heads.test.ts` checks the lengths, that no two pages share a title, a description or the opening of one, the Arabic forms, and that pages for a size promise nothing. `apps/web/src/lib/page-bodies.test.ts` checks that pages do not repeat the text of others. `packages/tools/src/registry.test.ts` checks the addresses.

## Writing

How every text a visitor reads is written, since S25. `merge` and `compress` are the owner's model pages: read them before writing a new one. `apps/web/src/lib/page-writing.test.ts` checks what a test can check, and is named in brackets below as "tested".

- **Tone:** plain and brief. Contractions and "you" are fine. No filler that sells: easily, simply, seamlessly, effortlessly, powerful, «بسهولة», «ببساطة» (tested).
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

From the planning chat (Google autocomplete, `hl=es gl=es`, eight phrases again with `hl=es-419 gl=mx`, and the names on ilovepdf.com, 2026-12-27), merged from `docs/unseenkit-names-five-languages.md` in S29. On staging only until the owner says otherwise. No search volumes, and one country stands for each side of the ocean.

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
