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
  en: `Measured on one test photo of ${photoText('en').megapixels} megapixels, saved in each format.`,
  ar: `قياسات على صورة اختبار واحدة بدقة ${photoText('ar').megapixels} ميجابكسل، محفوظة بكل صيغة.`,
} as const;

const uploaded = {
  en: { question: 'Are my images uploaded?', answer: "No. They're converted on your device." },
  ar: { question: 'هل تُرفع صوري؟', answer: 'لا. تُحوَّل على جهازك.' },
} as const;

interface Own {
  readonly description: string;
  readonly intro: string;
  readonly howTo: readonly string[];
  readonly items: readonly (readonly [name: string, text: string])[];
  readonly next: { readonly text: string; readonly variant?: Pair };
  readonly faq: readonly (readonly [question: string, answer: string])[];
  readonly goodToKnow: readonly string[];
}

function pageOf(locale: Locale, from: string, to: string, own: Own): PageContent {
  const { description, intro, howTo, items, next, faq, goodToKnow } = own;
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
    faq: [...faq.map(([question, answer]) => ({ question, answer })), uploaded[locale]],
    goodToKnow,
  };
}

export const convertImagePages: Readonly<Record<Pair, Readonly<Record<Locale, PageContent>>>> = {
  'png-to-jpg': {
    en: pageOf('en', 'PNG', 'JPG', {
      description:
        'Turn PNG images into JPG files that are far smaller for photos and open everywhere. Several at once, free, and nothing is ever uploaded.',
      intro:
        'A photo saved as PNG is many times larger than it needs to be. Save it as JPG, one image or a whole folder at once.',
      howTo: ['Add your PNG images.', 'Click Convert images, then download each one or a ZIP.'],
      items: [
        ['File size', `Our photo was ${enPng} as PNG and ${enJpg} as JPG.`],
        [
          'Transparent areas',
          'They turn white, so a logo without a background gets a white box around it.',
        ],
        ['Sharp edges', 'Letters and thin lines can get faint smudges. Keep screenshots as PNG.'],
      ],
      next: { text: 'Need to go the other way?', variant: 'jpg-to-png' },
      faq: [
        [
          'Why did my screenshot hardly get smaller?',
          'PNG is already small for large areas of one colour. JPG saves space on photos, where every pixel is a little different.',
        ],
        [
          'Can I put another colour than white behind my logo?',
          'Not here. Place the logo on the background you want in a drawing program first, then convert it.',
        ],
      ],
      goodToKnow: [
        'JPG is saved at high quality, and on a photo you see no difference at normal size.',
        'Nearly every upload form and print shop accepts JPG. Fewer accept PNG.',
        'Keep the PNG if you plan to edit the image again.',
      ],
    }),
    ar: pageOf('ar', 'PNG', 'JPG', {
      description:
        'حوّل صور PNG إلى JPG لتصبح الصور الفوتوغرافية أصغر بكثير وتفتح في كل مكان. عدة صور معًا، مجانًا وبدون تسجيل، ولا يُرفع شيء إلى الإنترنت.',
      intro:
        'الصورة الفوتوغرافية بصيغة PNG أكبر مما تحتاج بمرات. احفظها بصيغة JPG، صورة واحدة أو مجموعة كاملة معًا.',
      howTo: ['أضف صور PNG.', 'اضغط «حوّل الصور»، ثم نزّل كل صورة وحدها أو ملف ZIP.'],
      items: [
        ['حجم الملف', `بلغت صورتنا ${arPng} بصيغة PNG و${arJpg} بصيغة JPG.`],
        ['الأجزاء الشفافة', 'تصبح بيضاء، فيظهر حول الشعار الذي لا خلفية له مربع أبيض.'],
        ['الحواف الحادة', 'قد تظهر شوائب خفيفة حول الحروف والخطوط الرفيعة. اترك لقطات الشاشة PNG.'],
      ],
      next: { text: 'تريد العكس؟', variant: 'jpg-to-png' },
      faq: [
        [
          'لماذا لم تصغر لقطة الشاشة إلا قليلًا؟',
          'لأن PNG صغيرة أصلًا مع المساحات الواسعة من لون واحد. أما JPG فتوفّر المساحة في الصور الفوتوغرافية، حيث يختلف كل بكسل قليلًا.',
        ],
        [
          'هل يمكن وضع لون غير الأبيض خلف الشعار؟',
          'ليس هنا. ضع الشعار على الخلفية التي تريدها في برنامج رسم أولًا، ثم حوّله.',
        ],
      ],
      goodToKnow: [
        'تُحفظ JPG بجودة عالية، ولا ترى فرقًا في صورة فوتوغرافية بالحجم العادي.',
        'تقبل كل النماذج ومحلات الطباعة تقريبًا صيغة JPG، ويقبل PNG عدد أقل منها.',
        'احتفظ بصورة PNG إذا كنت ستعدّلها لاحقًا.',
      ],
    }),
  },
  'jpg-to-png': {
    en: pageOf('en', 'JPG', 'PNG', {
      description:
        'Save JPG photos as PNG for programs and forms that accept nothing else. Works on many files at once, free, and nothing is uploaded.',
      intro:
        "Some programs, printers and games ask for PNG. Convert your JPG without losing anything more. The background isn't removed.",
      howTo: ['Add your JPG photos.', 'Click Convert images, then download each one or a ZIP.'],
      items: [
        ['File size', `It grows: ${enJpg} as JPG became ${enPng} as PNG.`],
        ['Quality', 'Unchanged. PNG keeps every pixel of the JPG, including any smudges it had.'],
        [
          'Background',
          "Unchanged. PNG can hold transparent areas, but converting doesn't make any.",
        ],
      ],
      next: { text: 'Is the file now too large? Go back with this page:', variant: 'png-to-jpg' },
      faq: [
        [
          'Does a JPG look better as a PNG?',
          "No. What the JPG lost doesn't come back. But nothing more is lost when you edit the PNG and save it again.",
        ],
        [
          'Will I get a transparent background?',
          'No, white stays white. For that you need a program that cuts out the subject.',
        ],
      ],
      goodToKnow: [
        'Location and camera details in the photo are removed.',
        'Photos taken sideways come out the right way up.',
        "If a form only complains about the file size, compress the JPG instead. PNG won't help.",
      ],
    }),
    ar: pageOf('ar', 'JPG', 'PNG', {
      description:
        'احفظ صور JPG بصيغة PNG للبرامج والنماذج التي لا تقبل غيرها. حوّل ملفات كثيرة معًا، مجانًا وبدون تسجيل، وتبقى صورك على جهازك.',
      intro:
        'تطلب بعض البرامج والطابعات والألعاب صيغة PNG. حوّل صورة JPG إليها من دون أن تفقد شيئًا إضافيًا. ولا تُزال خلفية الصورة.',
      howTo: ['أضف صور JPG.', 'اضغط «حوّل الصور»، ثم نزّل كل صورة وحدها أو ملف ZIP.'],
      items: [
        ['حجم الملف', `يزيد: ${arJpg} بصيغة JPG صارت ${arPng} بصيغة PNG.`],
        ['الجودة', 'لا تتغير. تحتفظ PNG بكل بكسل من صورة JPG، ومعه أي شوائب كانت فيها.'],
        ['الخلفية', 'لا تتغير. تستطيع PNG حفظ أجزاء شفافة، لكن التحويل لا يصنعها.'],
      ],
      next: { text: 'صار الملف كبيرًا جدًا؟ ارجع عبر هذه الصفحة:', variant: 'png-to-jpg' },
      faq: [
        [
          'هل تتحسن صورة JPG عندما تصبح PNG؟',
          'لا، ما فقدته لا يعود. لكنها لا تفقد المزيد عندما تعدّل صورة PNG وتحفظها من جديد.',
        ],
        [
          'هل أحصل على خلفية شفافة؟',
          'لا، يبقى الأبيض أبيض. تحتاج لذلك إلى برنامج يقص العنصر من الصورة.',
        ],
      ],
      goodToKnow: [
        'يُحذف من الصورة مكان التقاطها وبيانات الكاميرا.',
        'الصور الملتقطة بالعرض تظهر بالاتجاه الصحيح.',
        'إذا كانت مشكلة النموذج في حجم الملف فقط، فاضغط صورة JPG بدلًا من تحويلها، لأن PNG أكبر.',
      ],
    }),
  },
  'webp-to-jpg': {
    en: pageOf('en', 'WebP', 'JPG', {
      description:
        "Got a WebP from a website that your program won't open? Change it to JPG here, one or many. Free, no sign-up, and the files stay with you.",
      intro:
        'Websites like WebP because it is small, but older programs, printers and upload forms often refuse it. As a JPG, the same image opens practically anywhere.',
      howTo: ['Add your WebP files.', 'Click Convert images, then download each one or a ZIP.'],
      items: [
        ['File size', `Our test photo grew from ${enWebp} as WebP to ${enJpg} as JPG.`],
        ['Quality', "It's saved again at high quality. You shouldn't see a difference on a photo."],
        ['Animation', "A JPG can't move. You get the first frame of an animated WebP."],
      ],
      next: { text: 'For a logo or a drawing with transparent areas:', variant: 'webp-to-png' },
      faq: [
        [
          'Why do images I save from websites end in .webp?',
          'The site sends that format so its pages load faster, and your browser saves what it was sent. Nothing is wrong with the image.',
        ],
        [
          'Can I just rename the file to .jpg?',
          "No. The name changes, but the content doesn't, and some programs still refuse it.",
        ],
      ],
      goodToKnow: [
        'Transparent areas turn white.',
        'Location and camera details, if there are any, are removed.',
        "Need it in a document? You don't have to convert first: WebP can go straight into a PDF.",
      ],
    }),
    ar: pageOf('ar', 'WebP', 'JPG', {
      description:
        'هل حفظت صورة WebP من موقع ولا يفتحها برنامجك؟ غيّرها هنا إلى JPG، صورة واحدة أو صورًا كثيرة. مجانًا وبدون تسجيل، وتبقى الملفات عندك.',
      intro:
        'تفضّل المواقع صيغة WebP لصغر ملفاتها، لكن البرامج القديمة والطابعات ونماذج الرفع ترفضها كثيرًا. أما JPG فتفتح في كل مكان تقريبًا.',
      howTo: ['أضف ملفات WebP.', 'اضغط «حوّل الصور»، ثم نزّل كل صورة وحدها أو ملف ZIP.'],
      items: [
        ['حجم الملف', `كبرت صورة الاختبار من ${arWebp} بصيغة WebP إلى ${arJpg} بصيغة JPG.`],
        ['الجودة', 'تُحفظ من جديد بجودة عالية، ولا يُفترض أن تلاحظ فرقًا في صورة فوتوغرافية.'],
        ['الحركة', 'لا تتحرك صورة JPG. تحصل على اللقطة الأولى من ملف WebP المتحرك.'],
      ],
      next: { text: 'لشعار أو رسم فيه أجزاء شفافة:', variant: 'webp-to-png' },
      faq: [
        [
          'لماذا تنتهي الصور التي أحفظها من المواقع بـ ‎.webp؟',
          'يرسل الموقع هذه الصيغة لتُفتح صفحاته أسرع، ويحفظ متصفحك ما وصله. ولا عيب في الصورة.',
        ],
        [
          'هل يكفي تغيير اسم الملف إلى ‎.jpg؟',
          'لا. يتغير الاسم ولا يتغير المحتوى، وتبقى بعض البرامج ترفضه.',
        ],
      ],
      goodToKnow: [
        'تصبح الأجزاء الشفافة بيضاء.',
        'يُحذف مكان التصوير وبيانات الكاميرا، إن وُجدت.',
        'تحتاجها في مستند؟ لا داعي للتحويل أولًا: يمكن وضع WebP في ملف PDF مباشرة.',
      ],
    }),
  },
  'webp-to-png': {
    en: pageOf('en', 'WebP', 'PNG', {
      description:
        'Make a PNG from a WebP and keep its transparent areas, for logos, stickers and drawings. Free for any number of files, and nothing is uploaded.',
      intro:
        "PNG is the safe choice for a logo, a sticker or a drawing: transparent areas stay transparent and edges stay clean. A photo's background isn't removed.",
      howTo: ['Add your WebP images.', 'Click Convert images, then download each one or a ZIP.'],
      items: [
        ['Transparent areas', 'They stay transparent. A solid background stays too.'],
        ['Quality', 'Every pixel you see in the WebP is in the PNG.'],
        [
          'File size',
          `Small for flat colours, large for photos: our test photo went from ${enWebp} to ${enPng}.`,
        ],
      ],
      next: { text: 'For photos, this pair gives much smaller files:', variant: 'webp-to-jpg' },
      faq: [
        [
          'My sticker is animated. What happens to it?',
          "The PNG shows its first frame and doesn't move.",
        ],
        [
          'Can I edit the PNG afterwards?',
          'Yes, in nearly every drawing program, and saving it again costs no quality.',
        ],
      ],
      goodToKnow: [
        "If the WebP already had smudges from being compressed, they're in the PNG too.",
        'Older office programs open PNG but not WebP.',
        'For a website, keep the WebP. It loads faster.',
        'Location and camera details, if there are any, are removed.',
      ],
    }),
    ar: pageOf('ar', 'WebP', 'PNG', {
      description:
        'اصنع صورة PNG من WebP مع بقاء أجزائها الشفافة، للشعارات والملصقات والرسوم. مجانًا وبدون تسجيل لأي عدد من الملفات، ولا تُرفع صورك أبدًا.',
      intro:
        'صيغة PNG هي الخيار الآمن للشعار أو الملصق أو الرسم: تبقى الأجزاء الشفافة شفافة والحواف نقية. ولا تُزال خلفية الصور الفوتوغرافية.',
      howTo: ['أضف صور WebP.', 'اضغط «حوّل الصور»، ثم نزّل كل صورة وحدها أو ملف ZIP.'],
      items: [
        ['الأجزاء الشفافة', 'تبقى شفافة، وتبقى الخلفية المصمتة كما هي أيضًا.'],
        ['الجودة', 'كل بكسل تراه في WebP موجود في PNG.'],
        [
          'حجم الملف',
          `صغير للألوان المسطحة وكبير للصور الفوتوغرافية: انتقلت صورة الاختبار من ${arWebp} إلى ${arPng}.`,
        ],
      ],
      next: {
        text: 'للصور الفوتوغرافية، تعطي هاتان الصيغتان ملفات أصغر بكثير:',
        variant: 'webp-to-jpg',
      },
      faq: [
        ['ملصقي متحرك. ماذا يحدث له؟', 'تُظهر صورة PNG لقطته الأولى ولا تتحرك.'],
        [
          'هل أستطيع تعديل صورة PNG بعد ذلك؟',
          'نعم، في معظم برامج الرسم، ولا يفقدها الحفظ من جديد شيئًا من جودتها.',
        ],
      ],
      goodToKnow: [
        'إذا كانت في صورة WebP شوائب من ضغطها، فستبقى في PNG.',
        'تفتح برامج المكتب القديمة صور PNG ولا تفتح WebP.',
        'إذا كانت الصورة لموقع إلكتروني، فاحتفظ بصيغة WebP، لأنها تُحمَّل أسرع.',
        'يُحذف مكان التصوير وبيانات الكاميرا، إن وُجدت.',
      ],
    }),
  },
  'jfif-to-jpg': {
    en: pageOf('en', 'JFIF', 'JPG', {
      description:
        "Change JFIF to JPG with no loss at all: it's the same kind of image with another ending. Convert a whole batch for free, with nothing uploaded.",
      intro:
        'Windows sometimes saves images from the web with the ending .jfif, and forms refuse them. Inside, they are ordinary JPG files. Give them the ending that everything knows.',
      howTo: ['Add the .jfif files.', "Click Convert images. There's nothing to set."],
      items: [
        ['What changes', 'Only the ending of the name.'],
        ['What it costs', 'Nothing. No pixel changes, and the file size stays exactly the same.'],
        [
          'What stays inside',
          'Everything, including a location or a date if the file has one. Resize the image to remove those.',
        ],
      ],
      next: { text: 'For other formats, use the main page:' },
      faq: [
        [
          'What is a JFIF file?',
          'JFIF is the standard way to store a JPG, and practically every JPG follows it. The ending only shows up because of a Windows setting.',
        ],
        [
          'Could I just rename it myself?',
          "Yes, the result is the same. This saves time with many files, or on a phone or work computer that won't let you change the ending.",
        ],
      ],
      goodToKnow: [
        'JPG, JPEG, JFIF and JPE are four endings for the same format.',
        "Because the image isn't saved again, you can do this as often as you like.",
        'To avoid .jfif when you save an image, type .jpg at the end of the name yourself.',
      ],
    }),
    ar: pageOf('ar', 'JFIF', 'JPG', {
      description:
        'غيّر JFIF إلى JPG من دون أي فقد: إنها الصورة نفسها بامتداد آخر. حوّل صورة أو مجموعة كاملة مجانًا وبدون تسجيل، ومن دون رفعها إلى الإنترنت.',
      intro:
        'يحفظ Windows أحيانًا صور المواقع بالامتداد ‎.jfif فترفضها النماذج. وهي في داخلها ملفات JPG عادية. أعطها الامتداد الذي تعرفه كل البرامج.',
      howTo: ['أضف ملفات ‎.jfif.', 'اضغط «حوّل الصور»، ولا يوجد ما تضبطه.'],
      items: [
        ['ما الذي يتغير', 'امتداد الاسم فقط.'],
        ['ما الذي تخسره', 'لا شيء. لا يتغير أي بكسل، ويبقى حجم الملف نفسه تمامًا.'],
        ['ما الذي يبقى في الداخل', 'كل شيء، حتى المكان والتاريخ إن وُجدا. ولحذفهما غيّر حجم الصورة.'],
      ],
      next: { text: 'للصيغ الأخرى، استخدم الصفحة الرئيسية للأداة:' },
      faq: [
        [
          'ما هو ملف JFIF؟',
          'إنه الطريقة القياسية لحفظ صورة JPG، وتتبعها كل ملفات JPG تقريبًا. ولا يظهر هذا الامتداد إلا بسبب إعداد في Windows.',
        ],
        [
          'هل يمكنني تغيير الاسم بنفسي؟',
          'نعم، والنتيجة نفسها. وهذا أسرع مع ملفات كثيرة، أو على هاتف أو جهاز عمل لا يسمح بتغيير الامتداد.',
        ],
      ],
      goodToKnow: [
        'JPG وJPEG وJFIF وJPE أربعة امتدادات للصيغة نفسها.',
        'لا تُحفظ الصورة من جديد، فيمكنك تكرار ذلك كما تشاء.',
        'لتتجنب ‎.jfif عند حفظ صورة، اكتب ‎.jpg في نهاية الاسم بنفسك.',
      ],
    }),
  },
};
