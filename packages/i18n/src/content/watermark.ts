import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const watermark: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add watermark to PDF online free - text or image',
      description:
        'Add a watermark to a PDF, as text or an image, and preview it before you save. Set size, angle and opacity. Free, and nothing is uploaded.',
      h1: 'Add a watermark to a PDF',
      intro:
        'Watermark a PDF with “Draft”, “Confidential”, your name or your logo. Set the position, size, angle and opacity, and see it on the page as you go.',
      howTo: [
        'Type your text or choose an image.',
        'Set position, size and opacity. Select pages to mark only some.',
        'Click Add watermark and download.',
      ],
      faq: [
        {
          question: 'Can a watermark be removed?',
          answer:
            "Yes, by someone with a PDF editor. It's a notice, not protection. Keep your original, because it can't be taken out here.",
        },
        {
          question: "Why can't I see a watermark placed under the page?",
          answer:
            'Scans and pages with a coloured background cover it. Put it over the page with a lower opacity.',
        },
        {
          question: 'Which image works best for a logo?',
          answer:
            'A PNG with a transparent background. White paper around a logo can also be removed for you.',
        },
        { question: 'Is my file uploaded?', answer: 'No. The watermark is added on your device.' },
      ],
      goodToKnow: [
        'Arabic text works, with joined letters, also mixed with English and numbers.',
        'The watermark is real text. It shows up in searches and can appear in copied text.',
        'To stop people opening the file at all, protect it with a password as well.',
        'Put it under the page to keep text readable, or over it to cover images too.',
        'Marking several versions? Put a name or a date in the text, so you know which copy is which.',
        'Pages keep their text, links and quality.',
        'Not sure about the look? Try 45° and a low opacity for “Draft”.',
      ],
    },
    ar: {
      title: 'إضافة علامة مائية على ملف PDF مجانًا - نص أو صورة',
      description:
        'أضف علامة مائية على ملف PDF، نصًا أو صورة، وشاهدها على الصفحة قبل الحفظ. اختر الحجم والزاوية والشفافية. مجانًا، ولا يُرفع ملفك.',
      h1: 'إضافة علامة مائية على ملف PDF',
      intro:
        'ضع علامة مائية على PDF، مثل «مسودة» أو «سري» أو اسمك أو شعارك. اختر المكان والحجم والزاوية والشفافية، وشاهد النتيجة على الصفحة أثناء العمل.',
      howTo: [
        'اكتب النص أو اختر صورة.',
        'اضبط المكان والحجم والشفافية. ولبعض الصفحات فقط، حدّدها.',
        'اضغط «أضف العلامة المائية» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يمكن إزالة العلامة المائية؟',
          answer:
            'نعم، لمن لديه برنامج تحرير PDF، فهي تنبيه وليست حماية. احتفظ بالأصل، لأن إزالتها غير ممكنة هنا.',
        },
        {
          question: 'لماذا لا تظهر العلامة الموضوعة تحت الصفحة؟',
          answer: 'تغطيها الصفحات الممسوحة ضوئيًا والخلفيات الملونة. ضعها فوق الصفحة بشفافية أكبر.',
        },
        {
          question: 'ما أفضل صورة للشعار؟',
          answer: 'صورة PNG بخلفية شفافة. ويمكن أيضًا إزالة الورق الأبيض من حول الشعار.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. تُضاف العلامة على جهازك.' },
      ],
      goodToKnow: [
        'تُكتب العربية بحروف متصلة، ويمكن خلطها بالإنجليزية والأرقام.',
        'العلامة نص حقيقي، فتظهر في نتائج البحث وقد تظهر في النص المنسوخ.',
        'لمنع فتح الملف أصلًا، احمه بكلمة مرور أيضًا.',
        'ضعها تحت الصفحة ليبقى النص مقروءًا، أو فوقها لتغطي الصور أيضًا.',
        'تُعدّ عدة نسخ؟ اكتب اسمًا أو تاريخًا في النص لتميّز كل نسخة.',
        'تحتفظ الصفحات بنصها وروابطها وجودتها.',
        'لا تعرف أي شكل تختار؟ جرّب لكلمة «مسودة» زاوية 45 درجة وشفافية عالية.',
      ],
    },
  },
  summary: { en: 'Add text or a logo across the pages.', ar: 'أضف نصًا أو شعارًا على الصفحات.' },
  keywords: {
    en: ['stamp', 'logo', 'draft', 'confidential', 'background', 'text over', 'watermark pdf'],
    ar: ['ختم', 'شعار', 'مسودة', 'سري', 'خلفية', 'علامة مائية pdf'],
  },
  labels: {
    en: {
      start: 'Add watermark',
      working: 'Adding watermark…',
      done: 'Your PDF is ready',
      options: {
        kind: { label: 'Watermark', choices: { text: 'Text', picture: 'Image' } },
        text: { label: 'Watermark text' },
        bold: { label: 'Bold' },
        colour: { label: 'Colour' },
        position: {
          label: 'Position',
          choices: {
            diagonal: 'Diagonal',
            'top-left': 'Top left',
            'top-center': 'Top centre',
            'top-right': 'Top right',
            'middle-left': 'Middle left',
            'middle-center': 'Middle',
            'middle-right': 'Middle right',
            'bottom-left': 'Bottom left',
            'bottom-center': 'Bottom centre',
            'bottom-right': 'Bottom right',
          },
        },
        rotation: { label: 'Rotation in degrees, clockwise' },
        size: { label: 'Width in % of the page' },
        opacity: { label: 'Opacity in %' },
        layer: { label: 'Layer', choices: { above: 'Over the page', below: 'Under the page' } },
      },
    },
    ar: {
      start: 'أضف العلامة المائية',
      working: 'جارٍ إضافة العلامة…',
      done: 'ملفك جاهز',
      options: {
        kind: { label: 'العلامة المائية', choices: { text: 'نص', picture: 'صورة' } },
        text: { label: 'نص العلامة' },
        bold: { label: 'خط عريض' },
        colour: { label: 'اللون' },
        position: {
          label: 'المكان',
          choices: {
            diagonal: 'مائلة',
            'top-left': 'أعلى اليسار',
            'top-center': 'أعلى الوسط',
            'top-right': 'أعلى اليمين',
            'middle-left': 'يسار الوسط',
            'middle-center': 'المنتصف',
            'middle-right': 'يمين الوسط',
            'bottom-left': 'أسفل اليسار',
            'bottom-center': 'أسفل الوسط',
            'bottom-right': 'أسفل اليمين',
          },
        },
        rotation: { label: 'الدوران بالدرجات، مع عقارب الساعة' },
        size: { label: 'العرض (% من الصفحة)' },
        opacity: { label: 'درجة الظهور (%)' },
        layer: { label: 'الطبقة', choices: { above: 'فوق الصفحة', below: 'تحت الصفحة' } },
      },
    },
  },
  variants: {},
};
