import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const addText: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add text to PDF online free - write or type on a PDF',
      description:
        'Add text to PDF pages online: type anywhere in English or Arabic, tick boxes and put the date. Free, no sign-up, and your file is never uploaded.',
      h1: 'Add text to a PDF',
      intro:
        'Write on a PDF wherever you click: type on a form that has no fields, tick its boxes and add the date. The tool adds text on top of the page. It cannot change or remove text that is already in the file.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose what to add: text, a tick, a cross, a dot or the date. Then click the place on the page.',
        'Type your text. Drag it to move it, and change its size, colour or alignment.',
        'Select “Save the file”, then download it.',
      ],
      faq: [
        {
          question: 'Can I change or delete text that is already in the PDF?',
          answer:
            'No. This tool only adds. What was in the file stays as it is, under what you write. To correct a word, change it in the program the document was made with, and save a new PDF.',
        },
        {
          question: 'Does the white background delete what is under it?',
          answer:
            'No. It covers it, like a paper label. The words underneath stay in the file, and anyone can still copy or recover them. Do not use it to remove private information.',
        },
        {
          question: 'How do I fill in a PDF without form fields?',
          answer:
            'Click on a line of the form and type your answer. Choose the tick, the cross or the dot for its boxes. If the file has real fields that can be filled in, the tool “Fill in a PDF form” is quicker.',
        },
        {
          question: 'Can I write Arabic and English in one line?',
          answer:
            'Yes. Every line takes its direction from its first word, and Arabic letters are joined. Digits stay as you type them, 123 or ١٢٣. There is one style of letters for each script, and no bold.',
        },
        {
          question: 'Can the text I add be selected and searched?',
          answer:
            'Yes. It is real text with its font in the file, not a picture. It looks the same on every device. Some programs copy Arabic lines with their numbers or spaces out of place.',
        },
        {
          question: 'Is there a limit?',
          answer:
            'You can add up to 500 items to one file, and each box of text holds up to 1,000 characters.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The page is shown and your text is written into it on your device. What you type is gone when you close the page, so save the file first.',
        },
      ],
    },
    ar: {
      title: 'الكتابة على ملف PDF بالعربي مجانًا - إضافة نص على PDF',
      description:
        'اكتب على ملف PDF بالعربي أو بالإنجليزية في أي مكان من الصفحة، وضع علامة صح أو تاريخ اليوم. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'الكتابة على ملف PDF',
      intro:
        'انقر على أي مكان في الصفحة واكتب. تفيدك إضافة نص على ملف PDF (بي دي اف) في تعبئة استمارة بلا حقول، ويمكنك الكتابة على ملف PDF بالجوال أيضًا. تضيف الأداة النص فوق الصفحة، ولا تستطيع تغيير النص الموجود في الملف أو حذفه.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر ما تضيفه: نصًا أو علامة صح أو علامة خطأ أو نقطة أو التاريخ. ثم انقر على مكانه في الصفحة.',
        'اكتب النص، واسحبه لنقله، وغيّر حجمه أو لونه أو محاذاته.',
        'اضغط «احفظ الملف»، ثم نزّله.',
      ],
      faq: [
        {
          question: 'هل يمكنني تعديل النص الموجود في ملف PDF أو حذفه؟',
          answer:
            'لا. هذه الأداة تضيف فقط، ويبقى ما في الملف كما هو تحت ما تكتبه. ولتصحيح كلمة، عدّلها في البرنامج الذي أُنشئ به المستند واحفظ ملف PDF جديدًا.',
        },
        {
          question: 'هل تحذف الخلفية البيضاء ما تحتها؟',
          answer:
            'لا. إنها تغطيه مثل ملصق ورقي. تبقى الكلمات تحتها داخل الملف، ويستطيع أي شخص نسخها أو استعادتها. لا تستخدمها لإزالة معلومات خاصة.',
        },
        {
          question: 'كيف أعبّئ استمارة PDF ليست فيها حقول؟',
          answer:
            'انقر على السطر المطلوب واكتب إجابتك، واختر علامة الصح أو الخطأ أو النقطة للمربعات. وإذا كانت في الملف حقول حقيقية قابلة للتعبئة، فأداة «تعبئة نموذج PDF» أسرع.',
        },
        {
          question: 'هل يمكنني كتابة العربية والإنجليزية في سطر واحد؟',
          answer:
            'نعم. يأخذ كل سطر اتجاهه من أول كلمة فيه، وتتصل الحروف العربية بشكل صحيح. وتبقى الأرقام كما تكتبها، 123 أو ١٢٣. ويتوفر خط واحد للعربية وخط واحد للحروف اللاتينية، ولا يتوفر خط عريض.',
        },
        {
          question: 'هل يمكن تحديد النص المضاف والبحث فيه؟',
          answer:
            'نعم. إنه نص حقيقي يُحفظ خطه داخل الملف، وليس صورة، فيظهر بالشكل نفسه على كل جهاز. وقد تنسخ بعض البرامج الأسطر العربية بأرقام أو مسافات في غير مكانها.',
        },
        {
          question: 'هل يوجد حد لما أضيفه؟',
          answer: 'يمكنك إضافة 500 عنصر إلى الملف الواحد، ويتسع كل مربع نص لنحو 1000 حرف.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer:
            'لا. تُعرض الصفحة ويُكتب نصك فيها على جهازك أنت. ويزول ما كتبته عند إغلاق الصفحة، لذلك احفظ الملف أولًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Type text, ticks and dates anywhere on a PDF.',
    ar: 'اكتب نصًا أو ضع علامة صح أو تاريخًا في أي مكان من ملف PDF.',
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
    en: {
      start: 'Save the file',
      working: 'Adding your text…',
      done: 'Your file with the added text is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ الملف',
      working: 'جارٍ إضافة النص…',
      done: 'ملفك جاهز، وفيه النص الذي أضفته.',
      options: {},
    },
  },
  variants: {},
};
