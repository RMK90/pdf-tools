# Session report: S14 Exact-need pages, Arabic descriptions, speed budget

- Date: 2026-12-24
- Branch: s14a-variants, s14b-descriptions, s14c-budgets, and s14d-steady-sizes (a fix to one new test). All deleted; no branch other than `main` and no open PR remains
- PR: https://github.com/RMK90/pdf-tools/pull/32, /33, /34 and /35 (all merged)
- Commit range: eeacf6f..db86b0b

## Summary for owner
- Each of the 44 pages for an exact size or format now has its own text: what fits, how it will look, and which size to try next.
- Every measured figure on them comes from running our own tools on test files we made. They are not real customer files, and the pages say so.
- Each tool links to its size pages, and they link to each other. Typing "5 mb", "٥ ميجا" or "png" on the home page offers the right page.
- All 44 Arabic descriptions are rewritten. 21 English ones changed too, because no two may now start alike.
- Pages show their main content in about 1.1 s on a simulated slow phone. A change that takes it above 2 s is now rejected.
- Everything is on staging. Nothing is public.
- For you: read the Arabic below, and read and approve the privacy page and the terms. That approval is recorded as open again.

## Completed
| Task | Evidence |
| --- | --- |
| A1 Links | "Exact sizes" or "Formats" after the questions. On staging: all 44 variant pages and all 8 pages of tools with variants |
| A2 Search | Offers matching pages by size, pixels or format. Tested in `e2e/shell.spec.ts`; JavaScript budget met |
| A3 Crawl | `e2e/crawl.spec.ts`: every indexable page within two clicks, and the set equals the sitemap |
| A4 Own content | `pnpm sizes:measure` writes the data. `pnpm test:sizes` and `e2e/sizes.spec.ts` measure again. Method: `docs/tools/measured-sizes.md` |
| A5 Similarity | `page-bodies.test.ts`: at most 40% shared text where an exact-need page is involved. Its figures must also be in the data |
| B6 to B8 Arabic texts | 44 descriptions and 35 introductions. Tests for openings, «يتم/تتم» and length. Old and new texts: `docs/sessions/S14-texts.md` |
| C9 Paint budget | 2,000 ms, median of five, in `bench:pages` and CI. On `main`: 1,128 / 1,064 ms (EN home / merge), 1,152 / 1,076 ms (AR) |
| C10 Stall traces | `scripts/bench/trace.ts`, used by all four benchmarks with a stall budget, tested in three engines. No stall occurred |
| Records | Legal approval corrected in `PROJECT_STATE.md`; service worker deferred (D-080) |

## Not completed or deferred
| Task | Reason | Proposed handling |
| --- | --- | --- |
| Separate staging deployment and live check of part B | Stopped once by low memory, then failed twice on an unsteady new test | Deployed and checked together with part C. Part A had its own deployment and live check |

## Test results
- Unit: 1,456/1,456 (includes golden)
- Golden file: 202/202
- E2E on CI: Chromium 1,033/1,033, Firefox 1,032/1,032, WebKit 1,032/1,032, mobile 1,026/1,026, dark 175/175. 29 skipped on purpose
- Corpus run: not run, the library is empty
- CI on main: green, https://github.com/RMK90/pdf-tools/actions/runs/51471145475
- Live checks: green on the final deployment, https://github.com/RMK90/pdf-tools/actions/runs/51473850730

## Dependencies added or changed
| Name | Version | Licence | Verified at | Why |
| --- | --- | --- | --- | --- |
| None | | | | |

## Decisions made this session
- D-080 to D-083 record your answers and the rules for the new texts.
- Tolerance when measuring again: 5% of size and 3 DPI for documents. Pictures get 20% and 12 quality steps, because each browser has its own encoder.
- Two tool pages may share up to 86% of their text. See the question below.
- Stall traces are written by the page itself, in the same form for all three browsers.
- The picture measurement clicks without the mouse. It failed twice in deployments, once in Chromium and once in WebKit on Windows, both times at the click and not in the tool. It then passed 12 of 12 repeats, CI and the final deployment.

### Arabic keys
- New: `search.exact` «لهذا الطلب بالتحديد:», `tool.sizes` «أحجام ومقاسات محددة», `tool.formats` «الصيغ»
- Changed: `home.description`
- Removed: none

### Arabic for review: `compress-to-size/200kb`
- **Title:** ضغط PDF إلى 200 كيلو بايت مجانًا - تصغير حجم ملف PDF
- **Description:** صغّر حجم ملف PDF إلى 200 كيلو بايت أو أقل، لشهادة أو بطاقة هوية في نموذج. تبقى الصفحة الممسوحة واضحة. مجانًا، ولا يُرفع ملفك أبدًا.
- **Heading:** ضغط ملف PDF إلى 200 كيلوبايت
- **Introduction:** تقبل نماذج كثيرة ملفات لا يتجاوز حجمها 200 كيلو بايت. اختر ملف PDF وستجد الأداة أفضل جودة تناسب هذا الحجم، مع الاحتفاظ بالنصوص والروابط والإشارات المرجعية. تعمل الأداة داخل متصفحك.
- **Steps:** اختر ملف PDF، أو أفلِته فوق الأداة. / اترك الحجم 200 كيلوبايت، أو غيّره. / اضغط «صغّره إلى هذا الحجم». / قارن الصفحتين الأوليين والحجمين، ثم نزّل ملفك.
- **ما الذي يتسع له حجم 200 كيلوبايت؟** قياسات على ملفات اختبار أعددناها، بمسح دقته 300 نقطة في البوصة وصور دقتها 12 ميجابكسل. وقد تختلف نتيجتك.
  - المستندات المكتوبة: تقرير مكتوب من 50 صفحة حجمه 120 كيلوبايت مع خطوطه، فلا يحتاج إلى أي تغيير. أما كتاب من 200 صفحة فأكبر من ذلك، لأن نصه وحده يملأ 420 كيلوبايت.
  - المستندات الممسوحة بالألوان: تحتفظ الصفحة الواحدة بدقة 100 نقطة في البوصة، وهي واضحة على الشاشة. ومع صفحة ثانية تنزل الدقة إلى 72. ولم تنزل خمس صفحات عن 340 كيلوبايت.
  - صور الهاتف، صورة في كل صفحة: تبقى الصورة الواحدة بدقة 120 نقطة في البوصة، والصورتان بدقة 100. وحتى خمس صور تدخل بدقة 72 من دون أي مساحة زائدة. وتنتهي عشر صور عند 370 كيلوبايت.
  - صفحتان ممسوحتان بخط صغير أسهل قراءةً مع مساحة أكبر قليلًا: ضغط ملف PDF إلى 300 كيلوبايت
- **هل تكفي 200 كيلوبايت لشهادة أو بطاقة هوية؟** نعم إن كانت صفحة واحدة بالألوان، فقد بلغت صفحتنا 150 كيلوبايت. وضع وجهي البطاقة على صفحة واحدة قبل المسح، فكل صفحة إضافية تأتي بورقتها كاملة، والورقة هي ما يشغل معظم الملف.
- **لديّ خمس صفحات ممسوحة. ماذا أفعل؟** لا تتسع لها هذه المساحة بالألوان، فأصغر نسخة من صفحاتنا الخمس بلغت 340 كيلوبايت. أرسل الصفحات المطلوبة فقط، أو وزّعها على ملفين إذا كان النموذج يقبل أكثر من ملف، أو امسحها من جديد بالأبيض والأسود.

### Arabic for review: `resize-image/50kb`
- **Title:** تصغير حجم الصورة إلى 50 كيلو بايت مجانًا - ضغط الصورة
- **Description:** صغّر حجم صورتك إلى 50 كيلو بايت أو أقل، لصورة شخصية في نموذج أو ملف تعريف. تختار الأداة أفضل جودة ممكنة. مجانًا، ولا تُرفع صورتك أبدًا.
- **Heading:** تصغير حجم الصورة إلى 50 كيلوبايت
- **Introduction:** تقبل نماذج كثيرة صورًا لا يتجاوز حجمها 50 كيلو بايت. اختر صورتك وستجد الأداة أفضل جودة تناسب هذا الحجم. تعمل الأداة داخل متصفحك.
- **Steps:** اختر صورتك، أو أفلِتها فوق الأداة. / اترك الحد 50 كيلوبايت. وإذا طلب النموذج مقاسًا بالبكسل أيضًا، فاكتبه. / اضغط «غيّر حجم الصورة». / قارن الصورة قبل وبعد، ثم نزّلها.
- **ماذا يبقى من صورة الهاتف في 50 كيلوبايت؟** قياسات على صورتي اختبار طوليتين بدقة 12 ميجابكسل (3024 × 4032). تتراوح جودة JPG بين 1 و100. وقد تختلف نتيجتك.
  - كثيرة التفاصيل: احتفظت بعدد 430 × 570 بكسل بجودة 57: يمكن تمييز ما فيها، من دون الملمس الدقيق.
  - هادئة، كصورة شخصية: احتفظت بعدد 590 × 790 بكسل بجودة 45، وبقي الوجه أوضح ما فيها.
  - فيمَ تفيد: لصورة شخصية في نموذج أو ملف تعريف تُعرض بحجم طابع أو بطاقة تقريبًا. وعند تكبيرها تبدو أقل حدة، ولا يُقرأ الاسم على شارة الصدر.
  - لصورة سيفتحها الناس ويتأملونها، اصعد درجة واحدة: تصغير حجم الصورة إلى 100 كيلوبايت
- **يطلب النموذج 50 كيلوبايت ومقاسًا بالبكسل معًا. هل ينجح الأمران؟** نعم، اكتبهما معًا. بل إن طلب بكسلات أقل من 430 × 570 مفيد، لأن المساحة نفسها تمنح كل بكسل جودة أفضل. وإذا طلبت أكثر من ذلك بكثير، فقد تضطر الأداة إلى النزول عن المقاس المطلوب، وتخبرك بذلك.
- **هل أختار JPG أم PNG عند 50 كيلوبايت؟** JPG لأي صورة فوتوغرافية. فصيغة PNG تحفظ كل بكسل بدقة، ولا سبيل إلى تصغيرها إلا بحذف البكسلات، فلا يبقى منها إلا القليل. وتناسب PNG شعارًا بسيطًا أو رسمًا قليل الألوان.

### Arabic for review: `images-to-pdf/webp`
- **Title:** تحويل WebP إلى PDF مجانًا أونلاين - في ملف واحد وبجودة عالية
- **Description:** حوّل WebP إلى PDF بجودة عالية، لتُفتح الصور المحفوظة من المواقع في كل مكان، واجمع عدة صور في ملف واحد. مجانًا، ولا تُرفع صورك أبدًا.
- **Heading:** تحويل صور WebP إلى PDF
- **Introduction:** ضع صورة WebP أو أكثر في ملف PDF، لكل صورة صفحة. مفيد للصور المحفوظة من المواقع، والتي لا تفتحها برامج كثيرة. تعمل الأداة داخل متصفحك.
- **Steps:** اختر صورك، أو أفلِتها فوق الأداة. / رتّبها كما تريد. / اختر حجم الصفحات والهامش. / اضغط «أنشئ ملف PDF»، ثم نزّله.
- **صور WebP داخل ملف PDF** قسنا هذه الأرقام بهذه الأداة على صورة اختبار واحدة بدقة 12 ميجابكسل، محفوظة بكل صيغة.
  - حجم الملف: توقّع أن يكون ملف PDF أكبر من الصورة: صورة WebP حجمها 1.1 ميجابايت أصبحت ملف PDF حجمه 3.1 ميجابايت، لأن ملفات PDF لا تستوعب صيغة WebP نفسها.
  - الجودة: تُحفظ الصور الفوتوغرافية مرة أخرى بصيغة JPG وبجودة عالية، ولا يُفترض أن تلاحظ فرقًا. أما صورة WebP المحفوظة بلا فقد فتحتفظ بكل بكسل.
  - الأجزاء الشفافة: تبقى شفافة، كما في صيغة PNG.
  - متى تختارها: عندما يعطيك موقع ما هذه الصيغة، ويحتاج من تراسله إلى ملف يُفتح في كل مكان.
  - إذا كانت لديك الصورة نفسها بهذه الصيغة فاستخدمها، فهي تدخل الملف كما هي: تحويل صور JPG إلى PDF
- **لماذا وصلتني الصورة بصيغة WebP أصلًا؟** تفضّلها المواقع لأنها تسرّع فتح الصفحات. وعندما تحفظ صورة من صفحة كهذه، تحصل على الملف كما استخدمته الصفحة. ولا تعرف برامج كثيرة للمستندات والطباعة هذه الصيغة، وملف PDF يحل المشكلة.
- **هل يمكن جمع WebP وصور أخرى في ملف PDF واحد؟** نعم. أضفها كلها إلى القائمة، بأي خليط من WebP وJPG وPNG وGIF وBMP. تعامل الأداة كل صورة بما يناسب صيغتها، وتعطيها صفحة خاصة بها.

## Questions for owner
### Blocking
None

### Non-blocking
- Some main tool pages share up to 85% of their text, mostly through common questions you approved. `compress` and `compress-to-size` are the closest pair. Should a later session give them questions of their own? I left approved text alone.
- Five Arabic answers in the questions still say «يتم كل شيء داخل متصفحك» (`sign`, `watermark`, `page-numbers`, `header-footer`) or similar. The rule covered descriptions and introductions only. Change them too?

## Rule conflicts or risks noticed
- No hard rule was touched.
- The figures describe synthetic files. Once the test library has real scans and photos, compare them.
- If compression changes, the figures update after a new measurement, but the sentences around them must be read again. `docs/tools/measured-sizes.md` says so.
- WebKit's CI job now takes up to 18 of its 30 minutes, from about 13.
- The full browser suite with ten browsers at once coincided with the owner's computer running out of memory. Five worked.

## State files updated
- PROJECT_STATE.md: yes
- docs/THIRD_PARTY.md: not needed
- DECISIONS.md: yes

## Suggested next session
- Fill the test library and run the corpus on all 21 tools, the one criterion they all still lack.
- The quick round of the competitor test, which closes the gate of Phase 0.
- The phone test on staging, to replace the provisional phone budgets.
- Own questions for the tool pages that are most alike.
- Name, domain, operator and legal review, which block the launch.

---

**Correction to the second non-blocking question:** four answers use «يتم كل شيء داخل متصفحك», one each in `sign`, `watermark`, `page-numbers` and `header-footer`. The report says five; please read it as four.
