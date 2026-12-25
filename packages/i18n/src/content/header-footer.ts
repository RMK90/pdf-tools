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
        'Write a title, a name or a note at the top and bottom of every page: at the start, in the middle and at the end of the line. The page number and today’s date fill themselves in.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose the direction of the document, from left to right or from right to left.',
        'Write the texts. {page} becomes the page number, {pages} the number of pages and {date} today’s date.',
        'Look at the preview, then select “Add header and footer” and download the file.',
      ],
      faq: [
        {
          question: 'What do {page}, {pages} and {date} do?',
          answer:
            'They are replaced on each page: by its number, by the number of pages, and by today’s date. For example, “{page} of {pages}” becomes “3 of 12”.',
        },
        {
          question: 'Where are the start and the end?',
          answer:
            'In a document from left to right, the start is on the left. In a document from right to left, such as an Arabic one, it is on the right.',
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
        'اكتب عنوانًا أو اسمًا أو ملاحظة في أعلى كل صفحة وأسفلها: في بداية السطر ووسطه ونهايته. ويُملأ رقم الصفحة وتاريخ اليوم تلقائيًا.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر اتجاه المستند، من اليمين إلى اليسار أو من اليسار إلى اليمين.',
        'اكتب النصوص. يتحول {page} إلى رقم الصفحة، و{pages} إلى عدد الصفحات، و{date} إلى تاريخ اليوم.',
        'راجع المعاينة، ثم اضغط «أضف الرأس والتذييل» ونزّل الملف.',
      ],
      faq: [
        {
          question: 'ماذا تفعل {page} و{pages} و{date}؟',
          answer:
            'تُستبدل في كل صفحة برقمها وبعدد الصفحات وبتاريخ اليوم. فمثلًا يتحول «{page} من {pages}» إلى «3 من 12».',
        },
        {
          question: 'أين البداية وأين النهاية؟',
          answer:
            'في المستند المكتوب من اليمين إلى اليسار، كالعربي، تكون البداية على اليمين. وفي المستند المكتوب من اليسار إلى اليمين تكون على اليسار.',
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
