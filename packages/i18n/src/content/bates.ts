import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const bates: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Bates numbering for PDF online free - add Bates stamps',
      description:
        'Put Bates stamps on one PDF or on multiple PDFs at once. The count runs on from file to file, with your own text around it, and nothing is uploaded.',
      h1: 'Add Bates numbers to PDFs',
      intro:
        'Give every page in a set of files a number that occurs only once, such as ABC-000123. The list shows where each file begins and ends before you start.',
      howTo: [
        'Add all the files of the set.',
        'Bring them into the right order.',
        'Write the text around the number, and choose the first number and how many digits it has.',
        'Compare the numbers in the list, then select “Number the files” and download them.',
      ],
      faq: [
        {
          question: 'What is Bates numbering?',
          answer:
            'A way to mark a set of documents so that each page can be named without doubt. Law firms, auditors and archives use it: “see ABC-000123” means one page and no other.',
        },
        {
          question: 'Which file gets the first numbers?',
          answer:
            'The one at the top of the list. When you move a file, the first and last number of every file change with it, and you see that at once.',
        },
        {
          question: 'How do I continue an earlier set?',
          answer:
            'Enter the number that follows the last one you gave out, with the same text and the same count of digits.',
        },
        {
          question: 'What happens after 999 with three digits?',
          answer:
            '1000 follows. A number is never cut and never starts again. Choose enough digits from the beginning, and your files and lists sort in the right order.',
        },
        {
          question: 'Do I get one PDF or several?',
          answer:
            'As many as you added. You can download them one by one or together in a ZIP file. If you need a single PDF, merge the files first and number the result.',
        },
        {
          question: 'Can the stamps be found by search?',
          answer:
            'Yes, they are text and not a picture. That also means that a PDF editor can change them. If that worries you, protect the finished files.',
        },
      ],
    },
    ar: {
      title: 'ترقيم ملفات PDF بتسلسل واحد مجانًا - ترقيم Bates',
      description:
        'رقّم عدة ملفات PDF بتسلسل واحد يستمر من ملف إلى الذي يليه، مع نص قبل الرقم أو بعده وأصفار في أوله. مجانًا ومن دون رفع الملفات.',
      h1: 'ترقيم ملفات PDF بتسلسل واحد',
      intro:
        'أعطِ كل صفحة في مجموعة ملفات رقمًا لا يتكرر، مثل ABC-000123. تعرض القائمة أول رقم وآخر رقم في كل ملف قبل أن تبدأ.',
      howTo: [
        'أضف كل ملفات المجموعة.',
        'رتّبها بالترتيب الصحيح.',
        'اكتب النص الذي يحيط بالرقم، واختر الرقم الأول وعدد خاناته.',
        'راجع الأرقام في القائمة، ثم اضغط «رقّم الملفات» ونزّلها.',
      ],
      faq: [
        {
          question: 'ما هو ترقيم Bates؟',
          answer:
            'طريقة لوسم مجموعة مستندات حتى تشير إلى أي صفحة منها بلا لبس. تستخدمها مكاتب المحاماة والمدققون ودور الأرشيف: «انظر ABC-000123» تعني صفحة واحدة لا غير.',
        },
        {
          question: 'أي ملف يأخذ الأرقام الأولى؟',
          answer:
            'الملف الأول في القائمة. وعندما تنقل ملفًا يتغير معه أول رقم وآخر رقم في كل ملف، وترى ذلك فورًا.',
        },
        {
          question: 'كيف أكمل مجموعة رقّمتها من قبل؟',
          answer: 'أدخل الرقم الذي يلي آخر رقم استخدمته، مع النص نفسه وعدد الخانات نفسه.',
        },
        {
          question: 'ماذا يأتي بعد 999 إذا اخترت ثلاث خانات؟',
          answer:
            'يأتي 1000. لا تقطع الأداة أي رقم ولا تعود إلى البداية. اختر عدد خانات كافيًا من أول مرة لتبقى ملفاتك وقوائمك مرتبة.',
        },
        {
          question: 'هل أحصل على ملف واحد أم على عدة ملفات؟',
          answer:
            'على عدد الملفات التي أضفتها، واحدًا واحدًا أو معًا في ملف ZIP. وإن أردت ملفًا واحدًا، فادمج الملفات أولًا ثم رقّم الناتج.',
        },
        {
          question: 'هل يجد البحث هذه الأرقام؟',
          answer:
            'نعم، فهي نص وليست صورة. ويعني ذلك أيضًا أن برنامج تحرير PDF يستطيع تغييرها. وإن كان ذلك يقلقك، فاحمِ الملفات بعد ترقيمها.',
        },
      ],
    },
  },
  summary: {
    en: 'One sequence of numbers over several files.',
    ar: 'رقّم صفحات عدة ملفات بتسلسل واحد.',
  },
  keywords: {
    en: ['bates stamp pdf', 'multiple pdfs', 'legal', 'exhibit', 'sequence', 'numbering'],
    ar: ['ترقيم', 'تسلسل', 'أرقام متسلسلة', 'عدة ملفات', 'مستندات قانونية', 'bates'],
  },
  labels: {
    en: {
      start: 'Number the files',
      working: 'Numbering the pages…',
      done: 'Your numbered files are ready.',
      options: {
        prefix: { label: 'Text before the number' },
        start: { label: 'First number' },
        length: { label: 'Digits of a number, with zeros in front' },
        suffix: { label: 'Text after the number' },
        position: {
          label: 'Place',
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
        margin: { label: 'Distance from the edge, in millimetres' },
        size: { label: 'Size of the letters, in points' },
        bold: { label: 'Bold' },
      },
    },
    ar: {
      start: 'رقّم الملفات',
      working: 'جارٍ ترقيم الصفحات…',
      done: 'ملفاتك المرقّمة جاهزة.',
      options: {
        prefix: { label: 'النص قبل الرقم' },
        start: { label: 'الرقم الأول' },
        length: { label: 'عدد خانات الرقم، مع أصفار في أوله' },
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
        margin: { label: 'المسافة من الحافة، بالمليمتر' },
        size: { label: 'حجم الخط، بالنقاط' },
        bold: { label: 'خط عريض' },
      },
    },
  },
  variants: {},
};
