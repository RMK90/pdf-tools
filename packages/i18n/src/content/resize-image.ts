import type { Locale } from '../locales.ts';
import { pictureSizes } from './picture-sizes.ts';
import { sizeTexts, type SizeUnit } from './sizes.ts';
import type { PageContent, Question, ToolContent } from './types.ts';

const faq: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'Which pictures can I use?',
      answer:
        'JPG, PNG, WebP, GIF and BMP, and HEIC photos in browsers that can show them, such as Safari. The result is a JPG or a PNG. Of a moving GIF, only the first picture is kept.',
    },
    {
      question: 'How is a picture made to fit a number of kilobytes?',
      answer:
        'The tool first lowers the quality of the JPG, step by step, to the best that fits. If that is not enough, it also takes pixels away, and tells you so. A kilobyte is counted as 1,000 bytes, so the result also fits where 1,024 are counted.',
    },
    {
      question: 'Can every picture reach the size I ask for?',
      answer:
        'Nearly every picture can, but a small limit costs detail. If it cannot be done, you get the smallest version the tool could make, and its size. PNG has no quality to lower, so choose JPG for small limits.',
    },
    {
      question: 'My form asks for an exact size in pixels. What should I choose?',
      answer:
        'Choose “Exact size in pixels” and enter the width and height. “Show all of it” adds white around the picture where the shapes differ, or see-through room in a PNG. “Fill the size” cuts off the sides instead. With a very small limit in kilobytes as well, the picture may need fewer pixels than you asked for. The result shows its size, so check it.',
    },
    {
      question: 'What happens to the place and date stored in a photo?',
      answer:
        'They are removed, along with everything else a camera or phone stores in the file. Your original stays as it is.',
    },
    {
      question: 'Is my picture uploaded?',
      answer:
        'No. It is resized in your browser, on your device. Your picture is never sent to a server.',
    },
  ],
  ar: [
    {
      question: 'ما الصور التي يمكنني استخدامها؟',
      answer:
        'صور JPG وPNG وWebP وGIF وBMP، وصور HEIC في المتصفحات القادرة على عرضها مثل Safari. وتكون النتيجة بصيغة JPG أو PNG. ومن صورة GIF المتحركة تُحفظ الصورة الأولى فقط.',
    },
    {
      question: 'كيف تُصغَّر الصورة إلى عدد محدد من الكيلوبايت؟',
      answer:
        'تخفض الأداة أولًا جودة JPG تدريجيًا إلى أفضل جودة تناسب الحجم. فإن لم يكفِ ذلك، تقلّل عدد البكسلات أيضًا وتخبرك بذلك. ويُحسب الكيلوبايت 1000 بايت، فتناسب النتيجة أيضًا الجهات التي تحسبه 1024.',
    },
    {
      question: 'هل يمكن لكل صورة أن تصل إلى الحجم الذي أطلبه؟',
      answer:
        'معظم الصور يمكنها ذلك، لكن الحد الصغير يُفقدها بعض التفاصيل. وإذا تعذّر الأمر، تحصل على أصغر نسخة أمكن إنشاؤها مع حجمها. ولا يمكن خفض جودة صيغة PNG، فاختر JPG للأحجام الصغيرة.',
    },
    {
      question: 'يطلب النموذج مقاسًا محددًا بالبكسل. ماذا أختار؟',
      answer:
        'اختر «مقاس محدد بالبكسل» واكتب العرض والارتفاع. يضيف خيار «إظهار الصورة كاملة» مساحة بيضاء حول الصورة عند اختلاف الشكل، أو مساحة شفافة في PNG. أما «ملء المقاس» فيقصّ الأطراف الزائدة. وإذا حددت معه حدًا صغيرًا جدًا بالكيلوبايت، فقد تحتاج الصورة إلى بكسلات أقل مما طلبت. تعرض النتيجة مقاسها، فتحقق منه.',
    },
    {
      question: 'ماذا يحدث للمكان والتاريخ المحفوظين في الصورة؟',
      answer: 'يُحذفان مع كل ما تحفظه الكاميرا أو الهاتف في الملف. ويبقى ملفك الأصلي كما هو.',
    },
    {
      question: 'هل تُرفع صورتي؟',
      answer: 'لا. يُغيَّر حجم الصورة داخل متصفحك وعلى جهازك، ولا تُرسل إلى أي خادم أبدًا.',
    },
  ],
};

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

/** The sizes of the exact-need pages, as packages/tools/src/images.ts names them. */
const sizes = [
  [20, 'KB'],
  [50, 'KB'],
  [100, 'KB'],
  [200, 'KB'],
  [500, 'KB'],
  [1, 'MB'],
  [2, 'MB'],
] as const;

const variant = (amount: number, unit: SizeUnit): Readonly<Record<Locale, PageContent>> => {
  const { id, en, closed, ar, typed } = sizeTexts(amount, unit);
  const own = ownText(id);
  return {
    en: {
      title: `Resize image to ${closed} free - compress image to ${en}`,
      description: `Resize an image to ${en} or less for a form or an application. The tool will compress the image to the best quality that fits. Nothing is uploaded.`,
      h1: `Resize an image to ${en}`,
      intro: `Many forms accept photos of at most ${en}. Choose your picture and the tool finds the best quality that fits. It all happens in your browser.`,
      howTo: [
        'Choose your picture, or drop it on the tool.',
        `Leave the limit at ${en}. If the form also asks for a size in pixels, enter it.`,
        'Select “Resize the picture”.',
        'Compare before and after, then download the picture.',
      ],
      ...own.en,
    },
    ar: {
      title: `تصغير حجم الصورة إلى ${typed} مجانًا - ضغط الصورة`,
      description: `أداة مجانية تتيح لك تصغير حجم الصورة إلى ${typed} أو أقل، لنموذج أو طلب تقديم. يتم ضغط الصورة بأفضل جودة تناسب الحجم، ولا تُرفع أبدًا.`,
      h1: `تصغير حجم الصورة إلى ${ar}`,
      intro: `تقبل نماذج كثيرة صورًا لا يتجاوز حجمها ${typed}. اختر صورتك وستجد الأداة أفضل جودة تناسب هذا الحجم. يتم كل ذلك داخل متصفحك.`,
      howTo: [
        'اختر صورتك، أو أفلِتها فوق الأداة.',
        `اترك الحد ${ar}. وإذا طلب النموذج مقاسًا بالبكسل أيضًا، فاكتبه.`,
        'اضغط «غيّر حجم الصورة».',
        'قارن الصورة قبل وبعد، ثم نزّلها.',
      ],
      ...own.ar,
    },
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): Readonly<Record<Locale, PageContent>> => {
  const own = ownText(`${String(width)}x${String(height)}`);
  const [en, ar] = [`${String(width)} x ${String(height)}`, `${String(width)} × ${String(height)}`];
  return {
    en: {
      title: `Resize image to ${en} pixels online free`,
      description: `Resize an image to ${en} pixels, showing all of the picture or filling the whole size. Free, without an account, and your picture is never uploaded.`,
      h1: `Resize an image to ${en} pixels`,
      intro: `Get a picture that is exactly ${String(width)} pixels wide and ${String(height)} pixels high. Show all of it, with room added where the shape differs, or fill the size and cut off the sides. It all happens in your browser.`,
      howTo: [
        'Choose your picture, or drop it on the tool.',
        `Leave the size at ${String(width)} by ${String(height)}, and choose what happens if the shape differs.`,
        'Select “Resize the picture”.',
        'Compare before and after, then download the picture.',
      ],
      ...own.en,
    },
    ar: {
      title: `تغيير حجم الصورة إلى ${ar} بكسل مجانًا`,
      description: `أداة مجانية تتيح لك تغيير حجم الصورة إلى ${ar} بكسل، مع إظهار الصورة كاملة أو ملء المقاس كله. من دون حساب، ولا تُرفع صورتك إلى أي خادم أبدًا.`,
      h1: `تغيير حجم الصورة إلى ${ar} بكسل`,
      intro: `احصل على صورة عرضها ${String(width)} بكسل وارتفاعها ${String(height)} بكسل بالضبط. أظهِر الصورة كاملة مع مساحة حولها عند اختلاف الشكل، أو املأ المقاس مع قص الأطراف الزائدة. يتم كل ذلك داخل متصفحك.`,
      howTo: [
        'اختر صورتك، أو أفلِتها فوق الأداة.',
        `اترك العرض ${String(width)} والارتفاع ${String(height)}، واختر ما يحدث إذا اختلف الشكل.`,
        'اضغط «غيّر حجم الصورة».',
        'قارن الصورة قبل وبعد، ثم نزّلها.',
      ],
      ...own.ar,
    },
  };
};

export const resizeImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Resize image online free - by pixels or to a size in KB',
      description:
        'Resize an image to exact pixels, or reduce its file size to a number of KB for a form with a limit. Free, and your picture is never uploaded.',
      h1: 'Resize an image',
      intro:
        'Give a picture an exact size in pixels, reduce the image size in KB, or both. To compress an image, set the largest size the file may have. You see it before and after, and it all happens in your browser.',
      howTo: [
        'Choose your picture, or drop it on the tool.',
        'Enter a size in pixels, a limit in kilobytes, or both.',
        'Select “Resize the picture”.',
        'Compare before and after, then download the picture.',
      ],
      faq: faq.en,
    },
    ar: {
      title: 'تغيير حجم الصورة أونلاين مجانًا - بالبكسل أو بالكيلو بايت',
      description:
        'أداة مجانية تتيح لك تغيير حجم الصورة بالبكسل، أو ضغط الصورة لتناسب حدًا بالكيلو بايت مثل 100 أو 200. من دون حساب، ولا تُرفع صورتك أبدًا.',
      h1: 'تغيير حجم الصورة',
      intro:
        'امنح الصورة مقاسًا محددًا بالبكسل، أو اختر تصغير حجم الصورة إلى حدّ بالكيلو بايت، أو كليهما. ويتم ضغط الصورة بأفضل جودة تناسب هذا الحد. وترى الصورة قبل وبعد، ويتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر صورتك، أو أفلِتها فوق الأداة.',
        'اكتب مقاسًا بالبكسل، أو حدًا بالكيلوبايت، أو كليهما.',
        'اضغط «غيّر حجم الصورة».',
        'قارن الصورة قبل وبعد، ثم نزّلها.',
      ],
      faq: faq.ar,
    },
  },
  summary: {
    en: 'Give a picture a size in pixels, or a limit such as 100 KB.',
    ar: 'حدّد مقاس الصورة بالبكسل، أو حدًا لحجمها مثل 100 كيلوبايت.',
  },
  keywords: {
    en: [
      'photo',
      'picture',
      'smaller image',
      'pixels',
      'dimensions',
      'jpg',
      'png',
      'compress image',
      'KB',
      'reduce image size in kb',
    ],
    ar: [
      'صورة',
      'تصغير',
      'تغيير حجم',
      'مقاس',
      'أبعاد',
      'بكسل',
      'jpg',
      'png',
      'ضغط صورة',
      'تصغير حجم الصورة',
      'ضغط الصورة',
    ],
  },
  labels: {
    en: {
      start: 'Resize the picture',
      working: 'Resizing your picture…',
      done: 'Your picture is ready.',
      options: {
        size: {
          label: 'Size in pixels',
          choices: { keep: 'Keep the size it has', exact: 'Exact size in pixels' },
        },
        width: { label: 'Width, in pixels' },
        height: { label: 'Height, in pixels' },
        fit: {
          label: 'If the shape differs',
          choices: { fit: 'Show all of it', crop: 'Fill the size' },
          hints: {
            fit: 'Adds room around the picture.',
            crop: 'Cuts off what is too much at the sides.',
          },
        },
        limit: {
          label: 'Size of the file',
          choices: { none: 'Best quality', most: 'At most a number of kilobytes' },
        },
        kilobytes: { label: 'Largest size, in KB' },
        format: {
          label: 'Format',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'Small files. See-through parts become white.',
            png: 'Exact, with larger files. Keeps see-through parts.',
          },
        },
      },
    },
    ar: {
      start: 'غيّر حجم الصورة',
      working: 'جارٍ تغيير حجم صورتك…',
      done: 'صورتك جاهزة.',
      options: {
        size: {
          label: 'المقاس بالبكسل',
          choices: { keep: 'الاحتفاظ بالمقاس الحالي', exact: 'مقاس محدد بالبكسل' },
        },
        width: { label: 'العرض بالبكسل' },
        height: { label: 'الارتفاع بالبكسل' },
        fit: {
          label: 'إذا اختلف الشكل',
          choices: { fit: 'إظهار الصورة كاملة', crop: 'ملء المقاس' },
          hints: {
            fit: 'تُضاف مساحة حول الصورة.',
            crop: 'تُقصّ الأطراف الزائدة.',
          },
        },
        limit: {
          label: 'حجم الملف',
          choices: { none: 'أفضل جودة', most: 'عدد محدد من الكيلوبايت على الأكثر' },
        },
        kilobytes: { label: 'أكبر حجم بالكيلوبايت' },
        format: {
          label: 'الصيغة',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'ملفات صغيرة. تصبح الأجزاء الشفافة بيضاء.',
            png: 'مطابقة تمامًا، وملفاتها أكبر. تبقى الأجزاء الشفافة.',
          },
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      sizes.map(([amount, unit]) => [sizeTexts(amount, unit).id, variant(amount, unit)]),
    ),
    '480x640': inPixels(480, 640),
  },
};
