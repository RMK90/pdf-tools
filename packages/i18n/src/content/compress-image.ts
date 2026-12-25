import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const compressImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress image online free - reduce JPG and PNG file size',
      description:
        'Compress images without changing their width and height: choose the quality, then compare the sizes before and after. Free, with nothing to upload.',
      h1: 'Compress an image',
      intro:
        'Photos from a phone are often larger than an e-mail or a website needs. Choose how much quality to keep, and the file shrinks while the picture keeps all of its pixels.',
      howTo: [
        'Add the pictures you want to make smaller.',
        'Choose a quality. “Balanced” is a good start.',
        'Select “Compress”.',
        'Compare the sizes, and look at the picture. Then download it, or go back and try another quality.',
      ],
      faq: [
        {
          question: 'What happens to a JPG, and what to a PNG?',
          answer:
            'A JPG is saved again with less fine detail. A PNG gets a shorter list of colours, up to 256, and keeps its see-through parts. A PNG with few colours loses nothing at all. WebP stays WebP, and other kinds become JPG.',
        },
        {
          question: 'I need the picture below a number of KB. How do I do that?',
          answer:
            'Use the tool “Resize an image” for that. You enter the limit there, and it looks for the best quality that fits. This tool lets you choose the quality instead, and shows you the size that comes of it.',
        },
        {
          question: 'Which quality should I choose?',
          answer:
            'Try “Balanced” and look at faces, writing and smooth skies. If you see marks there, take “Best looking”. “Smallest file” is for previews and messages, where size matters more than looks.',
        },
        {
          question: 'Why did a picture not get smaller?',
          answer:
            'It was probably compressed before. When the new version would not be smaller, you get your file back as it was, and the tool says so.',
        },
        {
          question: 'Should I compress a picture twice?',
          answer:
            'Better not. Each time, a JPG loses a little more, and the second time saves little. Start again from the original with a lower quality.',
        },
        {
          question: 'Does the tool remove what my camera stored in the photo?',
          answer:
            'Yes, a compressed picture has no place, date or camera in it. A file that could not be made smaller stays as it was, with all of that.',
        },
      ],
    },
    ar: {
      title: 'ضغط الصور مجانًا أونلاين - تصغير حجم صور JPG و PNG',
      description:
        'اضغط الصور من دون تغيير عرضها وارتفاعها: اختر الجودة، ثم قارن الحجم قبل الضغط وبعده. مجانًا ومن دون حساب، ولا حاجة إلى رفع أي صورة.',
      h1: 'ضغط الصور',
      intro:
        'صور الهاتف أكبر غالبًا مما يحتاجه البريد أو الموقع. اختر مقدار الجودة الذي تريد الاحتفاظ به، فيصغر الملف وتحتفظ الصورة بكل بكسلاتها.',
      howTo: [
        'أضف الصور التي تريد تصغير حجمها.',
        'اختر الجودة. «متوازنة» بداية جيدة.',
        'اضغط «اضغط الصور».',
        'قارن الأحجام وانظر إلى الصورة، ثم نزّلها، أو ارجع وجرّب جودة أخرى.',
      ],
      faq: [
        {
          question: 'ماذا يحدث لصورة JPG، وماذا يحدث لصورة PNG؟',
          answer:
            'تحفظ الأداة صورة JPG من جديد بتفاصيل دقيقة أقل. وتعطي صورة PNG قائمة ألوان أقصر، حتى 256 لونًا، مع بقاء أجزائها الشفافة. ولا تفقد صورة PNG القليلة الألوان شيئًا. وتبقى WebP كما هي في صيغتها، وتصبح الأنواع الأخرى JPG.',
        },
        {
          question: 'أحتاج إلى صورة أقل من عدد محدد من الكيلوبايت. كيف؟',
          answer:
            'استخدم لذلك أداة «تغيير حجم الصورة». تكتب فيها الحد، فتبحث عن أفضل جودة تناسبه. أما هنا فتختار الجودة بنفسك، وترى الحجم الناتج عنها.',
        },
        {
          question: 'أي جودة أختار؟',
          answer:
            'جرّب «متوازنة» وانظر إلى الوجوه والكتابة والسماء الصافية. فإن رأيت فيها شوائب، فاختر «الأجمل». أما «أصغر ملف» فللمعاينات والرسائل، حيث يهم الحجم أكثر من الشكل.',
        },
        {
          question: 'لماذا لم تصغر إحدى الصور؟',
          answer:
            'ربما كانت مضغوطة من قبل. عندما لا تكون النسخة الجديدة أصغر، تعيد إليك الأداة ملفك كما كان وتخبرك بذلك.',
        },
        {
          question: 'هل أضغط الصورة مرتين؟',
          answer:
            'الأفضل ألا تفعل. تفقد صورة JPG في كل مرة شيئًا إضافيًا، ولا توفّر المرة الثانية إلا القليل. ابدأ من الصورة الأصلية بجودة أقل.',
        },
        {
          question: 'هل تحذف الأداة ما حفظته الكاميرا في الصورة؟',
          answer:
            'نعم، لا تحمل الصورة المضغوطة مكانًا ولا تاريخًا ولا نوع كاميرا. أما الملف الذي تعذّر تصغيره فيبقى كما كان بكل ذلك.',
        },
      ],
    },
  },
  summary: {
    en: 'Make JPG and PNG files smaller, and see the size before and after.',
    ar: 'صغّر ملفات JPG وPNG، وقارن الحجم قبل وبعد.',
  },
  keywords: {
    en: [
      'compress image',
      'compress jpg',
      'compress png',
      'smaller photo',
      'reduce',
      'quality',
      'webp',
    ],
    ar: ['ضغط الصورة', 'تصغير', 'تقليل حجم الصورة', 'جودة', 'jpg', 'png', 'webp'],
  },
  labels: {
    en: {
      start: 'Compress',
      working: 'Compressing your pictures…',
      done: 'Your pictures are ready.',
      options: {
        quality: {
          label: 'Quality',
          choices: { high: 'Best looking', medium: 'Balanced', low: 'Smallest file' },
          hints: {
            high: 'Hard to tell from the original.',
            medium: 'For websites and e-mail.',
            low: 'Marks can show. For previews and messages.',
          },
        },
      },
    },
    ar: {
      start: 'اضغط الصور',
      working: 'جارٍ ضغط صورك…',
      done: 'صورك جاهزة.',
      options: {
        quality: {
          label: 'الجودة',
          choices: { high: 'الأجمل', medium: 'متوازنة', low: 'أصغر ملف' },
          hints: {
            high: 'يصعب تمييزها عن الأصل.',
            medium: 'للمواقع والبريد.',
            low: 'قد تظهر شوائب. للمعاينات والرسائل.',
          },
        },
      },
    },
  },
  variants: {},
};
