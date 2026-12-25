import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const pageNumbers: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add page numbers to PDF online free',
      description:
        'Add page numbers to a PDF at the top or bottom, as 1, 1 / 9 or Page 1 of 9, with Western or Arabic digits. Free, and your file is never uploaded.',
      h1: 'Add page numbers to a PDF',
      intro:
        'Choose where the numbers go and how they look, and see them on the page before you save. You can leave out a cover page and start with any number.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose the place, the form and the digits of the numbers.',
        'To leave out a cover, set the first page to number to 2.',
        'Look at the preview, then select “Add the numbers” and download the file.',
      ],
      faq: [
        {
          question: 'How do I leave out the cover page?',
          answer: 'Set “First page to number” to 2. The second page then gets the first number.',
        },
        {
          question: 'What does the total count in “1 / 9”?',
          answer:
            'It is the last number that is used. If the cover has no number, it is not counted.',
        },
        {
          question: 'Can the numbers be Arabic?',
          answer:
            'Yes. You can choose the digits ١ ٢ ٣ and the form “صفحة ١ من ٩”, whatever language the document is in.',
        },
        {
          question: 'What if the pages have numbers already?',
          answer:
            'The new ones are added to them. The old ones stay, because they are part of the page.',
        },
        {
          question: 'A number covers text on my page. What can I do?',
          answer:
            'Choose another place, a smaller margin or smaller digits. The preview shows the result.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. Everything happens in your browser, on your device. Neither the file nor what you write is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'ترقيم صفحات PDF بالعربي مجانًا - إضافة أرقام الصفحات',
      description:
        'رقّم صفحات PDF بالعربي في الأعلى أو الأسفل، مثل «صفحة 1 من 9»، بالأرقام 123 أو ١٢٣. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'ترقيم صفحات PDF',
      intro:
        'عند إضافة أرقام الصفحات في PDF (بي دي اف)، اختر مكانها وشكلها وشاهدها على الصفحة قبل الحفظ. يمكنك ترك صفحة الغلاف من دون رقم والبدء بأي رقم تريده.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر مكان الأرقام وصيغتها وشكلها.',
        'لترك الغلاف من دون رقم، اجعل أول صفحة تُرقَّم هي 2.',
        'راجع المعاينة، ثم اضغط «أضف الأرقام» ونزّل الملف.',
      ],
      faq: [
        {
          question: 'كيف أترك صفحة الغلاف من دون رقم؟',
          answer: 'اجعل «أول صفحة تُرقَّم» هي 2، فتحصل الصفحة الثانية على الرقم الأول.',
        },
        {
          question: 'ماذا يعني المجموع في «1 / 9»؟',
          answer: 'هو آخر رقم مستخدم. فإذا كان الغلاف بلا رقم، فإنه لا يُحسب.',
        },
        {
          question: 'هل يمكن أن تكون الأرقام بالشكل ١ ٢ ٣؟',
          answer: 'نعم. يمكنك اختيار الأرقام ١ ٢ ٣ والصيغة «صفحة ١ من ٩» مهما كانت لغة المستند.',
        },
        {
          question: 'ماذا لو كانت الصفحات مرقّمة من قبل؟',
          answer: 'تُضاف الأرقام الجديدة إليها، وتبقى القديمة لأنها جزء من الصفحة.',
        },
        {
          question: 'يغطي الرقم نصًا في صفحتي. ماذا أفعل؟',
          answer: 'اختر مكانًا آخر أو هامشًا أصغر أو حجمًا أصغر. تعرض المعاينة النتيجة.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer:
            'لا. تُرقَّم الصفحات داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا ما تكتبه إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Number the pages, with Western or Arabic digits.',
    ar: 'رقّم الصفحات بالأرقام 123 أو ١٢٣.',
  },
  keywords: {
    en: ['number', 'numbering', 'paginate', 'count'],
    ar: ['أرقام', 'رقم', 'ترقيم', 'عدّ', 'إضافة أرقام الصفحات في pdf'],
  },
  labels: {
    en: {
      start: 'Add the numbers',
      working: 'Numbering the pages…',
      done: 'Your numbered file is ready.',
      options: {
        position: {
          label: 'Place',
          choices: {
            'top-left': 'Top left',
            'top-center': 'Top centre',
            'top-right': 'Top right',
            'bottom-left': 'Bottom left',
            'bottom-center': 'Bottom centre',
            'bottom-right': 'Bottom right',
          },
        },
        format: {
          label: 'Form',
          choices: {
            number: '1',
            of: '1 / 9',
            'words-en': 'Page 1 of 9',
            'words-ar': 'صفحة 1 من 9',
          },
        },
        digits: {
          label: 'Digits',
          choices: {
            western: '1 2 3',
            arabic: '١ ٢ ٣',
          },
        },
        firstPage: {
          label: 'First page to number',
        },
        start: {
          label: 'Its number',
        },
        margin: {
          label: 'Distance from the edge, in millimetres',
        },
        size: {
          label: 'Size of the letters, in points',
        },
        bold: {
          label: 'Bold',
        },
      },
    },
    ar: {
      start: 'أضف الأرقام',
      working: 'جارٍ ترقيم الصفحات…',
      done: 'ملفك المرقّم جاهز.',
      options: {
        position: {
          label: 'المكان',
          choices: {
            'top-left': 'أعلى اليسار',
            'top-center': 'أعلى الوسط',
            'top-right': 'أعلى اليمين',
            'bottom-left': 'أسفل اليسار',
            'bottom-center': 'أسفل الوسط',
            'bottom-right': 'أسفل اليمين',
          },
        },
        format: {
          label: 'الصيغة',
          choices: {
            number: '1',
            of: '1 / 9',
            'words-en': 'Page 1 of 9',
            'words-ar': 'صفحة 1 من 9',
          },
        },
        digits: {
          label: 'الأرقام',
          choices: {
            western: '1 2 3',
            arabic: '١ ٢ ٣',
          },
        },
        firstPage: {
          label: 'أول صفحة تُرقَّم',
        },
        start: {
          label: 'رقمها',
        },
        margin: {
          label: 'المسافة من الحافة، بالمليمتر',
        },
        size: {
          label: 'حجم الخط، بالنقاط',
        },
        bold: {
          label: 'خط عريض',
        },
      },
    },
  },
  variants: {},
};
