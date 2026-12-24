# Session report: S15 Add text to a PDF, own questions, steadier checks

- Date: 2026-12-24
- Branch: s15a-add-text, s15b-texts, s15c-checks, and s15d-report (this report, the state file and one more test). All deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/36, /37, /38 and /39 (all merged)
- Commit range: 5ee0225..467de1d, then this report

## Summary for owner
- There is a new tool, "Add text to a PDF" («الكتابة على ملف PDF»). People click a page and type, in Arabic, English or both. They can also add ticks, crosses, dots and the date.
- The tool says clearly that it only adds. It cannot change or remove what is in the file, and the white background covers but does not delete.
- There is no bold text, because the fonts we ship have none.
- Text copied from the saved file is right in some programs and not in others, mostly for Arabic. It always looks right. Details are below.
- The compression and page tools now have questions of their own. The size pages no longer promise a result.
- Our checks use less memory on your computer, and the slowest one on GitHub takes about half the time.
- Everything is on staging. Nothing is public.
- For you: read the Arabic below, and try typing Arabic on a phone (steps 30 to 32 of `docs/PHONE_TEST.md`).

## Completed
| Task | Evidence |
| --- | --- |
| A1 Pages | Both addresses answer on staging, linked from the home page, `sign`, `fill-form` and `flatten`. Evidence for the words in `docs/KEYWORDS.md` |
| A2 What people can place | `e2e/add-text.spec.ts`: add, type, move by mouse, touch and keyboard, undo, redo, delete, save. At most 500 items a file and 1,000 characters a box, both with a message |
| A3 Output | Golden cases for plain text, a file with structure, turned and cropped pages, a protected file and a file with fields. `packages/golden/test/add-text.test.ts` reads back what was typed |
| A4 Honesty | In the introduction, the first two questions and beside the option. A file with fields gets a notice that names "Fill in a PDF form" |
| A5 Privacy | Zero-network tests in both languages and three engines. Fonts load before a file is chosen |
| A6 Budgets | `pnpm bench:pages --text`, 200 pages with 100 items. Longest stall while typing 57 / 10 / 30 ms and saving 154 / 160 / 170 ms (Chromium / Firefox / WebKit). The first run in Chromium had 86 ms. The limit for a stall is 100 ms |
| A7 Counts and links | Home page, search words, related tools, README, SPECS, ROADMAP, `docs/tools/add-text.md`, `docs/PHONE_TEST.md` |
| B1 Own questions | `page-bodies.test.ts`: at most three shared questions, and at most 60% shared text between two tool pages |
| B2 «يتم/تتم» | The test covers all Arabic content, the interface and the legal pages. It found the four known answers |
| B3 Descriptions | 12 reworded in each language. Rule in SPECS section 12, with a test |
| B4 List of texts | `docs/sessions/S15-texts.md` |
| C5 Reports | `docs/sessions/S14-report.md`, with its correction, and this file. The rule is in `CLAUDE.md` |
| C6 Memory | `scripts/ci/browser-workers.ts`, tested. 2 GB for each browser after 4 GB for the rest. It chose 6 here, and a full deployment passed with it. Six were measured at up to 6.2 GB |
| C7 CI time | WebKit in two parts, 6 and 10 minutes, was 19. Firefox too, as it took up to 16. The required check `e2e` waits for all parts |
| C8 Picture measurement | Waits for the enabled control and a drawn frame, with the helper of the file-drop test. Passed in three engines, in CI and in the deployment |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Bold text | The shipped fonts, Vazirmatn and Noto Sans, are regular only. The prompt made it depend on that | A later session, if you want it. It adds to what the page loads |
| A link to "Fill in a PDF form" in the tool | The isolation rules do not let the frame open another page | The tool names it, as the prompt allows |
| Text that every program copies in logical order | The file holds it in logical order, but programs guess the order anew | Known limit, see Questions |
| Corpus criterion | The library is empty | Stays open, as for the other tools |

## Test results
- Unit: 1,505/1,505 (includes golden)
- Golden file: 213/213
- E2E on CI: Chromium 1,068/1,068, Firefox 1,067/1,067, WebKit 1,067/1,067, mobile 1,061/1,061, dark 187/187. 29 skipped on purpose. The test of both limits came after these runs: 5/5 locally
- Corpus run: not run, the library is empty
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51566764385
- Live checks: green after part A (https://github.com/RMK90/pdf-tools/actions/runs/51566474956), part B (https://github.com/RMK90/pdf-tools/actions/runs/51569167661) and part C (https://github.com/RMK90/pdf-tools/actions/runs/51571939958)

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| None | | | | |

## Decisions made this session
- D-084 to D-089 record your answers and the rules below.
- Text that any of our tools writes is stored in the order it is read, not as it is seen (D-085). This also changed watermarks, page numbers, headers and signatures.
- The handle for resizing moved outwards, because on a phone it covered small things such as ticks. This also improves the sign tool.
- The picture measurement waits at most five seconds for a drawn frame, then goes on. Waiting without a limit was tried in S14 and failed, because WebKit on Windows can stop drawing.
- Firefox was split as well as WebKit, since it took nearly as long.
- `sign`, `fill-form` and `flatten` now have five related tools each.
- The answer in `fill-form` about files without fields now names the new tool.

### Arabic keys
- New: `colour.green` «أخضر», and these for the new tool:
  - `text.only` «تضيف هذه الأداة نصًا فوق الصفحة، ولا تستطيع تغيير النص الموجود في الملف أو حذفه.»
  - `text.hasFields`: في هذا الملف حقول نموذج، وأداة «تعبئة نموذج PDF» مخصصة لها. ويمكنك مع ذلك إضافة نص هنا فوق الصفحة.
  - `text.what` «ما الذي تريد إضافته؟»
  - `text.text` «نص»
  - `text.tick` «علامة صح»
  - `text.cross` «علامة خطأ»
  - `text.dot` «نقطة»
  - `text.add` «أضِف في وسط الصفحة»
  - `text.how` «أو انقر على المكان المطلوب في الصفحة.»
  - `text.size` «حجم الحروف»
  - `text.colour` «اللون»
  - `text.align` «المحاذاة»
  - `text.start` «بداية السطر»
  - `text.center` «الوسط»
  - `text.end` «نهاية السطر»
  - `text.paper` «خلفية بيضاء»
  - `text.paperNote` «تغطي ما تحتها ولا تحذفه. يبقى في الملف ويمكن استعادته، فلا تُخفِ بها معلومات خاصة.»
  - `text.edit` «عدّل النص»
  - `text.keys` «يفتح مفتاح Enter النص لتعديله.»
  - `text.item` «النص: {text}»
  - `text.typing` «اكتب النص هنا. ينهي مفتاح Escape الكتابة.»
  - `text.tooMany` «يتسع الملف لإضافة {count} عنصر كحد أقصى. أزل عنصرًا لتضيف غيره.»
  - `text.full` «يتسع مربع النص لعدد {count} حرف كحد أقصى. أضِف مربعًا آخر للمتابعة.»
  - `text.needsOne` «أضِف نصًا أو علامة إلى إحدى الصفحات أولًا.»
- Changed: none
- Removed: none

### Arabic for review: `add-text`
- **Title:** الكتابة على ملف PDF بالعربي مجانًا - إضافة نص على PDF
- **Description:** اكتب على ملف PDF بالعربي أو بالإنجليزية في أي مكان من الصفحة، وضع علامة صح أو تاريخ اليوم. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.
- **Heading:** الكتابة على ملف PDF
- **Introduction:** انقر على أي مكان في الصفحة واكتب: تفيدك إضافة نص على ملف PDF (بي دي اف) في تعبئة استمارة بلا حقول، ويمكنك الكتابة على ملف PDF بالجوال أيضًا. تضيف الأداة النص فوق الصفحة، ولا تستطيع تغيير النص الموجود في الملف أو حذفه.
- **Steps:** اختر ملف PDF، أو أفلِته فوق الأداة. / اختر ما تضيفه: نصًا أو علامة صح أو علامة خطأ أو نقطة أو التاريخ. ثم انقر على مكانه في الصفحة. / اكتب النص، واسحبه لنقله، وغيّر حجمه أو لونه أو محاذاته. / اضغط «احفظ الملف»، ثم نزّله.
- **Home page:** اكتب نصًا أو ضع علامة صح أو تاريخًا في أي مكان من ملف PDF.
- **Search words:** كتابة، إضافة نص على ملف pdf، الكتابة على ملف pdf بالجوال، اكتب على pdf، مربع نص، علامة صح، بي دي اف
- **Labels:** احفظ الملف / جارٍ إضافة النص… / ملفك جاهز، وفيه النص الذي أضفته.
- **هل يمكنني تعديل النص الموجود في ملف PDF أو حذفه؟** لا. هذه الأداة تضيف فقط، ويبقى ما في الملف كما هو تحت ما تكتبه. ولتصحيح كلمة، عدّلها في البرنامج الذي أُنشئ به المستند واحفظ ملف PDF جديدًا.
- **هل تحذف الخلفية البيضاء ما تحتها؟** لا. إنها تغطيه مثل ملصق ورقي. تبقى الكلمات تحتها داخل الملف، ويستطيع أي شخص نسخها أو استعادتها. لا تستخدمها لإزالة معلومات خاصة.
- **كيف أعبّئ استمارة PDF ليست فيها حقول؟** انقر على السطر المطلوب واكتب إجابتك، واختر علامة الصح أو الخطأ أو النقطة للمربعات. وإذا كانت في الملف حقول حقيقية قابلة للتعبئة، فأداة «تعبئة نموذج PDF» أسرع.
- **هل يمكنني كتابة العربية والإنجليزية في سطر واحد؟** نعم. يأخذ كل سطر اتجاهه من أول كلمة فيه، وتتصل الحروف العربية بشكل صحيح. وتبقى الأرقام كما تكتبها، 123 أو ١٢٣. ويتوفر شكل خط واحد لكل كتابة، ولا يتوفر خط عريض.
- **هل يمكن تحديد النص المضاف والبحث فيه؟** نعم. إنه نص حقيقي يُحفظ خطه داخل الملف، وليس صورة، فيظهر بالشكل نفسه على كل جهاز. وقد تنسخ بعض البرامج الأسطر العربية بأرقام أو مسافات في غير مكانها.
- **هل يوجد حد لما أضيفه؟** يمكنك إضافة 500 عنصر إلى الملف الواحد، ويتسع كل مربع نص لنحو 1000 حرف.
- **هل يُرفع ملفي؟** لا. تُعرض الصفحة ويُكتب نصك فيها على جهازك أنت. ويزول ما كتبته عند إغلاق الصفحة، لذلك احفظ الملف أولًا.

### Arabic questions for review: `compress`
- **أي الخيارات الثلاثة أختار؟** يناسب «أصغر» معظم الملفات: تبقى الصور بدقة 150 نقطة في البوصة، وهي واضحة على الشاشة. اختر «أصغر قليلًا» (220) لما ستطبعه، و«أصغر بكثير» (100) عندما لا يهمك إلا الحجم. ويمكنك الرجوع وتجربة خيار آخر.
- **كم سيصغر ملفي؟** يتوقف ذلك على محتواه. أكثر ما يصغر هو الصفحات الممسوحة والصور الفوتوغرافية، وكثيرًا ما تصل إلى جزء بسيط من حجمها. أما الملف الذي يغلب عليه النص فلا يصغر إلا قليلًا. وترى الحجمين قبل التنزيل.
- **ما الذي يُصغَّر؟** الصور في الأساس: تُخفَّض دقة الصور الفوتوغرافية والممسوحة إلى ما تحتاجه على الصفحة وتُحفظ بصيغة JPEG. ويُضغط باقي الملف بإحكام أكبر، وتُحذف الأجزاء غير المستخدمة والصور المصغّرة للصفحات.
- **ما الذي يبقى كما هو؟** يبقى النص نصًا، فيمكنك تحديده والبحث فيه ونسخه. وتبقى الإشارات المرجعية والروابط والتعليقات وحقول النماذج والمرفقات، وكذلك المسح بالأبيض والأسود والأجزاء الشفافة وملفات تعريف الألوان. والملف الذي يحتاج إلى كلمة مرور لفتحه يحتاج إلى كلمة المرور نفسها بعد الضغط، بتشفير AES-256. ولا تنتقل قيود الطباعة أو النسخ.
- **هل يمكن أن يكبر الملف؟** لا. إذا لم تكن النتيجة أصغر، يعود إليك ملفك كما هو وتخبرك الأداة بذلك. ويحدث هذا مع الملفات المضغوطة جيدًا من قبل، أو التي يغلب عليها النص.
- **هل يُرفع ملفي؟** لا. يُصغَّر الملف داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.

### Arabic questions for review: `compress-to-size`
- **هل أحصل على الحجم المطلوب بالضبط؟** الحجم الذي تكتبه حدّ أقصى. تبحث الأداة عن أفضل جودة لا تتجاوزه، فيكون الملف عادةً أصغر منه قليلًا، لا مساويًا له تمامًا.
- **كيف تجد الأداة الجودة المناسبة؟** تصنع من ملفك حتى خمس نسخ، من صور بجودة الطباعة نزولًا إلى صور صغيرة، وتقيس كل نسخة. وتحصل على أفضل نسخة لا يزيد حجمها على ما كتبته. وإذا كان ملفك ضمن الحجم من البداية، فلا تُمسّ صوره.
- **لماذا يتعذّر الوصول إلى حجم معيّن أحيانًا؟** لأن النصوص والخطوط والرسوم لا تُصغَّر، ولا تنزل دقة الصور عن 72 نقطة في البوصة حتى تبقى مقروءة. وإذا تجاوزت هذه النسخة أيضًا الحجم المطلوب، تخبرك الأداة بذلك وتعرضها عليك مع حجمها.
- **ماذا أفعل إذا بقي الملف كبيرًا؟** حوّل الصور إلى الرمادي، أو قسّم ملف PDF إلى ملفين وأرسلهما. وكحلّ أخير تعرض عليك الأداة تحويل كل صفحة إلى صورة واحدة. عندها لا يمكن تحديد النص أو البحث فيه أو قراءته بصوت عالٍ، وتختفي الروابط والتعليقات وحقول النماذج، فاحتفظ بملفك الأصلي.
- **يحسب النموذج بالكيلوبايت، فهل الحساب هنا مماثل؟** الكيلوبايت هنا 1000 بايت، والميجابايت 1000000 بايت. وتحسب بعض الأنظمة الكيلوبايت 1024 بايت، وهو أكبر قليلًا، فالملف الذي يناسب الحجم هنا يناسبه هناك أيضًا.
- **هل يبقى البحث في النص واستخدام الروابط ممكنًا؟** نعم، ما دمت لم تحوّل الصفحات إلى صور. وتبقى كذلك كلمة المرور التي يحتاجها الملف لفتحه.
- **هل يُرفع ملفي؟** لا. يُصغَّر الملف داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.

## Questions for owner
### Blocking
None

### Non-blocking
- We compared 14 typed lines, Arabic, English and mixed, as four programs read them from the saved file. Exact lines: 12 in PDFium (Chrome), 6 in Xpdf, 4 in pdf.js (Firefox) and 4 in MuPDF. Before this session it was 3, 5, 3 and 3. What remains is how those programs treat Arabic: brackets turned around, lost spaces between words, digits in reverse. Is that acceptable for launch? The page tells people so. Details: `docs/spikes/S10-text.md`.
- Should the new tool get bold text later?

## Rule conflicts or risks noticed
- No hard rule was touched.
- The acceptance point "extracts in logical order" holds for what the file stores, and only in part for what other programs copy, as above.
- The test of both limits was written after the code, so it was never seen failing. The CI split and the wait in the picture measurement have no test of their own; they were checked by running them.
- One CI run of part A failed: a test still expected the old order of text in Arabic headers. The test was corrected, not the tool.
- Nothing was tried on a real phone.
- Staging runs 467de1d. The last PR adds only a test and documents, so it was not deployed again.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- Fill the test library and run the corpus on all 22 tools, the one criterion they all still lack.
- The quick round of the competitor test, which closes the gate of Phase 0.
- The phone test on staging, now with typing Arabic.
- Name, domain, operator and legal review, which block the launch.
