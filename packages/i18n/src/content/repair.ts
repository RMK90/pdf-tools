import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const repair: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Repair PDF online free - fix a corrupted or damaged PDF',
      description:
        "Repair a PDF that's damaged or won't open, and see which pages came back. This free PDF repair tool runs in your browser, with nothing uploaded.",
      h1: 'Repair a PDF',
      intro:
        "When a PDF won't open, some of it is often still there. This PDF repair tool finds the pages, puts them in a new file and tells you what's missing.",
      howTo: [
        'Click Repair PDF.',
        'Check which pages came back, and whether any are empty.',
        'Download the new file, and keep the damaged one for now.',
      ],
      faq: [
        {
          question: 'What kind of damage can be fixed?',
          answer:
            'Broken structure: a missing page index, a lost beginning or extra data in front. To fix a corrupted PDF like this, its structure is rebuilt from the pages that are found.',
        },
        {
          question: 'Why did nothing come back?',
          answer:
            'A download probably stopped early. Many PDFs keep their page list at the very end, and without it no program can help. Download the file again.',
        },
        {
          question: "My PDF won't open. Is it damaged?",
          answer:
            "Not always. It may need a password, or be another file type named .pdf. You'll see which. If no damage is found, try another program.",
        },
        {
          question: 'Is my file uploaded?',
          answer: "No. It's repaired on your device, and your original isn't changed.",
        },
      ],
      goodToKnow: [
        'Empty pages, and pages with unreadable images, are listed by number.',
        'Not all damage can be detected, such as a missing line or wrong colours. Look through the pages before you rely on the file.',
        'A repaired file keeps its password. If the encryption data is lost, not even the right password helps.',
      ],
    },
    ar: {
      title: 'إصلاح ملف PDF تالف مجانًا أونلاين - ملف PDF لا يفتح',
      description:
        'أصلح ملف PDF تالفًا أو معطوبًا لا يفتح، واعرف أي صفحات عادت وأيها لم تعد. مجانًا وبدون تسجيل، ولا يُرفع ملفك إلى أي مكان أبدًا.',
      h1: 'إصلاح ملف PDF',
      intro:
        'عندما يكون ملف PDF معطوبًا ولا يفتح، يبقى جزء منه في الغالب. لإصلاحه أو فتح ملف PDF تالف، تُجمع الصفحات التي يُعثر عليها في ملف جديد، وتعرف ما ينقص. لا يُرفع ملفك.',
      howTo: [
        'اضغط «أصلح الملف».',
        'راجع الصفحات التي عادت، وهل بينها صفحات فارغة.',
        'نزّل الملف الجديد، واحتفظ بالتالف مؤقتًا.',
      ],
      faq: [
        {
          question: 'ما الأعطال التي يمكن إصلاحها؟',
          answer:
            'عطل في بنية الملف: فهرس صفحات مفقود أو بداية ضائعة أو بيانات زائدة في أوله. تُبنى البنية من جديد من الصفحات التي يُعثر عليها.',
        },
        {
          question: 'لماذا لم يعد شيء من ملفي؟',
          answer:
            'غالبًا لأن التنزيل توقف مبكرًا. تحفظ ملفات PDF كثيرة قائمة صفحاتها في آخرها، ولا ينفع من دونها أي برنامج. نزّل الملف من جديد.',
        },
        {
          question: 'ملف PDF لا يفتح عندي. هل هو تالف؟',
          answer:
            'ليس دائمًا. قد يحتاج إلى كلمة مرور، أو يكون ملفًا من نوع آخر ينتهي اسمه بـ .pdf، وستعرف ذلك هنا. وإن لم يظهر عطل، فجرّب برنامجًا آخر.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يجري الإصلاح على جهازك، ولا يتغير ملفك الأصلي.' },
      ],
      goodToKnow: [
        'تُذكر بالأرقام الصفحات الفارغة والصفحات التي لا يمكن قراءة صورها.',
        'لا يمكن اكتشاف كل عطل، مثل سطر ناقص أو ألوان خاطئة. راجع الصفحات قبل أن تعتمد على الملف.',
        'يحتفظ الملف بكلمة مروره. وإذا ضاعت بيانات التشفير، فلا تنفع حتى الكلمة الصحيحة.',
      ],
    },
  },
  name: { en: 'Repair PDF', ar: 'إصلاح الملف' },
  summary: { en: 'Get pages back from a damaged PDF.', ar: 'استعد صفحات ملف PDF تالف.' },
  keywords: {
    en: [
      'fix',
      'corrupt',
      'corrupted',
      'damaged',
      'broken',
      'pdf repair tool',
      'fix corrupted pdf',
      "pdf won't open",
    ],
    ar: ['تالف', 'معطوب', 'لا يفتح', 'تصليح', 'خراب', 'فتح ملف pdf تالف', 'ملف pdf لا يفتح'],
  },
  labels: {
    en: { start: 'Repair PDF', working: 'Repairing…', done: 'Your PDF was checked', options: {} },
    ar: { start: 'أصلح الملف', working: 'جارٍ الإصلاح…', done: 'انتهى فحص الملف', options: {} },
  },
  variants: {},
};
