import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const headerFooter: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add header and footer to PDF online free',
      description:
        'Add a header and footer to a PDF, with page numbers, the date or your own text, in English or Arabic. Free, and nothing is uploaded.',
      h1: 'Add a header and footer to a PDF',
      intro:
        "Type a title, a name or a note right on the page, in any of six places. Page numbers and today's date are one click away. Nothing is uploaded.",
      howTo: [
        'Click a place at the top or bottom of the page and type.',
        'Add the page number or the date with the buttons.',
        'Click Add header and footer and download.',
      ],
      faq: [
        {
          question: 'How do I add “Page 3 of 12”?',
          answer:
            "Click a place, then “Page X of Y”. You'll see {page} and {pages}, which become the right numbers on each page. You can edit the words around them.",
        },
        {
          question: 'Which language is the date in?',
          answer:
            'English, or Arabic if the document direction is right to left. You can also type the date yourself.',
        },
        {
          question: 'What if the PDF already has a header?',
          answer:
            'The old one stays and yours is added on top. Change the distance from the edge if they overlap.',
        },
        { question: 'Is my file uploaded?', answer: 'No. The text is added on your device.' },
      ],
      goodToKnow: [
        'Long text stays on one line and can run into the text beside it. The preview shows this.',
        'Font size, bold and document direction are under “More options”.',
        'Right to left swaps the two sides, and writes the date and “Page X of Y” in Arabic.',
        'The text goes on every page. To leave out a cover, split it off first and merge it back afterwards.',
      ],
    },
    ar: {
      title: 'إضافة رأس وتذييل إلى PDF مجانًا',
      description:
        'أضف رأسًا وتذييلًا إلى ملف PDF مع أرقام الصفحات أو التاريخ أو أي نص، بالعربية أو الإنجليزية. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'إضافة رأس وتذييل إلى PDF',
      intro:
        'اكتب عنوانًا أو اسمًا أو ملاحظة على الصفحة مباشرة، في أي من ستة أماكن. ورقم الصفحة وتاريخ اليوم بضغطة زر. لا يُرفع ملفك.',
      howTo: [
        'انقر مكانًا في أعلى الصفحة أو أسفلها واكتب.',
        'أضف رقم الصفحة أو التاريخ بالأزرار.',
        'اضغط «أضف الرأس والتذييل» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'كيف أضيف «صفحة 3 من 12»؟',
          answer:
            'انقر المكان ثم «صفحة X من Y». يظهر {page} و{pages}، ويحل محلهما الرقم الصحيح في كل صفحة. ويمكنك تغيير الكلمات من حولهما.',
        },
        {
          question: 'بأي لغة يُكتب التاريخ؟',
          answer:
            'بالعربية إذا كان اتجاه المستند من اليمين إلى اليسار، وإلا فبالإنجليزية. ويمكنك كتابة التاريخ بنفسك.',
        },
        {
          question: 'ماذا لو كان في الملف رأس من قبل؟',
          answer: 'يبقى القديم ويُضاف الجديد فوقه. غيّر المسافة من الحافة إذا تداخلا.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يُضاف النص على جهازك.' },
      ],
      goodToKnow: [
        'يبقى النص الطويل في سطر واحد وقد يتداخل مع ما بجانبه. يظهر ذلك في المعاينة.',
        'حجم الخط والخط العريض واتجاه المستند تحت «خيارات أخرى».',
        'الاتجاه من اليمين إلى اليسار يبدّل الجانبين، ويكتب التاريخ و«صفحة X من Y» بالعربية.',
        'يظهر النص على كل الصفحات. ولاستثناء الغلاف، افصله أولًا في ملف وحده، ثم ادمجه مع الملف بعد إضافة الرأس والتذييل.',
      ],
    },
  },
  summary: {
    en: 'Add a title, page numbers or the date to every page.',
    ar: 'أضف عنوانًا أو رقم الصفحة أو التاريخ إلى كل صفحة.',
  },
  keywords: {
    en: ['top', 'bottom', 'date', 'title', 'letterhead'],
    ar: ['رأس', 'تذييل', 'تاريخ', 'عنوان', 'أعلى', 'أسفل'],
  },
  labels: {
    en: {
      start: 'Add header and footer',
      working: 'Adding header and footer…',
      done: 'Your PDF is ready',
      options: {
        direction: {
          label: 'Document direction',
          choices: { ltr: 'Left to right', rtl: 'Right to left' },
        },
        headerStart: { label: 'Header, start' },
        headerCenter: { label: 'Header, middle' },
        headerEnd: { label: 'Header, end' },
        footerStart: { label: 'Footer, start' },
        footerCenter: { label: 'Footer, middle' },
        footerEnd: { label: 'Footer, end' },
        digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        margin: { label: 'Distance from the edge in mm' },
        size: { label: 'Font size in points' },
        bold: { label: 'Bold' },
      },
    },
    ar: {
      start: 'أضف الرأس والتذييل',
      working: 'جارٍ إضافة الرأس والتذييل…',
      done: 'ملفك جاهز',
      options: {
        direction: {
          label: 'اتجاه المستند',
          choices: { ltr: 'من اليسار إلى اليمين', rtl: 'من اليمين إلى اليسار' },
        },
        headerStart: { label: 'الرأس، البداية' },
        headerCenter: { label: 'الرأس، الوسط' },
        headerEnd: { label: 'الرأس، النهاية' },
        footerStart: { label: 'التذييل، البداية' },
        footerCenter: { label: 'التذييل، الوسط' },
        footerEnd: { label: 'التذييل، النهاية' },
        digits: { label: 'الأرقام', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        margin: { label: 'المسافة من الحافة (مم)' },
        size: { label: 'حجم الخط بالنقاط' },
        bold: { label: 'خط عريض' },
      },
    },
  },
  variants: {},
};
