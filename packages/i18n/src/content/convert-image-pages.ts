import type { Locale } from '../locales.ts';
import { formatOf, photoText } from './measured/index.ts';
import type { PageContent } from './types.ts';

/** The pages for a pair of formats, by the id of the variant. */
type Pair = 'png-to-jpg' | 'jpg-to-png' | 'webp-to-jpg' | 'webp-to-png' | 'jfif-to-jpg';

const [enJpg, enPng, enWebp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('en', format).file,
) as [string, string, string];
const [arJpg, arPng, arWebp] = (['jpg', 'png', 'webp'] as const).map(
  (format) => formatOf('ar', format).file,
) as [string, string, string];

const note = {
  en: `Sizes measured on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.`,
  ar: `قسنا الأحجام على صورة اختبار واحدة بدقة ${photoText('ar').megapixels} ميجابكسل، محفوظة بكل صيغة.`,
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
}

function pageOf(locale: Locale, from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq } = own;
  return {
    title:
      locale === 'en'
        ? `${from} to ${to} converter free online - no sign-up`
        : `تحويل ${from} إلى ${to} مجانًا أونلاين - بجودة عالية`,
    description,
    h1: locale === 'en' ? `Convert ${from} to ${to}` : `تحويل ${from} إلى ${to}`,
    intro,
    howTo,
    details: {
      heading: locale === 'en' ? `${from} and ${to} compared` : `الفرق بين ${from} و${to}`,
      note: note[locale],
      items: items.map(([name, text]) => ({ name, text })),
      next,
    },
    faq: faq.map(([question, answer]) => ({ question, answer })),
  };
}

export const convertImagePages: Readonly<Record<Pair, Readonly<Record<Locale, PageContent>>>> = {
  'png-to-jpg': {
    en: pageOf('en', 'PNG', 'JPG', {
      description:
        'Turn PNG pictures into JPG files that are far smaller for photos and open everywhere. Several at once, free, and nothing is ever uploaded.',
      intro:
        'A photo saved as PNG is many times larger than it needs to be. Save it as JPG here, one picture or a whole folder of them, right in your browser.',
      howTo: [
        'Add your PNG pictures.',
        'Leave the format at JPG and select “Convert”.',
        'Download the picture, or all of them in one ZIP file.',
      ],
      items: [
        ['Size', `Our photo took ${enPng} as PNG and ${enJpg} as JPG.`],
        [
          'See-through parts',
          'JPG has none. They become white, so a logo without a background gets a white box around it.',
        ],
        ['Sharp edges', 'Letters and thin lines can get faint smudges. Keep screenshots as PNG.'],
      ],
      next: { text: 'Need to go the other way?', variant: 'jpg-to-png' },
      faq: [
        [
          'Why did the size of my screenshot hardly change?',
          'PNG is made for pictures with large areas of one colour, and is already small there. JPG saves room on photos, where every pixel is a little different.',
        ],
        [
          'Can I choose another colour than white behind my logo?',
          'Not here. Put the logo on the background you want in a drawing program first, then convert it.',
        ],
      ],
    }),
    ar: pageOf('ar', 'PNG', 'JPG', {
      description:
        'حوّل صور PNG إلى JPG لتصبح الصور الفوتوغرافية أصغر بكثير وتفتح في كل مكان. عدة صور معًا، مجانًا ومن دون حساب، ولا يُرفع شيء إلى الإنترنت.',
      intro:
        'الصورة الفوتوغرافية المحفوظة بصيغة PNG أكبر مما تحتاج بمرات. احفظها هنا بصيغة JPG، صورة واحدة أو مجموعة كاملة، داخل متصفحك مباشرة.',
      howTo: [
        'أضف صور PNG.',
        'اترك الصيغة على JPG واضغط «حوّل».',
        'نزّل الصورة، أو كل الصور في ملف ZIP واحد.',
      ],
      items: [
        ['الحجم', `بلغت صورتنا ${arPng} بصيغة PNG و${arJpg} بصيغة JPG.`],
        [
          'الأجزاء الشفافة',
          'لا توجد في JPG، فتصبح بيضاء. لذلك يظهر حول الشعار الذي لا خلفية له مربع أبيض.',
        ],
        ['الحواف الحادة', 'قد تظهر شوائب خفيفة حول الحروف والخطوط الرفيعة. اترك لقطات الشاشة PNG.'],
      ],
      next: { text: 'هل تريد العكس؟', variant: 'jpg-to-png' },
      faq: [
        [
          'لماذا لم يتغير حجم لقطة الشاشة تقريبًا؟',
          'صُممت PNG للصور التي فيها مساحات كبيرة بلون واحد، وهي صغيرة فيها أصلًا. أما JPG فتوفّر في الصور الفوتوغرافية، حيث يختلف كل بكسل قليلًا عن جاره.',
        ],
        [
          'هل يمكنني اختيار لون غير الأبيض خلف الشعار؟',
          'ليس هنا. ضع الشعار على الخلفية التي تريدها في برنامج رسم أولًا، ثم حوّله.',
        ],
      ],
    }),
  },
  'jpg-to-png': {
    en: pageOf('en', 'JPG', 'PNG', {
      description:
        'Save JPG photos as PNG for programs and forms that take nothing else. Works on many files at a time, free, and your photos stay on your device.',
      intro:
        'Some programs, printers and games ask for PNG. This turns your JPG into one without losing anything more. It does not remove the background of a picture.',
      howTo: [
        'Choose the JPG photos you want to change.',
        'Check that PNG is chosen, then select “Convert”.',
        'Save the new files. A ZIP holds them all if there are several.',
      ],
      items: [
        ['File size', `Expect more, not less: ${enJpg} as JPG became ${enPng} as PNG.`],
        [
          'Quality',
          'It stays as it is. PNG keeps every pixel of the JPG, with any smudges that the JPG had.',
        ],
        [
          'Background',
          'It stays too. PNG can hold see-through parts, but converting does not make any.',
        ],
      ],
      next: { text: 'Is the file now too large? Go back with this page:', variant: 'png-to-jpg' },
      faq: [
        [
          'Does a JPG look better once it is a PNG?',
          'No. What a JPG has lost does not come back. The gain is only that nothing more is lost when you edit the PNG and save it again and again.',
        ],
        [
          'Will I get a transparent background?',
          'No. White stays white. To make a background see-through, you need a program that cuts out the subject.',
        ],
      ],
    }),
    ar: pageOf('ar', 'JPG', 'PNG', {
      description:
        'احفظ صور JPG بصيغة PNG للبرامج والنماذج التي لا تقبل غيرها. تعمل الأداة على ملفات كثيرة معًا، مجانًا، وتبقى صورك على جهازك.',
      intro:
        'تطلب بعض البرامج والطابعات والألعاب صيغة PNG. تحوّل هذه الصفحة صورة JPG إليها من دون أن تفقد شيئًا إضافيًا. وهي لا تزيل خلفية الصورة.',
      howTo: [
        'اختر صور JPG التي تريد تغييرها.',
        'تأكد من اختيار PNG، ثم اضغط «حوّل».',
        'احفظ الملفات الجديدة. وإذا كانت عدة ملفات، تجدها كلها في ملف ZIP.',
      ],
      items: [
        ['حجم الملف', `توقّع زيادة لا نقصانًا: ${arJpg} بصيغة JPG صارت ${arPng} بصيغة PNG.`],
        ['الجودة', 'تبقى كما هي. تحتفظ PNG بكل بكسل من صورة JPG، ومعه أي شوائب كانت فيها.'],
        ['الخلفية', 'تبقى أيضًا. تستطيع PNG حفظ أجزاء شفافة، لكن التحويل لا يصنعها.'],
      ],
      next: { text: 'هل صار الملف كبيرًا جدًا؟ ارجع عبر هذه الصفحة:', variant: 'png-to-jpg' },
      faq: [
        [
          'هل تتحسن صورة JPG عندما تصبح PNG؟',
          'لا. ما فقدته صورة JPG لا يعود. الفائدة الوحيدة أنها لا تفقد المزيد عندما تعدّل صورة PNG وتحفظها مرة بعد مرة.',
        ],
        [
          'هل أحصل على خلفية شفافة؟',
          'لا. يبقى الأبيض أبيض. ولجعل الخلفية شفافة تحتاج إلى برنامج يقص العنصر من الصورة.',
        ],
      ],
    }),
  },
  'webp-to-jpg': {
    en: pageOf('en', 'WebP', 'JPG', {
      description:
        'Got a WebP from a website that your program will not open? Change it to JPG here, one or many. Free, no account, and the files stay with you.',
      intro:
        'Websites like WebP because it is small. Older programs, printers and upload forms often refuse it. As a JPG, the same picture opens practically anywhere.',
      howTo: [
        'Drop the WebP files on the tool, or pick them from your folder.',
        'JPG is already chosen. Select “Convert”.',
        'Download the result, or the ZIP with every picture in it.',
      ],
      items: [
        ['How large it gets', `The test photo grew from ${enWebp} as WebP to ${enJpg} as JPG.`],
        [
          'How it looks',
          'It is saved once more, at a high quality. You should not see a difference on a photo.',
        ],
        ['Moving pictures', 'A JPG cannot move. You get the first picture of a moving WebP.'],
      ],
      next: { text: 'For a logo or a drawing with see-through parts:', variant: 'webp-to-png' },
      faq: [
        [
          'Why do pictures I save from websites end in .webp?',
          'The site sends that format to make its pages load faster, and your browser saves what it was sent. Nothing is wrong with the picture.',
        ],
        [
          'Is it enough to rename the file to .jpg?',
          'No. The name changes, but what is inside does not. Some programs look inside and still refuse it.',
        ],
      ],
    }),
    ar: pageOf('ar', 'WebP', 'JPG', {
      description:
        'هل حفظت صورة WebP من موقع ولا يفتحها برنامجك؟ غيّرها هنا إلى JPG، صورة واحدة أو صورًا كثيرة. مجانًا ومن دون حساب، وتبقى الملفات عندك.',
      intro:
        'تفضّل المواقع صيغة WebP لأن ملفاتها صغيرة، لكن البرامج القديمة والطابعات ونماذج الرفع ترفضها كثيرًا. أما بصيغة JPG فتفتح الصورة نفسها في كل مكان تقريبًا.',
      howTo: [
        'أفلِت ملفات WebP فوق الأداة، أو اخترها من مجلدك.',
        'صيغة JPG مختارة مسبقًا. اضغط «حوّل».',
        'نزّل النتيجة، أو ملف ZIP وفيه كل الصور.',
      ],
      items: [
        ['كم يصبح حجمها', `كبرت صورة الاختبار من ${arWebp} بصيغة WebP إلى ${arJpg} بصيغة JPG.`],
        ['كيف تبدو', 'تُحفظ مرة أخرى بجودة عالية، ولا يُفترض أن تلاحظ فرقًا في صورة فوتوغرافية.'],
        ['الصور المتحركة', 'لا تتحرك صورة JPG. تحصل على أول صورة من ملف WebP المتحرك.'],
      ],
      next: { text: 'لشعار أو رسم فيه أجزاء شفافة:', variant: 'webp-to-png' },
      faq: [
        [
          'لماذا تنتهي الصور التي أحفظها من المواقع بـ ‎.webp؟',
          'يرسل الموقع هذه الصيغة لتُفتح صفحاته أسرع، ويحفظ متصفحك ما وصله. ولا عيب في الصورة.',
        ],
        [
          'هل يكفي أن أغيّر اسم الملف إلى ‎.jpg؟',
          'لا. يتغير الاسم ولا يتغير ما في داخله. وتنظر بعض البرامج إلى الداخل فترفضه أيضًا.',
        ],
      ],
    }),
  },
  'webp-to-png': {
    en: pageOf('en', 'WebP', 'PNG', {
      description:
        'Make a PNG from a WebP and keep its see-through parts, for logos, stickers and drawings. Free for any number of files, all on your own device.',
      intro:
        'For a logo, a sticker or a drawing, PNG is the safe choice: clear parts stay clear and edges stay clean. The background of a photo is not removed.',
      howTo: [
        'Pick your WebP pictures.',
        'Keep PNG as the new format and select “Convert”.',
        'Save the PNG. Several arrive together as a ZIP.',
      ],
      items: [
        [
          'Clear parts',
          'They stay see-through. A WebP with a solid background keeps that background, since converting does not remove one.',
        ],
        ['Detail', 'Every pixel you see in the WebP is in the PNG.'],
        [
          'Room it takes',
          `Little for flat colours, a lot for photos: the test photo went from ${enWebp} to ${enPng}.`,
        ],
      ],
      next: { text: 'For photos, this pair gives much smaller files:', variant: 'webp-to-jpg' },
      faq: [
        [
          'My sticker moves. What happens to it?',
          'The PNG shows its first picture and does not move.',
        ],
        [
          'Can I edit the PNG afterwards?',
          'Yes, in nearly every drawing program, and saving it again costs no quality.',
        ],
      ],
    }),
    ar: pageOf('ar', 'WebP', 'PNG', {
      description:
        'اصنع صورة PNG من WebP مع بقاء أجزائها الشفافة، للشعارات والملصقات والرسوم. مجانًا لأي عدد من الملفات، وكل ذلك على جهازك وحده.',
      intro:
        'للشعار أو الملصق أو الرسم، صيغة PNG هي الخيار الآمن: تبقى الأجزاء الشفافة شفافة والحواف نظيفة. ولا تُزال خلفية الصور الفوتوغرافية.',
      howTo: [
        'اختر صور WebP.',
        'اترك الصيغة الجديدة على PNG واضغط «حوّل».',
        'احفظ صورة PNG. وتصل الصور المتعددة معًا في ملف ZIP.',
      ],
      items: [
        [
          'الأجزاء الشفافة',
          'تبقى شفافة. أما صورة WebP ذات الخلفية المصمتة فتحتفظ بخلفيتها، لأن التحويل لا يزيل الخلفية.',
        ],
        ['التفاصيل', 'كل بكسل تراه في WebP موجود في PNG.'],
        [
          'مساحة التخزين',
          `قليلة للألوان المسطحة وكبيرة للصور الفوتوغرافية: انتقلت صورة الاختبار من ${arWebp} إلى ${arPng}.`,
        ],
      ],
      next: {
        text: 'للصور الفوتوغرافية، تعطي هاتان الصيغتان ملفات أصغر بكثير:',
        variant: 'webp-to-jpg',
      },
      faq: [
        ['ملصقي متحرك. ماذا يحدث له؟', 'تُظهر صورة PNG أول صورة منه ولا تتحرك.'],
        [
          'هل أستطيع تعديل صورة PNG بعد ذلك؟',
          'نعم، في معظم برامج الرسم، ولا يفقدها الحفظ من جديد شيئًا من جودتها.',
        ],
      ],
    }),
  },
  'jfif-to-jpg': {
    en: pageOf('en', 'JFIF', 'JPG', {
      description:
        'Change JFIF to JPG with no loss at all: it is the same kind of picture under another ending. Do a whole batch for free, without uploading it.',
      intro:
        'Windows sometimes saves pictures from the web with the ending .jfif, and then forms turn them away. Inside, they are ordinary JPG files. This gives them the ending that everything knows.',
      howTo: [
        'Add the .jfif files.',
        'Select “Convert”. There is nothing to set.',
        'Download them with the ending .jpg.',
      ],
      items: [
        [
          'What changes',
          'Only the ending of the name. The picture inside is handed over untouched.',
        ],
        ['What it costs', 'Nothing: no pixel changes, and the file has exactly the same size.'],
        [
          'What stays inside',
          'Everything, also a place or a date if the file holds one. To remove those, use the tool that resizes images.',
        ],
      ],
      next: { text: 'For other kinds of pictures, use the page for all formats:' },
      faq: [
        [
          'What is a JFIF file?',
          'JFIF is the name of the standard way to store a JPG picture. Practically every JPG file follows it. The ending only shows up because of a setting in Windows.',
        ],
        [
          'Could I just rename it myself?',
          'Yes, that does the same. This page saves you the work for many files, and where a phone or a company computer does not let you change the ending.',
        ],
      ],
    }),
    ar: pageOf('ar', 'JFIF', 'JPG', {
      description:
        'غيّر JFIF إلى JPG من دون أي فقد: إنها الصورة نفسها بامتداد آخر. حوّل صورة أو مجموعة كاملة مجانًا ومن دون رفعها إلى الإنترنت.',
      intro:
        'يحفظ نظام Windows أحيانًا صور المواقع بالامتداد ‎.jfif فترفضها النماذج. وهي في داخلها ملفات JPG عادية. تعطيها هذه الصفحة الامتداد الذي تعرفه كل البرامج.',
      howTo: ['أضف ملفات ‎.jfif.', 'اضغط «حوّل». لا يوجد ما تضبطه.', 'نزّلها بالامتداد ‎.jpg.'],
      items: [
        ['ما الذي يتغير', 'الامتداد فقط. وتحصل على الصورة التي في الداخل كما هي.'],
        ['ما الذي تخسره', 'لا شيء: لا يتغير أي بكسل، ويبقى حجم الملف نفسه تمامًا.'],
        [
          'ما الذي يبقى في الداخل',
          'كل شيء، حتى المكان أو التاريخ إن كان الملف يحملهما. ولحذفهما استخدم أداة تغيير حجم الصورة.',
        ],
      ],
      next: { text: 'لأنواع الصور الأخرى، استخدم صفحة كل الصيغ:' },
      faq: [
        [
          'ما هو ملف JFIF؟',
          'اسم الطريقة القياسية لحفظ صورة JPG، وتتبعها كل ملفات JPG تقريبًا. ولا يظهر هذا الامتداد إلا بسبب إعداد في Windows.',
        ],
        [
          'هل يمكنني تغيير الاسم بنفسي؟',
          'نعم، والنتيجة نفسها. توفّر عليك هذه الصفحة العمل عندما تكون الملفات كثيرة، أو عندما لا يسمح لك الهاتف أو جهاز العمل بتغيير الامتداد.',
        ],
      ],
    }),
  },
};
