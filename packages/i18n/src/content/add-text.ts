import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const addText: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add text to PDF online free - write or type on a PDF',
      description:
        'Add text to a PDF online: click anywhere and type, in English or Arabic. Add ticks and dates too. Free, no sign-up, nothing uploaded.',
      h1: 'Add text to a PDF',
      intro:
        "Write on a PDF by clicking where you want to type. You can fill in a PDF without form fields, tick boxes and add the date. Text already in the file can't be edited.",
      howTo: [
        'Choose text, a mark or the date, then click the page.',
        'Type on the PDF. Drag to move, and set size and colour.',
        'Click Save changes and download.',
      ],
      faq: [
        {
          question: "Can I edit text that's already in the PDF?",
          answer:
            'No, you can only add. To fix a word, change it in the original document and export a new PDF.',
        },
        {
          question: "Does the white background delete what's under it?",
          answer:
            "No, it only covers it. The text underneath can still be copied, so don't use it for private details. “Redact a PDF” removes them.",
        },
        {
          question: 'How do I fill in a form that has no fields?',
          answer:
            'Click a line and type your answer, and use the tick or cross for boxes. If the form has real fields, “Fill in a PDF form” is quicker.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            "No. Your text is added on your device. It's gone when you close the page, so save first.",
        },
      ],
      goodToKnow: [
        "You can mix Arabic and English in one line, with digits as 123 or ١٢٣. There's bold, but no italic.",
        'Added text can be selected and searched. Some programs copy Arabic lines with numbers or spaces out of place.',
        'Up to 500 items per file and 1,000 characters per text box.',
      ],
    },
    ar: {
      title: 'الكتابة على ملف PDF بالعربي مجانًا - إضافة نص على PDF',
      description:
        'اكتب على ملف PDF بالعربي أو الإنجليزي: انقر أي مكان في الصفحة واكتب، وأضف علامة صح أو تاريخًا. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'الكتابة على ملف PDF',
      intro:
        'انقر حيث تريد واكتب. تفيد إضافة نص على ملف PDF (بي دي اف) في تعبئة نموذج بلا حقول، ويمكنك الكتابة على ملف PDF بالجوال أيضًا. لا يمكن هنا تعديل النص الموجود في الملف.',
      howTo: [
        'اختر نصًا أو علامة أو تاريخًا، ثم انقر مكانه في الصفحة.',
        'اكتب، واسحب النص لنقله، وغيّر حجمه ولونه.',
        'اضغط «احفظ التغييرات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يمكن تعديل النص الموجود في الملف؟',
          answer:
            'لا، يمكنك الإضافة فقط. لتصحيح كلمة، عدّلها في المستند الأصلي ثم احفظه بصيغة PDF من جديد.',
        },
        {
          question: 'هل تحذف الخلفية البيضاء ما تحتها؟',
          answer:
            'لا، تغطيه فقط، ويمكن نسخ النص الذي تحتها. لا تستخدمها لإخفاء معلومات خاصة، بل استخدم «حذف نص من ملف PDF نهائيًا».',
        },
        {
          question: 'كيف أعبّئ نموذجًا ليست فيه حقول؟',
          answer:
            'انقر على السطر واكتب إجابتك، وضع علامة صح أو خطأ في المربعات. وإذا كانت فيه حقول فعلية، فأداة «تعبئة نموذج PDF» أسرع.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يُضاف النص على جهازك، ويختفي ما كتبته عندما تغلق الصفحة، فاحفظ الملف أولًا.',
        },
      ],
      goodToKnow: [
        'يمكنك جمع العربية والإنجليزية في سطر واحد، والأرقام كما تكتبها: 123 أو ١٢٣. يوجد خط عريض، ولا يوجد خط مائل.',
        'يمكن تحديد النص المضاف والبحث فيه. وقد تنسخ بعض البرامج السطر العربي وأرقامه أو مسافاته في غير مكانها.',
        'الحد 500 عنصر في الملف، و1000 حرف في مربع النص الواحد.',
      ],
    },
  },
  name: { en: 'Add text', ar: 'إضافة نص' },
  summary: {
    en: 'Type text, ticks and dates anywhere on a PDF.',
    ar: 'اكتب نصًا أو علامة صح أو تاريخًا على ملف PDF.',
  },
  keywords: {
    en: [
      'write on pdf',
      'type on pdf',
      'add text to pdf',
      'text box',
      'tick',
      'check mark',
      'date',
      'fill in a pdf without form fields',
    ],
    ar: [
      'كتابة',
      'إضافة نص على ملف pdf',
      'الكتابة على ملف pdf بالجوال',
      'اكتب على pdf',
      'مربع نص',
      'علامة صح',
      'بي دي اف',
    ],
  },
  labels: {
    en: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'احفظ التغييرات', working: 'جارٍ الحفظ…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
