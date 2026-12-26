import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const metadata: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Remove or edit PDF metadata free - PDF metadata remover',
      description:
        'Remove metadata from PDF files before you share them, or edit the title, author, subject and keywords. Free, and nothing is uploaded.',
      h1: 'Edit or remove PDF metadata',
      intro:
        'A PDF can reveal who made it, when, and with which program. Use this PDF metadata editor to change those details, or remove them all. Nothing is uploaded.',
      howTo: [
        'Edit the title, author, subject or keywords, or choose “Remove everything”.',
        'Click Save changes and download.',
      ],
      faq: [
        {
          question: 'What does “Remove everything” remove?',
          answer:
            'Title, author, subject, keywords, dates and the program that made the file. Camera and editor details stored with pages and images go too.',
        },
        {
          question: "What isn't removed?",
          answer:
            'Anything on the pages: names in the text, signatures, comments and their authors, form fields, bookmarks and attachments. Check those before you share the file.',
        },
        {
          question: 'Why did another program show a different title?',
          answer:
            'Some files store the title in two places, and programs disagree on which counts. After saving here, only the one you see is left.',
        },
        { question: 'Is my file uploaded?', answer: "No. It's read and changed on your device." },
      ],
      goodToKnow: [
        'Pages look exactly the same afterwards.',
        "The file name isn't cleaned: it can still hold a name or a date, so rename the file if needed.",
        'A digital signature becomes invalid, and a PDF/A file loses its PDF/A label.',
        'To hide names that are printed on the pages, use “Redact a PDF”.',
        'Leave a field empty to remove just that detail.',
        'Sending a document outside your company? Check its metadata first.',
      ],
    },
    ar: {
      title: 'تعديل خصائص PDF أو حذفها مجانًا',
      description:
        'عدّل خصائص PDF مثل العنوان والمؤلف والموضوع، أو احذف كل البيانات الوصفية قبل مشاركة الملف. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تعديل خصائص PDF أو حذفها',
      intro:
        'قد يكشف ملف PDF من أنشأه ومتى وبأي برنامج. عدّل هذه البيانات أو احذفها كلها قبل أن تشارك الملف. لا يُرفع ملفك.',
      howTo: [
        'عدّل العنوان أو المؤلف أو الموضوع أو الكلمات المفتاحية، أو اختر «حذف كل شيء».',
        'اضغط «احفظ التغييرات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'ماذا يحذف «حذف كل شيء»؟',
          answer:
            'العنوان والمؤلف والموضوع والكلمات المفتاحية والتواريخ واسم البرنامج، وكذلك بيانات الكاميرا وبرامج التحرير المحفوظة مع الصفحات والصور.',
        },
        {
          question: 'ما الذي لا يُحذف؟',
          answer:
            'كل ما على الصفحات: الأسماء في النص والتوقيعات والتعليقات وأصحابها وحقول النماذج والإشارات المرجعية والمرفقات. راجعها قبل مشاركة الملف.',
        },
        {
          question: 'لماذا يعرض برنامج آخر عنوانًا مختلفًا؟',
          answer:
            'تحفظ بعض الملفات العنوان في مكانين، وتختلف البرامج في أيهما تعتمد. بعد الحفظ هنا لا يبقى إلا العنوان الذي تراه.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يُقرأ الملف ويُعدَّل على جهازك.' },
      ],
      goodToKnow: [
        'لا يتغير شكل الصفحات إطلاقًا.',
        'لا يتغير اسم الملف نفسه، وقد يكون فيه اسم أو تاريخ، فأعد تسميته عند الحاجة.',
        'يفقد التوقيع الرقمي صلاحيته، ويفقد ملف PDF/A وصفه بأنه كذلك.',
        'لإخفاء أسماء مكتوبة على الصفحات، استخدم «حذف نص من ملف PDF نهائيًا».',
        'اترك الحقل فارغًا لحذف هذه المعلومة وحدها.',
        'سترسل مستندًا إلى خارج شركتك؟ راجع بياناته الوصفية أولًا.',
      ],
    },
  },
  summary: {
    en: 'Edit the title and author, or remove all metadata.',
    ar: 'عدّل العنوان والمؤلف، أو احذف كل البيانات الوصفية.',
  },
  keywords: {
    en: [
      'properties',
      'author',
      'title',
      'privacy',
      'hidden information',
      'details',
      'pdf metadata editor',
      'remove metadata from pdf',
    ],
    ar: ['خصائص', 'المؤلف', 'العنوان', 'بيانات وصفية', 'معلومات مخفية', 'تفاصيل'],
  },
  labels: {
    en: {
      start: 'Save changes',
      working: 'Saving…',
      done: 'Your PDF is ready',
      options: {
        what: {
          label: 'What to do',
          choices: { edit: 'Edit metadata', remove: 'Remove everything' },
        },
      },
    },
    ar: {
      start: 'احفظ التغييرات',
      working: 'جارٍ الحفظ…',
      done: 'ملفك جاهز',
      options: {
        what: {
          label: 'ماذا تريد أن تفعل؟',
          choices: { edit: 'تعديل البيانات الوصفية', remove: 'حذف كل شيء' },
        },
      },
    },
  },
  variants: {},
};
