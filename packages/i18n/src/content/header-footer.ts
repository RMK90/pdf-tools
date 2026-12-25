import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const headerFooter: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add header and footer to PDF online free',
      description:
        'Add a header and footer to a PDF, with page numbers and the date, in English or Arabic, and see them before you save. Free, and nothing is uploaded.',
      h1: 'Add a header and footer to a PDF',
      intro:
        'Write a title, a name or a note right on the page: select one of six places at the top and bottom, and type. Buttons add the page number and today’s date, and every page gets its own.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Select a place at the top or bottom of the page and type, or begin with a ready start.',
        'Add the page number, “Page X of Y” or the date with the buttons below the text. Size, bold and direction are under “More options”.',
        'Select “Add header and footer”, then download the file.',
      ],
      faq: [
        {
          question: 'How do I add “Page 3 of 12”?',
          answer:
            'Select a place and then “Page X of Y”. The field shows {page} and {pages}, and each page gets its own number there. You can change the words around them.',
        },
        {
          question: 'What does the direction of the document change?',
          answer:
            'What you wrote on the left goes to the right, and the other way round. The date and “Page X of Y” are written in Arabic for a document from right to left, such as an Arabic one.',
        },
        {
          question: 'Which language is the date in?',
          answer:
            'Arabic for a document from right to left, English otherwise. You can also write the date yourself.',
        },
        {
          question: 'What happens to long texts?',
          answer:
            'They stay on one line and can run into the text beside them. The preview shows it. Use a smaller size or fewer words.',
        },
        {
          question: 'What if the file has a header already?',
          answer:
            'The new text is added on top of the page, and the old one stays. Choose another distance from the edge if they touch.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. Everything happens in your browser, on your device. Neither the file nor what you write is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'إضافة رأس وتذييل إلى PDF مجانًا',
      description:
        'أضف رأسًا وتذييلًا إلى PDF مع أرقام الصفحات والتاريخ، بالعربية أو الإنجليزية، وشاهدهما قبل الحفظ. مجانًا، ولا يُرفع ملفك أبدًا.',
      h1: 'إضافة رأس وتذييل إلى PDF',
      intro:
        'اكتب عنوانًا أو اسمًا أو ملاحظة على الصفحة مباشرة: اختر أحد ستة أماكن في أعلاها وأسفلها، ثم اكتب. وتضيف الأزرار رقم الصفحة وتاريخ اليوم، ولكل صفحة رقمها.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر مكانًا في أعلى الصفحة أو أسفلها واكتب، أو ابدأ ببداية جاهزة.',
        'أضف رقم الصفحة أو «صفحة X من Y» أو التاريخ بالأزرار أسفل النص. وتجد حجم الخط والخط العريض والاتجاه في «خيارات أخرى».',
        'اضغط «أضف الرأس والتذييل»، ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'كيف أضيف «صفحة 3 من 12»؟',
          answer:
            'اختر مكانًا ثم اضغط «صفحة X من Y». يظهر في الحقل {page} و{pages}، وتحصل كل صفحة على رقمها في مكانهما. ويمكنك تغيير الكلمات من حولهما.',
        },
        {
          question: 'ماذا يغيّر اتجاه المستند؟',
          answer:
            'ينتقل ما كتبته على اليمين إلى اليسار، والعكس. ويُكتب التاريخ و«صفحة X من Y» بالعربية إذا كان اتجاه المستند من اليمين إلى اليسار.',
        },
        {
          question: 'بأي لغة يُكتب التاريخ؟',
          answer:
            'بالعربية إذا كان اتجاه المستند من اليمين إلى اليسار، وبالإنجليزية في غير ذلك. ويمكنك أيضًا كتابة التاريخ بنفسك.',
        },
        {
          question: 'ماذا يحدث للنصوص الطويلة؟',
          answer:
            'تبقى في سطر واحد وقد تتداخل مع النص المجاور، وتُظهر المعاينة ذلك. استخدم حجمًا أصغر أو كلمات أقل.',
        },
        {
          question: 'ماذا لو كان في الملف رأس من قبل؟',
          answer: 'يُضاف النص الجديد فوق الصفحة ويبقى القديم. اختر مسافة أخرى من الحافة إذا تلامسا.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer:
            'لا. تُكتب الترويسة والتذييل داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا ما تكتبه إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Write a title, page numbers or the date on every page.',
    ar: 'اكتب عنوانًا أو رقم الصفحة أو التاريخ على كل صفحة.',
  },
  keywords: {
    en: ['top', 'bottom', 'date', 'title', 'letterhead'],
    ar: ['رأس', 'تذييل', 'تاريخ', 'عنوان', 'أعلى', 'أسفل'],
  },
  labels: {
    en: {
      start: 'Add header and footer',
      working: 'Writing on the pages…',
      done: 'Your file with header and footer is ready.',
      options: {
        direction: {
          label: 'Direction of the document',
          choices: {
            ltr: 'Left to right',
            rtl: 'Right to left',
          },
        },
        headerStart: {
          label: 'Header, start',
        },
        headerCenter: {
          label: 'Header, middle',
        },
        headerEnd: {
          label: 'Header, end',
        },
        footerStart: {
          label: 'Footer, start',
        },
        footerCenter: {
          label: 'Footer, middle',
        },
        footerEnd: {
          label: 'Footer, end',
        },
        digits: {
          label: 'Digits',
          choices: {
            western: '1 2 3',
            arabic: '١ ٢ ٣',
          },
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
      start: 'أضف الرأس والتذييل',
      working: 'جارٍ الكتابة على الصفحات…',
      done: 'ملفك مع الرأس والتذييل جاهز.',
      options: {
        direction: {
          label: 'اتجاه المستند',
          choices: {
            ltr: 'من اليسار إلى اليمين',
            rtl: 'من اليمين إلى اليسار',
          },
        },
        headerStart: {
          label: 'الرأس، البداية',
        },
        headerCenter: {
          label: 'الرأس، الوسط',
        },
        headerEnd: {
          label: 'الرأس، النهاية',
        },
        footerStart: {
          label: 'التذييل، البداية',
        },
        footerCenter: {
          label: 'التذييل، الوسط',
        },
        footerEnd: {
          label: 'التذييل، النهاية',
        },
        digits: {
          label: 'الأرقام',
          choices: {
            western: '1 2 3',
            arabic: '١ ٢ ٣',
          },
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
