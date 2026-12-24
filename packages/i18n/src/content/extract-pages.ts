import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const extractPages: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Extract pages from PDF online free',
      description:
        'Extract pages from PDF files and save them as a new PDF, or as one file for each page. Free, without an account, and your file is never uploaded.',
      h1: 'Extract pages from a PDF',
      intro:
        'Pick the pages you want and extract them into a new PDF, or into one file for each page. Your original file stays as it is, and everything happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Select the pages you want, or type them, such as “1-3, 5”.',
        'If you like, choose to get one file for each page.',
        'Select “Extract pages”, then download the result.',
      ],
      faq: [
        {
          question: 'In which order do the pages come?',
          answer:
            'In the order they have in your file. To change the order, use the tool for reordering pages afterwards.',
        },
        {
          question: 'Can I save every page as a file of its own?',
          answer:
            'Yes. Choose the pages, or “All”, and tick “One file for each page”. You can then download the files one by one or together as a ZIP. The page number is in the name of each file.',
        },
        {
          question: 'Are the pages also taken out of my original?',
          answer:
            'No. You get a copy of them, and the file you chose is not changed. To get the file without these pages instead, use the tool “Delete pages from a PDF”.',
        },
        {
          question: 'Do extracted pages lose quality?',
          answer:
            'No. They are copied, not printed again. Text can still be selected, and pictures keep their resolution, and the page keeps its size.',
        },
        {
          question: 'What else comes along with a page?',
          answer:
            'Its comments, its form fields, and the bookmarks and links between the pages you chose. The title and the author of the original are not copied into the new file.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'استخراج صفحات من ملف PDF مجانًا - قص صفحات معينة',
      description:
        'استخرج صفحات من ملف PDF واحفظها في ملف جديد أو في ملف لكل صفحة. اختر صفحات معينة بالنقر أو بكتابة أرقامها. مجانًا، ولا يُرفع ملفك أبدًا.',
      h1: 'استخراج صفحات من PDF',
      intro:
        'تتيح لك هذه الأداة قص صفحات من ملف PDF وحفظها في ملف جديد. ويمكنك استخراج صفحات معينة في ملف واحد، أو في ملف لكل صفحة. يبقى ملفك الأصلي كما هو، ولا يغادر متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'حدّد الصفحات التي تريدها، أو اكتبها مثل «1-3، 5».',
        'اختر الحصول على ملف لكل صفحة إن أردت.',
        'اضغط «استخرج الصفحات»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'بأي ترتيب تأتي الصفحات؟',
          answer: 'بترتيبها في ملفك. ولتغيير الترتيب، استخدم أداة ترتيب الصفحات بعد ذلك.',
        },
        {
          question: 'هل يمكنني حفظ كل صفحة في ملف مستقل؟',
          answer:
            'نعم. اختر الصفحات أو اضغط «الكل»، ثم فعّل «ملف لكل صفحة». بعد ذلك نزّل الملفات واحدًا واحدًا أو معًا في ملف ZIP. ويحمل اسم كل ملف رقم صفحته.',
        },
        {
          question: 'هل تختفي الصفحات من ملفي الأصلي؟',
          answer:
            'لا. تحصل على نسخة منها، ولا يتغير الملف الذي اخترته. وإذا أردت الملف من دون هذه الصفحات، فاستخدم أداة «حذف صفحات من PDF».',
        },
        {
          question: 'هل تفقد الصفحات المستخرجة جودتها؟',
          answer:
            'لا. تُنسخ الصفحات كما هي ولا تُطبع من جديد. يبقى النص قابلًا للتحديد، وتحتفظ الصور بدقتها والصفحة بمقاسها.',
        },
        {
          question: 'ماذا ينتقل مع الصفحة أيضًا؟',
          answer:
            'تعليقاتها وحقول نماذجها، والإشارات المرجعية والروابط بين الصفحات التي اخترتها. ولا يُنسخ عنوان الملف الأصلي ولا اسم مؤلفه إلى الملف الجديد.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Make a new PDF from only the pages you pick.',
    ar: 'أنشئ ملف PDF جديدًا من الصفحات التي تختارها فقط.',
  },
  keywords: {
    en: [
      'take out',
      'keep pages',
      'save pages',
      'pull out',
      'select pages',
      'extract pages into a new pdf',
    ],
    ar: [
      'اقتطاع',
      'حفظ صفحات',
      'اختيار صفحات',
      'سحب صفحات',
      'قص صفحات من ملف pdf',
      'استخراج صفحات معينة',
    ],
  },
  labels: {
    en: {
      start: 'Extract pages',
      working: 'Extracting your pages…',
      done: 'Your pages are ready.',
      options: { separate: { label: 'One file for each page' } },
    },
    ar: {
      start: 'استخرج الصفحات',
      working: 'جارٍ استخراج صفحاتك…',
      done: 'صفحاتك جاهزة.',
      options: { separate: { label: 'ملف لكل صفحة' } },
    },
  },
  variants: {},
};
