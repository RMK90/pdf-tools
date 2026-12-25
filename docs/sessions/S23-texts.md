# S23: new sentences

## A: layout

| Where | English | Arabic |
| --- | --- | --- |
| Button beside the name of the file | Change file | غيّر الملف |
| Fold with the options that most people leave alone | More options | خيارات أخرى |
| Name of the "?" button | How this works | طريقة الاستخدام |
| Fold with the grid of pages, nothing chosen | Pages: all | الصفحات: كلها |
| Fold with the grid of pages, some chosen | Pages: {count} chosen | الصفحات المختارة: {count} |

## C: `crop`

| Place | English | Arabic |
| --- | --- | --- |
| `crop.draw` | Draw a box around the part to keep. Pull its corners or edges to change it, and drag it to move it. With the keyboard, arrow keys move it, and with Shift they change its size. | ارسم مستطيلًا حول الجزء الذي تريد إبقاءه. اسحب زواياه أو حوافه لتغييره، واسحبه من داخله لتحريكه. وبلوحة المفاتيح: تحرّكه الأسهم، وتغيّر حجمه مع Shift. |
| `crop.trim` | Trim to the content | قص حسب المحتوى |
| `crop.scope` | This box is for | ينطبق المستطيل على |
| `crop.allPages` | All chosen pages | كل الصفحات المختارة |
| `crop.onlyThis` | Only this page | هذه الصفحة فقط |
| `crop.useOnAll` | Use on all pages | استخدمه في كل الصفحات |
| `crop.margins` | Exact margins | هوامش دقيقة |
| `crop.notChosen` | This page is not chosen, so it stays as it is. | هذه الصفحة غير مختارة، فتبقى كما هي. |
| `crop.report` | What was cropped | ما الذي قُصّ |
| `crop.cropped` | Cropped: page {pages}.<br>Cropped: pages {pages}.<br>The margins leave nothing of page {pages}, so it stays as it is.<br>The margins leave nothing of pages {pages}, so they stay as they are. | لم تُقص أي صفحة: {pages}.<br>قُصّت الصفحة {pages}.<br>قُصّت الصفحتان {pages}.<br>قُصّت الصفحات {pages}.<br>قُصّت الصفحات {pages}.<br>قُصّت الصفحات {pages}. |
| `crop.empty` | Page {pages} is empty, so it stays as it is.<br>Pages {pages} are empty, so they stay as they are. | لا توجد صفحات فارغة: {pages}.<br>الصفحة {pages} فارغة، فتبقى كما هي.<br>الصفحتان {pages} فارغتان، فتبقيان كما هما.<br>الصفحات {pages} فارغة، فتبقى كما هي.<br>الصفحات {pages} فارغة، فتبقى كما هي.<br>الصفحات {pages} فارغة، فتبقى كما هي. |
| `crop.nothingLeft` | These margins leave nothing of the pages. | لا تُبقي هذه الهوامش شيئًا من الصفحات. |
| Page: intro | Crop PDF pages to show only a part of them: draw one box for pages of any size, or let the tool trim each page to its content. Cropping hides what is outside the box. It does not delete it from the file. | عند اقتصاص PDF يظهر جزء فقط من الصفحات: ارسم مستطيلًا واحدًا يناسب الصفحات بكل مقاساتها، أو دع الأداة تقص كل صفحة حسب محتواها. القص يخفي ما هو خارج المستطيل ولا يحذفه من الملف. |
| Page: step 2 | Draw a box around the part to keep. It counts for all pages, and “Only this page” gives a page its own. | ارسم مستطيلًا حول الجزء الذي تريد إبقاءه. ينطبق على كل الصفحات، ويمنح خيار «هذه الصفحة فقط» الصفحة مستطيلًا خاصًا بها. |
| Page: step 3 | Or trim to the content, or open “Exact margins”. To crop only some pages, choose them under “Pages”. | أو اختر القص حسب المحتوى، أو افتح «هوامش دقيقة». ولقص بعض الصفحات فقط، اخترها من قسم «الصفحات». |
| Page: answer on sizes | The box is kept as a share of each page, so it fits pages of any size, and a page can have a box of its own. Exact margins are the same on every page. If they leave nothing of a page, it stays as it is, and the result names it. | يُحفظ المستطيل كنسبة من كل صفحة، فيناسب الصفحات بكل مقاساتها، ويمكن أن يكون لأي صفحة مستطيل خاص بها. أما الهوامش الدقيقة فهي نفسها في كل الصفحات. وإذا لم تُبقِ شيئًا من صفحة، بقيت كما هي وذكرتها النتيجة. |

## D: `crop-image`, and the Arabic of S22

As changed, one line each. The titles and addresses are the same.


`convert-image-pages.ts`

- 'تفضّل المواقع صيغة WebP لأن ملفاتها صغيرة، لكن البرامج القديمة والطابعات ونماذج الرفع ترفضها كثيرًا. أما بصيغة JPG فتفتح الصورة نفسها في كل مكان تقريبًا.'
- 'غيّر JFIF إلى JPG من دون أي فقد: إنها الصورة نفسها بامتداد آخر. حوّل صورة أو مجموعة كاملة مجانًا ومن دون رفعها إلى الإنترنت.'
- 'يحفظ نظام Windows أحيانًا صور المواقع بالامتداد ‎.jfif فترفضها النماذج. وهي في داخلها ملفات JPG عادية. تعطيها هذه الصفحة الامتداد الذي تعرفه كل البرامج.'
- howTo: ['أضف ملفات ‎.jfif.', 'اضغط «حوّل». لا يوجد ما تضبطه.', 'نزّلها بالامتداد ‎.jpg.']
- ['ما الذي يتغير', 'الامتداد فقط. وتحصل على الصورة التي في الداخل كما هي.']
- 'اسم الطريقة القياسية لحفظ صورة JPG، وتتبعها كل ملفات JPG تقريبًا. ولا يظهر هذا الامتداد إلا بسبب إعداد في Windows.'
- 'نعم، والنتيجة نفسها. توفّر عليك هذه الصفحة العمل عندما تكون الملفات كثيرة، أو عندما لا يسمح لك الهاتف أو جهاز العمل بتغيير الامتداد.'

`convert-image.ts`

- 'حوّل الصور إلى JPG أو PNG أو WebP، صورة واحدة أو مجموعة كاملة. يجري التحويل داخل متصفحك، فلا يُرسل شيء إلى أي مكان.'

`crop-image.ts`

- 'Draw a box around the part to keep. Pull its corners or edges to change it, and drag it to move it.'
- 'For a fixed shape or an exact size, choose one below the picture, such as “Square” or “4 × 6 cm”.'
- 'Choose “Circle”. The result is a PNG whose corners are see-through, so the picture looks round on any background. JPG cannot do that.'
- 'قص الصورة برسم إطار عليها، أو بمقاس محدد بالبكسل أو السنتيمتر مثل 4×6، أو بشكل دائري. مجانًا ومن دون حساب، ولا تغادر الصورة جهازك.'
- 'أبقِ من الصورة الجزء المهم فقط. ارسم إطارًا عليها، أو اختر شكلًا ثابتًا مثل المربع، أو مقاسًا محددًا مثل 4×6 سم. ويحدث كل ذلك داخل متصفحك.'
- 'ارسم إطارًا حول الجزء الذي تريد إبقاءه. اسحب زواياه أو حوافه لتغييره، واسحبه من داخله لتحريكه.'
- 'لشكل ثابت أو مقاس محدد، اختر ما تريد من أسفل الصورة، مثل «مربع» أو «4 × 6 سم».'
- 'اختر «4 × 6 سم»، فيحافظ الإطار على هذا الشكل عندما تحرّكه. تحصل الصورة على 300 نقطة في البوصة، وتكتب الأداة ذلك في الملف، فيطبعها أي برنامج يطبع بالحجم الفعلي بعرض 4 وارتفاع 6 سنتيمترات. ولمقاس آخر اختر «بالسنتيمتر».'
- 'اختر «دائرة». تكون النتيجة صورة PNG زواياها شفافة، فتبدو دائرية فوق أي خلفية. ولا تستطيع JPG ذلك.'
- 'لا مع «أي شكل» أو الأشكال الثابتة: يحتفظ الجزء الباقي بعدد بكسلاته. أما مع المقاس المحدد فيحتاج الإطار الصغير إلى تكبير، وتخبرك الأداة عندما يحدث ذلك.'
- 'نعم. ارسم بإصبعك على الهاتف. وبلوحة المفاتيح انتقل إلى الإطار بمفتاح Tab: تحرّكه الأسهم، وتغيّر حجمه مع Shift.'
- '4x5': '4:5'
- '3x2': '3:2'
- '16x9': '16:9'
- '9x16': '9:16'
- round: 'Circle'
- '4x5': '4:5'
- '3x2': '3:2'
- '16x9': '16:9'
- '9x16': '9:16'
- round: 'دائرة'

`ar.ts`

- 'ارسم إطارًا حول الجزء الذي تريد إبقاءه. اسحب زواياه أو حوافه لتغييره، واسحبه من داخله لتحريكه. وبلوحة المفاتيح: تحرّكه الأسهم، وتغيّر حجمه مع Shift.'
- 'cropImage.size': 'في الإطار {size} بكسل.'
- 'options.current': '{option}: {choice}'

`en.ts`

- 'Draw a box around the part to keep. Pull its corners or edges to change it, and drag it to move it. With the keyboard, arrow keys move it, and with Shift they change its size.'
- 'options.current': '{option}: {choice}'

## E: `header-footer`

| Place | English | Arabic |
| --- | --- | --- |
| `header.how` | Select a place on the page and type. The page shows it as it will be. | اختر مكانًا على الصفحة واكتب. وتُظهر الصفحة النتيجة كما ستكون. |
| `header.starts` | Ready starts | بدايات جاهزة |
| `header.start.page` | Page number, bottom centre | رقم الصفحة في أسفل الوسط |
| `header.start.count` | Page X of Y, bottom centre | صفحة X من Y في أسفل الوسط |
| `header.start.date` | Date at the top, page number at the bottom | التاريخ في الأعلى ورقم الصفحة في الأسفل |
| `header.insertPage` | Page number | رقم الصفحة |
| `header.insertCount` | Page X of Y | صفحة X من Y |
| `header.insertDate` | Date | التاريخ |
| `header.top-left` | Top left | أعلى اليسار |
| `header.top-center` | Top centre | أعلى الوسط |
| `header.top-right` | Top right | أعلى اليمين |
| `header.bottom-left` | Bottom left | أسفل اليسار |
| `header.bottom-center` | Bottom centre | أسفل الوسط |
| `header.bottom-right` | Bottom right | أسفل اليمين |
| Page: intro | Write a title, a name or a note right on the page: select one of six places at the top and bottom, and type. Buttons add the page number and today’s date, and every page gets its own. | اكتب عنوانًا أو اسمًا أو ملاحظة على الصفحة مباشرة: اختر أحد ستة أماكن في أعلاها وأسفلها، ثم اكتب. وتضيف الأزرار رقم الصفحة وتاريخ اليوم، ولكل صفحة رقمها. |
| Page: step 1 | Choose your PDF file, or drop it on the tool. | اختر ملف PDF، أو أفلِته فوق الأداة. |
| Page: step 2 | Select a place at the top or bottom of the page and type, or begin with a ready start. | اختر مكانًا في أعلى الصفحة أو أسفلها واكتب، أو ابدأ ببداية جاهزة. |
| Page: step 3 | Add the page number, “Page X of Y” or the date with the buttons below the text. Size, bold and direction are under “More options”. | أضف رقم الصفحة أو «صفحة X من Y» أو التاريخ بالأزرار أسفل النص. وتجد حجم الخط والخط العريض والاتجاه في «خيارات أخرى». |
| Page: step 4 | Select “Add header and footer”, then download the file. | اضغط «أضف الرأس والتذييل»، ثم نزّل الملف. |
| Page: question 1 | How do I add “Page 3 of 12”? Select a place and then “Page X of Y”. The field shows {page} and {pages}, and each page gets its own number there. You can change the words around them. | كيف أضيف «صفحة 3 من 12»؟ اختر مكانًا ثم اضغط «صفحة X من Y». يظهر في الحقل {page} و{pages}، وتحصل كل صفحة على رقمها في مكانهما. ويمكنك تغيير الكلمات من حولهما. |
| Page: question 2 | What does the direction of the document change? What you wrote on the left goes to the right, and the other way round. The date and “Page X of Y” are written in Arabic for a document from right to left, such as an Arabic one. | ماذا يغيّر اتجاه المستند؟ ينتقل ما كتبته على اليمين إلى اليسار، والعكس. ويُكتب التاريخ و«صفحة X من Y» بالعربية إذا كان اتجاه المستند من اليمين إلى اليسار. |
