import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const cropImage: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Crop image online free - crop a photo to an exact size',
      description:
        'Crop a photo by drawing a box on it, or to an exact size in pixels or centimetres. You can also crop an image to a circle. Free and without upload.',
      h1: 'Crop an image',
      intro:
        'Cut a picture down to the part that matters. Draw a box on it, keep a fixed shape such as a square, or ask for an exact size such as 4 × 6 cm. All of it happens in your browser.',
      howTo: [
        'Choose a picture.',
        'Choose a shape or a size, or leave it at “Any shape”.',
        'Draw a box around the part to keep, and move it until it fits.',
        'Select “Crop”, then download the picture.',
      ],
      faq: [
        {
          question: 'How do I crop a photo to 4 × 6 cm?',
          answer:
            'Choose “4 × 6 cm”. The box then keeps that shape while you move it. The picture gets 300 dots per inch, and that is written into the file, so a program that prints in actual size prints 4 by 6 centimetres. For other sizes, choose “Centimetres”.',
        },
        {
          question: 'How do I crop an image to a circle?',
          answer:
            'Choose “Circle, as PNG”. The result is a PNG whose corners are see-through, so the picture looks round on any background. JPG cannot do that.',
        },
        {
          question: 'Does cropping make my photo less sharp?',
          answer:
            'Not with “Any shape” or a fixed shape: the part you keep has as many pixels as before. With an exact size, a small box has to be enlarged. The tool tells you when that is so.',
        },
        {
          question: 'Is the part that I cut off really gone?',
          answer:
            'Yes, from the new file. The picture is drawn anew with only the part you kept, and without the place or the camera that a phone stores. Your own file stays as it is.',
        },
        {
          question: 'Can I use it without a mouse?',
          answer:
            'Yes. Draw with a finger on a phone. On a keyboard, go to the box with the Tab key: the arrow keys move it, and together with Shift they change its size.',
        },
        {
          question: 'Is this right for a passport photo?',
          answer:
            'The tool gives the size you choose, and nothing more. What a photo for a document has to look like differs from place to place, so check the rules of the office that asks for it.',
        },
      ],
    },
    ar: {
      title: 'قص الصور أونلاين مجانًا - قص الصورة بمقاس محدد',
      description:
        'قص الصورة برسم مربع عليها، أو بمقاس محدد بالبكسل أو السنتيمتر مثل 4×6، أو بشكل دائري. مجانًا ومن دون حساب، ولا تغادر الصورة جهازك.',
      h1: 'قص الصور',
      intro:
        'أبقِ من الصورة الجزء المهم فقط. ارسم مربعًا عليها، أو اختر شكلًا ثابتًا مثل المربع، أو مقاسًا محددًا مثل 4×6 سم. ويحدث كل ذلك داخل متصفحك.',
      howTo: [
        'اختر صورة.',
        'اختر شكلًا أو مقاسًا، أو اترك الخيار على «أي شكل».',
        'ارسم مربعًا حول الجزء الذي تريده، وحرّكه حتى يناسبك.',
        'اضغط «قص الصورة»، ثم نزّلها.',
      ],
      faq: [
        {
          question: 'كيف أقص الصورة بمقاس 4×6؟',
          answer:
            'اختر «4 × 6 سم»، فيحافظ المربع على هذا الشكل عندما تحرّكه. تحصل الصورة على 300 نقطة في البوصة، وتكتب الأداة ذلك في الملف، فيطبعها أي برنامج يطبع بالحجم الفعلي بعرض 4 وارتفاع 6 سنتيمترات. ولمقاس آخر اختر «بالسنتيمتر».',
        },
        {
          question: 'كيف أقص الصورة بشكل دائري؟',
          answer:
            'اختر «دائرة، بصيغة PNG». تكون النتيجة صورة PNG زواياها شفافة، فتبدو دائرية فوق أي خلفية. ولا تستطيع JPG ذلك.',
        },
        {
          question: 'هل تفقد الصورة وضوحها بعد القص؟',
          answer:
            'لا مع «أي شكل» أو الأشكال الثابتة: يحتفظ الجزء الباقي بعدد بكسلاته. أما مع المقاس المحدد فيحتاج المربع الصغير إلى تكبير، وتخبرك الأداة عندما يحدث ذلك.',
        },
        {
          question: 'هل يُحذف الجزء المقصوص فعلًا؟',
          answer:
            'نعم، من الملف الجديد. ترسم الأداة الصورة من جديد بالجزء الذي أبقيته فقط، ومن دون المكان ونوع الكاميرا اللذين يحفظهما الهاتف. ويبقى ملفك الأصلي كما هو.',
        },
        {
          question: 'هل تعمل الأداة من دون فأرة؟',
          answer:
            'نعم. ارسم بإصبعك على الهاتف. وبلوحة المفاتيح انتقل إلى المربع بمفتاح Tab: تحرّكه الأسهم، وتغيّر حجمه مع Shift.',
        },
        {
          question: 'هل تصلح النتيجة لصورة جواز السفر؟',
          answer:
            'تعطيك الأداة المقاس الذي تختاره، ولا شيء أكثر. وتختلف شروط صور الوثائق من مكان إلى آخر، فراجع شروط الجهة التي تطلبها.',
        },
      ],
    },
  },
  summary: {
    en: 'Cut a photo to a part, an exact size or a circle.',
    ar: 'قص جزءًا من الصورة، أو بمقاس محدد، أو بشكل دائري.',
  },
  keywords: {
    en: ['crop photo', 'crop picture', 'circle', 'round', '4x6', 'square', 'cut', 'trim'],
    ar: ['قص الصورة', 'قص الصورة 4×6', '4x6', 'دائري', 'دائرة', 'مربع', 'قطع'],
  },
  labels: {
    en: {
      start: 'Crop',
      working: 'Cropping your picture…',
      done: 'Your picture is ready.',
      options: {
        shape: {
          label: 'Shape and size',
          choices: {
            free: 'Any shape',
            '1x1': 'Square',
            '4x5': '4 to 5, upright',
            '3x2': '3 to 2, like a print',
            '16x9': '16 to 9, wide',
            '9x16': '9 to 16, a phone screen',
            round: 'Circle, as PNG',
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
          choices: { same: 'Like the original', jpg: 'JPG', png: 'PNG' },
        },
      },
    },
    ar: {
      start: 'قص الصورة',
      working: 'جارٍ قص صورتك…',
      done: 'صورتك جاهزة.',
      options: {
        shape: {
          label: 'الشكل والمقاس',
          choices: {
            free: 'أي شكل',
            '1x1': 'مربع',
            '4x5': '4 إلى 5، طولي',
            '3x2': '3 إلى 2، مثل الصور المطبوعة',
            '16x9': '16 إلى 9، عريض',
            '9x16': '9 إلى 16، شاشة هاتف',
            round: 'دائرة، بصيغة PNG',
            '4x6cm': '4 × 6 سم',
            cm: 'بالسنتيمتر',
            pixels: 'بالبكسل',
          },
        },
        widthCm: { label: 'العرض بالسنتيمتر' },
        heightCm: { label: 'الارتفاع بالسنتيمتر' },
        width: { label: 'العرض بالبكسل' },
        height: { label: 'الارتفاع بالبكسل' },
        format: {
          label: 'الصيغة',
          choices: { same: 'مثل الأصل', jpg: 'JPG', png: 'PNG' },
        },
      },
    },
  },
  variants: {},
};
