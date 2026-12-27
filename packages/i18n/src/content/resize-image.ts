import type { Locale } from '../locales.ts';
import { pictureSizes } from './picture-sizes.ts';
import { sizeTexts, type SizeUnit } from './sizes.ts';
import type { PageContent, ToolContent } from './types.ts';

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
      h1: `Resize an image to ${en}`,
      intro: `Get a photo down to ${en} or less, at the best quality that fits. Nothing is uploaded.`,
      howTo: [
        `Leave the limit at ${en}. Add a pixel size if needed.`,
        'Click Resize image, compare, and download.',
      ],
      ...own.en,
    },
    ar: {
      title: `تصغير حجم الصورة إلى ${typed} مجانًا - ضغط الصورة`,
      h1: `تصغير حجم الصورة إلى ${ar}`,
      intro: `صغّر صورتك إلى ${typed} أو أقل بأفضل جودة ممكنة. لا تُرفع صورتك.`,
      howTo: [
        `اترك الحد ${ar}. وإذا طلب النموذج مقاسًا بالبكسل، فاكتبه أيضًا.`,
        'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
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
      h1: `Resize an image to ${en} pixels`,
      intro: `Get an image exactly ${String(width)} pixels wide and ${String(height)} pixels high. Show all of it with space around it, or fill the size and cut off the sides. Nothing is uploaded.`,
      howTo: [
        'If the shape differs, show the whole image or fill the size.',
        'Click Resize image, compare, and download.',
      ],
      ...own.en,
    },
    ar: {
      title: `تغيير حجم الصورة إلى ${ar} بكسل مجانًا`,
      h1: `تغيير حجم الصورة إلى ${ar} بكسل`,
      intro: `احصل على صورة عرضها ${String(width)} بكسل وارتفاعها ${String(height)} بكسل بالضبط. أظهرها كاملة مع مساحة حولها، أو املأ المقاس مع قص الأطراف. لا تُرفع صورتك.`,
      howTo: [
        'اختر ما يحدث إذا اختلف الشكل: إظهار الصورة كاملة أو ملء المقاس.',
        'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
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
        'Resize an image to exact pixels, or reduce its file size to a limit in KB for an upload form. Free, no sign-up, and nothing is uploaded.',
      h1: 'Resize an image',
      intro:
        'Set an exact size in pixels, reduce the image size in KB, or do both. To compress an image, enter the largest file size it may have. Nothing is uploaded.',
      howTo: [
        'Enter a size in pixels, a limit in KB, or both.',
        'Click Resize image, compare, and download.',
      ],
      faq: [
        {
          question: 'How do I get an image under a number of KB?',
          answer:
            "Choose “Maximum size in KB” and enter the limit. JPG quality is lowered only as far as needed. If that isn't enough, the image gets fewer pixels too.",
        },
        {
          question: 'My form asks for exact pixels. What do I choose?',
          answer:
            '“Exact size in pixels”. If the shape differs, “Show the whole image” adds white space around it and “Fill the size” cuts off the sides.',
        },
        {
          question: 'Can any image reach a small limit?',
          answer:
            "Almost any, but small limits cost detail. If it can't be done, you get the smallest version and its size. Choose JPG, since PNG has no quality to lower.",
        },
        { question: 'Is my image uploaded?', answer: "No. It's resized on your device." },
      ],
      goodToKnow: [
        'JPG, PNG, WebP, GIF and BMP work, and HEIC in browsers that can show it, such as Safari. You get a JPG or a PNG.',
        'Location, date and camera details are removed.',
        'With both exact pixels and a tight limit, the result may have fewer pixels than you asked for. Its size is shown.',
        'One KB is 1,000 bytes here, so the result also fits where 1,024 are counted.',
      ],
    },
    ar: {
      title: 'تغيير حجم الصورة أونلاين مجانًا - بالبكسل أو بالكيلو بايت',
      description:
        'غيّر حجم الصورة بالبكسل، أو صغّرها إلى حد بالكيلو بايت ليقبلها نموذج أو طلب إلكتروني. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      h1: 'تغيير حجم الصورة',
      intro:
        'حدّد مقاس الصورة بالبكسل، أو اختر تصغير حجم الصورة إلى حد بالكيلو بايت، أو كليهما. عند ضغط الصورة تحصل على أفضل جودة تناسب الحد. لا تُرفع صورتك.',
      howTo: [
        'اكتب المقاس بالبكسل، أو الحد بالكيلوبايت، أو كليهما.',
        'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
      ],
      faq: [
        {
          question: 'كيف أجعل الصورة أقل من عدد معين من الكيلوبايت؟',
          answer:
            'اختر «حجم أقصى بالكيلوبايت» واكتب الحد. تنخفض جودة JPG بقدر الحاجة فقط، وإن لم يكفِ ذلك يقل عدد البكسلات أيضًا.',
        },
        {
          question: 'يطلب النموذج مقاسًا محددًا بالبكسل. ماذا أختار؟',
          answer:
            '«مقاس محدد بالبكسل». وإذا اختلف الشكل، يضيف «إظهار الصورة كاملة» مساحة بيضاء حولها، ويقص «ملء المقاس» الأطراف.',
        },
        {
          question: 'هل تصل كل صورة إلى حجم صغير جدًا؟',
          answer:
            'تقريبًا كلها، لكن على حساب التفاصيل. وإن تعذّر ذلك، تحصل على أصغر نسخة مع حجمها. اختر JPG، لأن جودة PNG لا تُخفَّض.',
        },
        { question: 'هل تُرفع صورتي؟', answer: 'لا. يتغير حجمها على جهازك.' },
      ],
      goodToKnow: [
        'تُقبل صيغ JPG وPNG وWebP وGIF وBMP، وHEIC في المتصفحات التي تعرضها مثل Safari. والنتيجة JPG أو PNG.',
        'يُحذف من الصورة مكان التقاطها وتاريخها وبيانات الكاميرا.',
        'إذا طلبت مقاسًا محددًا مع حد صغير، فقد تقل البكسلات عما طلبت. يظهر المقاس مع النتيجة.',
        'الكيلوبايت هنا 1000 بايت، فتناسب النتيجة أيضًا من يحسبه 1024.',
      ],
    },
  },
  name: { en: 'Resize image', ar: 'تغيير حجم الصورة' },
  summary: {
    en: 'Set an image to exact pixels, or under a limit such as 100 KB.',
    ar: 'حدّد مقاس الصورة بالبكسل، أو حدًا مثل 100 كيلوبايت.',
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
      start: 'Resize image',
      working: 'Resizing…',
      done: 'Your image is ready',
      options: {
        size: {
          label: 'Size in pixels',
          choices: { keep: 'Keep the current size', exact: 'Exact size in pixels' },
        },
        width: { label: 'Width in pixels' },
        height: { label: 'Height in pixels' },
        fit: {
          label: 'If the shape differs',
          choices: { fit: 'Show the whole image', crop: 'Fill the size' },
          hints: { fit: 'Adds space around the image.', crop: 'Cuts off the sides.' },
        },
        limit: {
          label: 'File size',
          choices: { none: 'Best quality', most: 'Maximum size in KB' },
        },
        kilobytes: { label: 'Maximum size in KB' },
        format: {
          label: 'Format',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'Small files. Transparent areas turn white.',
            png: 'Exact, but larger. Keeps transparency.',
          },
        },
      },
    },
    ar: {
      start: 'غيّر حجم الصورة',
      working: 'جارٍ تغيير الحجم…',
      done: 'صورتك جاهزة',
      options: {
        size: {
          label: 'المقاس بالبكسل',
          choices: { keep: 'المقاس الحالي', exact: 'مقاس محدد بالبكسل' },
        },
        width: { label: 'العرض بالبكسل' },
        height: { label: 'الارتفاع بالبكسل' },
        fit: {
          label: 'إذا اختلف الشكل',
          choices: { fit: 'إظهار الصورة كاملة', crop: 'ملء المقاس' },
          hints: { fit: 'تُضاف مساحة حول الصورة.', crop: 'تُقص الأطراف.' },
        },
        limit: { label: 'حجم الملف', choices: { none: 'أفضل جودة', most: 'حجم أقصى بالكيلوبايت' } },
        kilobytes: { label: 'الحجم الأقصى بالكيلوبايت' },
        format: {
          label: 'الصيغة',
          choices: { jpg: 'JPG', png: 'PNG' },
          hints: {
            jpg: 'ملفات صغيرة. تصبح الأجزاء الشفافة بيضاء.',
            png: 'مطابقة للأصل لكنها أكبر. تبقى الشفافية.',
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
