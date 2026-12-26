import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const compare: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compare PDF files online free - find the differences',
      description:
        'Compare two PDFs side by side and highlight differences in words, drawings and pages. Free, no sign-up, and both files stay on your device.',
      h1: 'Compare two PDFs',
      intro:
        'This PDF diff shows what changed between two versions of a contract, report or drawing. Changes are marked on both pages, and a list takes you through them.',
      howTo: [
        'Add the older version first, then the newer one.',
        'Click Compare PDFs.',
        'Step through the changes with the arrows or the list.',
      ],
      faq: [
        {
          question: 'What counts as a difference?',
          answer:
            "Words that were changed, added or removed, new or missing pages, a new page size, and anything else that looks different. A word that only moved to the next line doesn't count.",
        },
        {
          question: 'Can I compare scanned PDFs?',
          answer:
            'Only by how they look, since scans contain no words. Two scans of the same sheet always differ slightly, so expect many false marks.',
        },
        {
          question: 'Why is so much marked when the text is the same?',
          answer:
            'Tables and images that moved down the page look different there. Check the list for entries that quote words.',
        },
        { question: 'Are my files uploaded?', answer: "No. They're compared on your device." },
      ],
      goodToKnow: [
        "Use it to find what to read, not instead of reading. Text inside images and hidden notes aren't compared as words.",
        'A page that moved shows up as removed in one place and new in another, or as changed.',
        'Arabic usually works. Vowel marks and unusual fonts can cause false differences.',
        'On a phone, switch between Before and After.',
      ],
    },
    ar: {
      title: 'مقارنة بين ملفين PDF مجانًا أونلاين - إظهار الفروق',
      description:
        'قارن بين ملفين PDF جنبًا إلى جنب وشاهد الفروق في الكلمات والرسوم والصفحات. مجانًا وبدون تسجيل، ولا يغادر أي من الملفين جهازك.',
      h1: 'مقارنة بين ملفين PDF',
      intro:
        'مقارنة ملفات PDF تُظهر ما تغيّر بين نسختين من عقد أو تقرير أو رسم. ترى الفروق معلّمة على الصفحتين، وتنتقل بينها من القائمة.',
      howTo: [
        'أضف النسخة القديمة أولًا، ثم الجديدة.',
        'اضغط «قارن الملفين».',
        'انتقل بين الفروق بالأسهم أو من القائمة.',
      ],
      faq: [
        {
          question: 'ما الذي يُعد فرقًا؟',
          answer:
            'كلمة تغيرت أو أُضيفت أو حُذفت، وصفحة جديدة أو ناقصة، ومقاس صفحة مختلف، وكل ما تغيّر شكله. أما الكلمة التي نزلت إلى السطر التالي فلا تُعد فرقًا.',
        },
        {
          question: 'هل يمكن مقارنة ملفات ممسوحة ضوئيًا؟',
          answer:
            'حسب شكلها فقط، إذ لا كلمات فيها. ومسحان للورقة نفسها يختلفان قليلًا دائمًا، فتوقّع علامات كثيرة بلا معنى.',
        },
        {
          question: 'لماذا العلامات كثيرة والنص لم يتغير؟',
          answer:
            'لأن الجداول والصور التي نزلت في الصفحة يختلف شكلها هناك. ابحث في القائمة عن الفروق التي تذكر كلمات.',
        },
        { question: 'هل يُرفع الملفان؟', answer: 'لا. تجري المقارنة على جهازك.' },
      ],
      goodToKnow: [
        'استخدمها لتعرف ما تقرؤه، لا بدل القراءة. ولا يُقارن النص داخل الصور والملاحظات المخفية ككلمات.',
        'الصفحة التي انتقلت تظهر محذوفة من مكان وجديدة في آخر، أو متغيرة.',
        'تعمل مع العربية في العادة، وقد يسبب التشكيل والخطوط غير الشائعة فروقًا غير حقيقية.',
        'على الهاتف، بدّل بين «قبل» و«بعد».',
      ],
    },
  },
  summary: { en: 'See what changed between two versions.', ar: 'اعرف ما تغيّر بين نسختين.' },
  keywords: {
    en: [
      'compare two pdfs side by side',
      'highlight differences',
      'pdf diff',
      'versions',
      'changes',
    ],
    ar: ['مقارنة ملفات pdf', 'الفرق بين ملفين', 'فروق', 'نسختين', 'تغييرات'],
  },
  labels: {
    en: { start: 'Compare PDFs', working: 'Comparing…', done: 'Differences', options: {} },
    ar: { start: 'قارن الملفين', working: 'جارٍ المقارنة…', done: 'الفروق', options: {} },
  },
  variants: {},
};
