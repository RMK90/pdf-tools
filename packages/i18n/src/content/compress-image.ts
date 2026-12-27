import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const compressImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compress image online free - reduce JPG and PNG file size',
      description:
        'Compress images without changing their width and height. Pick a quality and compare file sizes before and after. Free, nothing uploaded.',
      h1: 'Compress an image',
      intro:
        'Make photos small enough for email or a website. Pick a quality: the file shrinks, and the image keeps all its pixels. Nothing is uploaded.',
      howTo: [
        'Add one or more images.',
        'Pick a quality. Balanced is a good start.',
        'Click Compress images, compare, and download.',
      ],
      faq: [
        {
          question: 'Which quality should I choose?',
          answer:
            'Start with Balanced and check faces, text and smooth skies. If you see marks, choose “Best quality”. “Smallest file” is for previews and messages.',
        },
        {
          question: 'How do I get an image under a number of KB?',
          answer:
            'Use “Resize an image”. Enter the limit there, and you get the best quality that fits.',
        },
        {
          question: "Why didn't my image get smaller?",
          answer:
            "It was probably compressed before. If the new version isn't smaller, you get your original back.",
        },
        { question: 'Are my images uploaded?', answer: "No. They're compressed on your device." },
      ],
      goodToKnow: [
        'JPG loses some fine detail. PNG is limited to 256 colours and keeps transparency. If it has fewer colours, nothing is lost.',
        'WebP stays WebP. Other formats become JPG.',
        'Location, date and camera details are removed, unless you get your original back.',
        "Don't compress a JPG twice. Start from the original with a lower quality.",
        'For printing, choose “Best quality” or send the original.',
      ],
    },
    ar: {
      title: 'ضغط الصور مجانًا أونلاين - تصغير حجم صور JPG و PNG',
      description:
        'اضغط الصور من دون تغيير عرضها وارتفاعها: اختر الجودة وقارن الحجم قبل الضغط وبعده. مجانًا وبدون تسجيل، ولا تُرفع صورك إلى أي مكان.',
      h1: 'ضغط الصور',
      intro:
        'صغّر الصور لإرسالها بالبريد أو نشرها في موقع. اختر الجودة، فيصغر الملف وتبقى كل بكسلات الصورة. لا تُرفع صورك.',
      howTo: [
        'أضف صورة أو أكثر.',
        'اختر الجودة، و«متوازنة» بداية جيدة.',
        'اضغط «اضغط الصور»، قارن ثم نزّل.',
      ],
      faq: [
        {
          question: 'أي جودة أختار؟',
          answer:
            'ابدأ بـ«متوازنة» وراجع الوجوه والكتابة والسماء. إن رأيت شوائب، فاختر «أفضل جودة». أما «أصغر ملف» فللمعاينات والرسائل.',
        },
        {
          question: 'كيف أجعل الصورة أقل من حجم معين بالكيلوبايت؟',
          answer: 'استخدم «تغيير حجم الصورة» واكتب الحد هناك، فتحصل على أفضل جودة تناسبه.',
        },
        {
          question: 'لماذا لم تصغر صورتي؟',
          answer:
            'غالبًا لأنها مضغوطة من قبل. إذا لم تكن النسخة الجديدة أصغر، تعود إليك صورتك الأصلية.',
        },
        { question: 'هل تُرفع صوري؟', answer: 'لا. يجري الضغط على جهازك.' },
      ],
      goodToKnow: [
        'تفقد JPG بعض التفاصيل الدقيقة. وتقتصر PNG على 256 لونًا وتبقى شفافيتها، ولا تفقد شيئًا إن كانت ألوانها أقل.',
        'تبقى WebP بصيغتها، وتتحول الصيغ الأخرى إلى JPG.',
        'يُحذف مكان التصوير وتاريخه وبيانات الكاميرا، إلا إذا عادت إليك الصورة الأصلية.',
        'لا تضغط صورة JPG مرتين. ابدأ من الأصل بجودة أقل.',
        'للطباعة، اختر «أفضل جودة» أو أرسل الأصل.',
      ],
    },
  },
  name: { en: 'Compress images', ar: 'ضغط الصور' },
  summary: { en: 'Make JPG and PNG files smaller.', ar: 'صغّر حجم صور JPG وPNG.' },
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
      start: 'Compress images',
      working: 'Compressing…',
      done: 'Your images are ready',
      options: {
        quality: {
          label: 'Quality',
          choices: { high: 'Best quality', medium: 'Balanced', low: 'Smallest file' },
          hints: {
            high: 'Hard to tell from the original.',
            medium: 'For websites and email.',
            low: 'Marks can show. For previews and messages.',
          },
        },
      },
    },
    ar: {
      start: 'اضغط الصور',
      working: 'جارٍ الضغط…',
      done: 'صورك جاهزة',
      options: {
        quality: {
          label: 'الجودة',
          choices: { high: 'أفضل جودة', medium: 'متوازنة', low: 'أصغر ملف' },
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
