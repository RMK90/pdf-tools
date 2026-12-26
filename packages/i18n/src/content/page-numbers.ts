import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const pageNumbers: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add page numbers to PDF online free',
      description:
        'Add page numbers to a PDF, top or bottom, as 1, 1 / 9 or Page 1 of 9, in Western or Arabic digits. Free, and nothing is uploaded.',
      h1: 'Add page numbers to a PDF',
      intro:
        'Choose where page numbers go and how they look, and see them on the page before you save. You can skip the cover and start at any number.',
      howTo: [
        'Choose the position and format.',
        'To skip a cover, set “First page to number” to 2.',
        'Click Add page numbers and download.',
      ],
      faq: [
        {
          question: 'How do I skip the cover page?',
          answer: 'Set “First page to number” to 2. The second page then gets the first number.',
        },
        {
          question: 'What if the pages already have numbers?',
          answer:
            "The new ones are added on top, and the old ones stay. They're part of the page and can't be removed here.",
        },
        {
          question: 'A number covers my text. What can I do?',
          answer:
            'Move it to another corner, or use a smaller margin or font size. The preview shows how it looks.',
        },
        { question: 'Is my file uploaded?', answer: 'No. The numbers are added on your device.' },
      ],
      goodToKnow: [
        "In “1 / 9”, the total is the last number used. A cover without a number isn't counted.",
        'Arabic digits (١ ٢ ٣) and “صفحة ١ من ٩” work in a document of any language.',
        'You can start from any number, which helps when a document continues another one.',
        'Numbering several files in one sequence? Use Bates numbers.',
        'Merge or reorder first and add numbers last, so they match the final order.',
        'The numbers are part of the page, so they print and show in every viewer.',
        'Select Bold or a larger size if the pages will be printed small.',
      ],
    },
    ar: {
      title: 'ترقيم صفحات PDF بالعربي مجانًا - إضافة أرقام الصفحات',
      description:
        'رقّم صفحات PDF بالعربي، في أعلى الصفحة أو أسفلها، مثل «صفحة 1 من 9» وبالأرقام 123 أو ١٢٣. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'ترقيم صفحات PDF',
      intro:
        'عند إضافة أرقام الصفحات في PDF (بي دي اف)، اختر المكان والشكل وشاهد الأرقام على الصفحة قبل الحفظ. يمكنك تخطي الغلاف والبدء بأي رقم.',
      howTo: [
        'اختر مكان الأرقام وشكلها.',
        'لتخطي الغلاف، اجعل «أول صفحة تُرقَّم» 2.',
        'اضغط «أضف أرقام الصفحات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'كيف أترك الغلاف بلا رقم؟',
          answer: 'اجعل «أول صفحة تُرقَّم» 2، فتأخذ الصفحة الثانية الرقم الأول.',
        },
        {
          question: 'ماذا لو كانت الصفحات مرقّمة من قبل؟',
          answer: 'تُضاف الأرقام الجديدة وتبقى القديمة، لأنها جزء من الصفحة ولا يمكن إزالتها هنا.',
        },
        {
          question: 'يغطي الرقم نصًا في صفحتي. ما الحل؟',
          answer: 'انقله إلى زاوية أخرى، أو صغّر الهامش أو حجم الخط. تُظهر لك المعاينة النتيجة.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. تُضاف الأرقام على جهازك.' },
      ],
      goodToKnow: [
        'المجموع في «1 / 9» هو آخر رقم مستخدم، ولا يدخل فيه الغلاف غير المرقّم.',
        'يمكنك استخدام الأرقام ١ ٢ ٣ وعبارة «صفحة ١ من ٩» في مستند بأي لغة.',
        'ابدأ بأي رقم إذا كان المستند تكملة لمستند آخر.',
        'لترقيم عدة ملفات بتسلسل واحد، استخدم ترقيم Bates.',
        'ادمج الملفات أو رتّب الصفحات أولًا، وأضف الأرقام في النهاية.',
        'الأرقام جزء من الصفحة، فتُطبع وتظهر في كل البرامج.',
        'اختر خطًا عريضًا أو أكبر إذا كنت ستطبع الصفحات بمقاس صغير.',
      ],
    },
  },
  summary: {
    en: 'Number the pages, in Western or Arabic digits.',
    ar: 'رقّم الصفحات بالأرقام 123 أو ١٢٣.',
  },
  keywords: {
    en: ['number', 'numbering', 'paginate', 'count'],
    ar: ['أرقام', 'رقم', 'ترقيم', 'عدّ', 'إضافة أرقام الصفحات في pdf'],
  },
  labels: {
    en: {
      start: 'Add page numbers',
      working: 'Adding page numbers…',
      done: 'Your PDF is ready',
      options: {
        position: {
          label: 'Position',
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
          label: 'Format',
          choices: {
            number: '1',
            of: '1 / 9',
            'words-en': 'Page 1 of 9',
            'words-ar': 'صفحة 1 من 9',
          },
        },
        digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        firstPage: { label: 'First page to number' },
        start: { label: 'Start at' },
        margin: { label: 'Distance from the edge in mm' },
        size: { label: 'Font size in points' },
        bold: { label: 'Bold' },
      },
    },
    ar: {
      start: 'أضف أرقام الصفحات',
      working: 'جارٍ الترقيم…',
      done: 'ملفك جاهز',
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
          label: 'الشكل',
          choices: {
            number: '1',
            of: '1 / 9',
            'words-en': 'Page 1 of 9',
            'words-ar': 'صفحة 1 من 9',
          },
        },
        digits: { label: 'الأرقام', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        firstPage: { label: 'أول صفحة تُرقَّم' },
        start: { label: 'ابدأ من الرقم' },
        margin: { label: 'المسافة من الحافة (مم)' },
        size: { label: 'حجم الخط بالنقاط' },
        bold: { label: 'خط عريض' },
      },
    },
  },
  variants: {},
};
