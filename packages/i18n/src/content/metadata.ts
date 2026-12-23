import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const metadata: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Remove or edit PDF metadata free - PDF metadata remover',
      description:
        'Remove metadata from PDF files before you share them, or edit the title, author, subject and keywords. Free, and your file is never uploaded.',
      h1: 'Edit or remove PDF metadata',
      intro:
        'A PDF says things about itself that are not on its pages: its title, who wrote it, and with which program and when. Use this PDF metadata editor to change them, or remove them all before you share the file.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Change the title, author, subject or keywords, or choose to remove everything.',
        'Select “Save the file”, then download it.',
      ],
      faq: [
        {
          question: 'What does “remove everything” remove?',
          answer:
            'The title, author, subject, keywords, the program that made the file, its dates, and the metadata that pages and pictures in the file carry, such as notes of a camera or an editor.',
        },
        {
          question: 'What is not removed?',
          answer:
            'Everything on the pages: names in the text, signatures, comments and their authors, form fields, bookmarks and attached files. Read the file through before you share it. The name of the file is not changed either, apart from an ending that this tool adds.',
        },
        {
          question: 'Why does a program show another title than before?',
          answer:
            'Some files have their title in two places, and programs do not agree which one counts. When you save here, only the one you see is left.',
        },
        {
          question: 'Does the file change in other ways?',
          answer:
            'The pages stay the same. A certificate-based signature is no longer valid. A file made to the PDF/A standard loses the note that says so.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The file is read and changed in your browser, on your device, and is never sent to a server.',
        },
      ],
    },
    ar: {
      title: 'تعديل خصائص PDF أو حذفها مجانًا',
      description:
        'أداة مجانية تتيح لك تعديل خصائص PDF مثل العنوان والمؤلف والموضوع، أو حذف كل بياناته الوصفية قبل مشاركته. من دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تعديل خصائص PDF أو حذفها',
      intro:
        'يحمل ملف PDF معلومات عن نفسه لا تظهر على صفحاته: عنوانه ومن كتبه وبأي برنامج ومتى. عدّلها، أو احذفها كلها قبل مشاركة الملف.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'عدّل العنوان أو المؤلف أو الموضوع أو الكلمات المفتاحية، أو اختر حذف كل شيء.',
        'اضغط «احفظ الملف»، ثم نزّله.',
      ],
      faq: [
        {
          question: 'ماذا يحذف خيار «حذف كل شيء»؟',
          answer:
            'العنوان والمؤلف والموضوع والكلمات المفتاحية والبرنامج الذي أنشأ الملف وتواريخه، والبيانات الوصفية التي تحملها الصفحات والصور داخل الملف، مثل ملاحظات الكاميرا أو برنامج التحرير.',
        },
        {
          question: 'ما الذي لا يُحذف؟',
          answer:
            'كل ما على الصفحات: الأسماء في النص والتوقيعات والتعليقات وأسماء أصحابها وحقول النماذج والإشارات المرجعية والملفات المرفقة. راجع الملف كاملًا قبل مشاركته. ولا يتغير اسم الملف أيضًا، باستثناء لاحقة تضيفها هذه الأداة.',
        },
        {
          question: 'لماذا يعرض أحد البرامج عنوانًا غير السابق؟',
          answer:
            'في بعض الملفات يوجد العنوان في مكانين، ولا تتفق البرامج على أيهما المعتمد. عند الحفظ هنا لا يبقى إلا العنوان الذي تراه.',
        },
        {
          question: 'هل يتغير الملف بطريقة أخرى؟',
          answer:
            'تبقى الصفحات كما هي. ولا يبقى التوقيع المعتمد على شهادة صالحًا. ويفقد الملف المطابق لمعيار PDF/A العلامة التي تدل على ذلك.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يُقرأ الملف ويُعدَّل داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Change the title and author, or remove all metadata.',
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
      start: 'Save the file',
      working: 'Saving your file…',
      done: 'Your file is ready.',
      options: {
        what: {
          label: 'What to do',
          choices: {
            edit: 'Change the metadata',
            remove: 'Remove everything',
          },
        },
      },
    },
    ar: {
      start: 'احفظ الملف',
      working: 'جارٍ حفظ ملفك…',
      done: 'ملفك جاهز.',
      options: {
        what: {
          label: 'ماذا تريد أن تفعل؟',
          choices: {
            edit: 'تعديل البيانات الوصفية',
            remove: 'حذف كل شيء',
          },
        },
      },
    },
  },
  variants: {},
};
