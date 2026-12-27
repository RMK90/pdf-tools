import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const cropImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Crop image online free - crop a photo to an exact size',
      description:
        'Crop a photo with a box, or to an exact size in pixels or centimetres. You can also crop an image to a circle. Free, and nothing is uploaded.',
      h1: 'Crop an image',
      intro:
        'Draw a box around the part to keep, choose a shape such as a square or circle, or set an exact size such as 4 × 6 cm. Nothing is uploaded.',
      howTo: [
        'Draw a box, then drag its corners to adjust it.',
        'Or choose a shape or size, such as Square or 4 × 6 cm.',
        'Click Crop image and download.',
      ],
      faq: [
        {
          question: 'How do I crop a photo to 4 × 6 cm?',
          answer:
            'Choose “4 × 6 cm” and move the box. The image is saved at 300 dpi, so it prints at that size when you print at actual size.',
        },
        {
          question: 'How do I crop an image to a circle?',
          answer:
            "Choose Circle. You get a PNG with transparent corners, which JPG doesn't support.",
        },
        {
          question: 'Does cropping make a photo less sharp?',
          answer:
            "Not with a free or fixed shape: the pixels you keep are unchanged. With an exact size, a small box has to be enlarged, and you're told when that happens.",
        },
        {
          question: 'Is this right for a passport photo?',
          answer:
            'You get the size you choose, nothing more. Rules differ by country, so check what the office asks for.',
        },
        { question: 'Is my image uploaded?', answer: "No. It's cropped on your device." },
      ],
      goodToKnow: [
        "The part you cut off isn't in the new file, and neither are location and camera details. Your original isn't changed.",
        'With a keyboard, Tab goes to the box, arrow keys move it, and Shift with an arrow key resizes it.',
      ],
    },
    ar: {
      title: 'قص الصور أونلاين مجانًا - قص الصورة بمقاس محدد',
      description:
        'قص الصورة برسم إطار عليها، أو بمقاس محدد بالبكسل أو السنتيمتر مثل 4×6، أو بشكل دائري. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
      h1: 'قص الصور',
      intro:
        'ارسم إطارًا حول الجزء الذي تريده، أو اختر شكلًا مثل المربع أو الدائرة، أو مقاسًا محددًا: مثلًا قص الصورة 4×6 سم. لا تُرفع صورتك.',
      howTo: [
        'ارسم إطارًا، ثم اسحب زواياه لتعديله.',
        'أو اختر شكلًا أو مقاسًا، مثل «مربع» أو «4 × 6 سم».',
        'اضغط «قص الصورة» ثم نزّلها.',
      ],
      faq: [
        {
          question: 'كيف أقص الصورة بمقاس 4×6؟',
          answer:
            'اختر «4 × 6 سم» وحرّك الإطار. تُحفظ الصورة بدقة 300 نقطة في البوصة، فتُطبع بهذا المقاس عندما تطبعها بالحجم الفعلي.',
        },
        {
          question: 'كيف أقص الصورة بشكل دائري؟',
          answer: 'اختر «دائرة». تحصل على صورة PNG زواياها شفافة، وهو ما لا تدعمه JPG.',
        },
        {
          question: 'هل يقل وضوح الصورة بعد القص؟',
          answer:
            'لا مع الشكل الحر أو الثابت، إذ تبقى البكسلات كما هي. أما مع مقاس محدد فقد تُكبَّر مساحة صغيرة، وستعرف متى يحدث ذلك.',
        },
        {
          question: 'هل تصلح النتيجة لصورة جواز السفر؟',
          answer:
            'تحصل على المقاس الذي تختاره فقط. تختلف الشروط من بلد إلى آخر، فراجع ما تطلبه الجهة.',
        },
        { question: 'هل تُرفع صورتي؟', answer: 'لا. يجري القص على جهازك.' },
      ],
      goodToKnow: [
        'الجزء المقصوص ليس في الملف الجديد، ولا مكان التصوير ولا بيانات الكاميرا. ولا تتغير صورتك الأصلية.',
        'بلوحة المفاتيح، ينقلك Tab إلى الإطار وتحركه الأسهم، ويغيّر Shift مع سهم حجمه.',
      ],
    },
  },
  name: { en: 'Crop image', ar: 'قص الصورة' },
  summary: {
    en: 'Crop to a part, an exact size or a circle.',
    ar: 'قص جزءًا من الصورة، أو بمقاس محدد، أو بشكل دائري.',
  },
  keywords: {
    en: ['crop photo', 'crop picture', 'circle', 'round', '4x6', 'square', 'cut', 'trim'],
    ar: ['قص الصورة', 'قص الصورة 4×6', '4x6', 'دائري', 'دائرة', 'مربع', 'قطع'],
  },
  labels: {
    en: {
      start: 'Crop image',
      working: 'Cropping…',
      done: 'Your image is ready',
      options: {
        shape: {
          label: 'Shape and size',
          choices: {
            free: 'Free shape',
            '1x1': 'Square',
            '4x5': '4:5',
            '3x2': '3:2',
            '16x9': '16:9',
            '9x16': '9:16',
            round: 'Circle',
            '4x6cm': '4 × 6 cm',
            cm: 'Centimetres',
            pixels: 'Pixels',
          },
        },
        widthCm: { label: 'Width in centimetres' },
        heightCm: { label: 'Height in centimetres' },
        width: { label: 'Width in pixels' },
        height: { label: 'Height in pixels' },
        format: {
          label: 'Format',
          choices: { same: 'Same as the original', jpg: 'JPG', png: 'PNG' },
        },
      },
    },
    ar: {
      start: 'قص الصورة',
      working: 'جارٍ القص…',
      done: 'صورتك جاهزة',
      options: {
        shape: {
          label: 'الشكل والمقاس',
          choices: {
            free: 'شكل حر',
            '1x1': 'مربع',
            '4x5': '4:5',
            '3x2': '3:2',
            '16x9': '16:9',
            '9x16': '9:16',
            round: 'دائرة',
            '4x6cm': '4 × 6 سم',
            cm: 'بالسنتيمتر',
            pixels: 'بالبكسل',
          },
        },
        widthCm: { label: 'العرض بالسنتيمتر' },
        heightCm: { label: 'الارتفاع بالسنتيمتر' },
        width: { label: 'العرض بالبكسل' },
        height: { label: 'الارتفاع بالبكسل' },
        format: { label: 'الصيغة', choices: { same: 'صيغة الأصل', jpg: 'JPG', png: 'PNG' } },
      },
    },
  },
  variants: {},
};
