import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const bates: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Bates numbering for PDF online free - add Bates stamps',
      description:
        'Add Bates stamps to one PDF or multiple PDFs at once. Numbering continues from file to file, with your own prefix. Nothing is uploaded.',
      h1: 'Add Bates numbers to PDFs',
      intro:
        'Bates stamp PDF files so every page has its own number, such as ABC-000123. The list shows the first and last number of each file before you start.',
      howTo: [
        'Add your files and drag them into order.',
        'Set the text, the first number and the number of digits.',
        'Click Add Bates numbers and download.',
      ],
      faq: [
        {
          question: 'What is Bates numbering?',
          answer:
            'One continuous numbering for a set of documents, so “ABC-000123” means a single page. Law firms, auditors and archives use it.',
        },
        {
          question: 'How do I continue an earlier set?',
          answer:
            'Enter the next number as the first number, and use the same text and number of digits.',
        },
        {
          question: 'Do I get one PDF or several?',
          answer:
            'As many as you added, one by one or as a ZIP. For a single PDF, merge the files first.',
        },
        { question: 'Are my files uploaded?', answer: "No. They're numbered on your device." },
      ],
      goodToKnow: [
        'Numbers follow the order of the list. Move a file, and its range updates right away.',
        'After 999 with three digits comes 1000. Choose enough digits at the start, so files and lists sort correctly.',
        'The stamps are searchable text, so a PDF editor can change them. Protect the finished files if that matters.',
        'Text and numbers together identify one page and no other, so never reuse a range.',
        'Keep a list of which range belongs to which file. You see both before you start.',
      ],
    },
    ar: {
      title: 'ترقيم ملفات PDF بتسلسل واحد مجانًا - ترقيم Bates',
      description:
        'رقّم عدة ملفات PDF بتسلسل واحد يستمر من ملف إلى آخر، مع نص قبل الرقم أو بعده وأصفار في أوله. مجانًا وبدون تسجيل، ولا تُرفع ملفاتك.',
      h1: 'ترقيم ملفات PDF بتسلسل واحد',
      intro:
        'أعطِ كل صفحة في مجموعة ملفات رقمًا لا يتكرر، مثل ABC-000123. وترى أول رقم وآخر رقم في كل ملف قبل أن تبدأ.',
      howTo: [
        'أضف الملفات واسحبها لترتيبها.',
        'حدّد النص والرقم الأول وعدد الخانات.',
        'اضغط «رقّم الملفات» ثم نزّلها.',
      ],
      faq: [
        {
          question: 'ما هو ترقيم Bates؟',
          answer:
            'ترقيم متصل لمجموعة مستندات، فلا يشير «ABC-000123» إلا إلى صفحة واحدة. يستخدمه المحامون والمدققون ودور المحفوظات.',
        },
        {
          question: 'كيف أكمل مجموعة رقّمتها من قبل؟',
          answer: 'اكتب الرقم التالي في خانة الرقم الأول، مع النص نفسه وعدد الخانات نفسه.',
        },
        {
          question: 'هل أحصل على ملف واحد أم عدة ملفات؟',
          answer:
            'بعدد ما أضفت، واحدًا واحدًا أو في ملف ZIP. وإذا أردت ملفًا واحدًا، فادمج الملفات أولًا.',
        },
        { question: 'هل تُرفع ملفاتي؟', answer: 'لا. يجري الترقيم على جهازك.' },
      ],
      goodToKnow: [
        'يتبع الترقيم ترتيب القائمة، وعندما تنقل ملفًا تتغير أرقامه فورًا.',
        'يأتي بعد 999 بثلاث خانات الرقم 1000. اختر خانات كافية من البداية ليبقى ترتيب الملفات صحيحًا.',
        'الأرقام نص يمكن البحث عنه، فيستطيع برنامج تحرير PDF تغييرها. احمِ الملفات بعد الترقيم إن كان ذلك يهمك.',
        'يدل النص والرقم معًا على صفحة واحدة فقط، فلا تستخدم النطاق نفسه مرتين.',
        'احتفظ بقائمة بنطاق كل ملف، فأنت ترى النطاقات قبل أن تبدأ.',
      ],
    },
  },
  summary: { en: 'Number several PDFs in one sequence.', ar: 'رقّم صفحات عدة ملفات بتسلسل واحد.' },
  keywords: {
    en: ['bates stamp pdf', 'multiple pdfs', 'legal', 'exhibit', 'sequence', 'numbering'],
    ar: ['ترقيم', 'تسلسل', 'أرقام متسلسلة', 'عدة ملفات', 'مستندات قانونية', 'bates'],
  },
  labels: {
    en: {
      start: 'Add Bates numbers',
      working: 'Adding Bates numbers…',
      done: 'Your PDFs are ready',
      options: {
        prefix: { label: 'Text before the number' },
        start: { label: 'First number' },
        length: { label: 'Number of digits, with leading zeros' },
        suffix: { label: 'Text after the number' },
        position: {
          label: 'Position',
          choices: {
            'bottom-right': 'Bottom right',
            'bottom-center': 'Bottom centre',
            'bottom-left': 'Bottom left',
            'top-right': 'Top right',
            'top-center': 'Top centre',
            'top-left': 'Top left',
          },
        },
        digits: { label: 'Digits', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        margin: { label: 'Distance from the edge in mm' },
        size: { label: 'Font size in points' },
        bold: { label: 'Bold' },
      },
    },
    ar: {
      start: 'رقّم الملفات',
      working: 'جارٍ الترقيم…',
      done: 'ملفاتك جاهزة',
      options: {
        prefix: { label: 'النص قبل الرقم' },
        start: { label: 'الرقم الأول' },
        length: { label: 'عدد الخانات، مع أصفار في البداية' },
        suffix: { label: 'النص بعد الرقم' },
        position: {
          label: 'المكان',
          choices: {
            'bottom-right': 'أسفل اليمين',
            'bottom-center': 'أسفل الوسط',
            'bottom-left': 'أسفل اليسار',
            'top-right': 'أعلى اليمين',
            'top-center': 'أعلى الوسط',
            'top-left': 'أعلى اليسار',
          },
        },
        digits: { label: 'شكل الأرقام', choices: { western: '1 2 3', arabic: '١ ٢ ٣' } },
        margin: { label: 'المسافة من الحافة (مم)' },
        size: { label: 'حجم الخط بالنقاط' },
        bold: { label: 'خط عريض' },
      },
    },
  },
  variants: {},
};
