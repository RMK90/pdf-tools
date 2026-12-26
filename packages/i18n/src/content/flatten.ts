import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const flatten: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Flatten PDF online free - make form fields permanent',
      description:
        'Flatten a PDF so form fields and comments become a permanent part of the page. Free, no sign-up, and nothing is uploaded.',
      h1: 'Flatten a PDF',
      intro:
        'Make form fields, comments and drawings a permanent part of the page. The PDF looks and prints the same everywhere. Nothing is uploaded.',
      howTo: ['Choose form fields, comments, or both.', 'Click Flatten PDF and download.'],
      faq: [
        {
          question: 'What does flattening a PDF mean?',
          answer:
            "Form fields, comments and stamps sit on top of a page. Flattening draws them into it. They look the same, but can't be filled in, moved or deleted with a click.",
        },
        {
          question: 'Can I undo flattening?',
          answer:
            'No. Keep your original if you might want to change the form or the comments later.',
        },
        {
          question: 'Does flattening stop people from editing the PDF?',
          answer:
            'Not really. It prevents accidental changes, but a PDF editor can still change the page.',
        },
        { question: 'Is my file uploaded?', answer: "No. It's flattened on your device." },
      ],
      goodToKnow: [
        'Text inside a closed note is lost, and only its icon stays. Highlights, drawings, stamps and text boxes are kept as you see them.',
        "Links, bookmarks and selectable text stay. Pages aren't turned into images.",
        'Flatten a filled-in form before you send it, so every program shows the same answers.',
        'You can flatten only the form fields and leave the comments, or the other way round.',
        'Printers and older viewers sometimes leave out form answers. Flattening avoids that.',
        'A digital signature becomes invalid, because the file changes. Flatten first, then sign.',
        "To hide information for good, redact it. Flattening doesn't remove what's underneath.",
        'Page size and quality stay the same.',
      ],
    },
    ar: {
      title: 'تسطيح ملف PDF أونلاين مجانًا',
      description:
        'سطّح ملف PDF لتصبح حقول النموذج والتعليقات جزءًا ثابتًا من الصفحة، ويراها الجميع بالشكل نفسه. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'تسطيح ملف PDF',
      intro:
        'اجعل حقول النموذج والتعليقات والرسومات جزءًا ثابتًا من الصفحة، فيبدو الملف ويُطبع بالشكل نفسه في كل مكان. لا يُرفع ملفك.',
      howTo: ['اختر حقول النموذج أو التعليقات أو كليهما.', 'اضغط «سطّح الملف» ثم نزّله.'],
      faq: [
        {
          question: 'ما معنى تسطيح ملف PDF؟',
          answer:
            'حقول النموذج والتعليقات والأختام طبقة فوق الصفحة. يرسمها التسطيح في الصفحة نفسها، فيبقى شكلها ولا يمكن تعبئتها أو نقلها أو حذفها بنقرة.',
        },
        {
          question: 'هل يمكن التراجع عن التسطيح؟',
          answer: 'لا. احتفظ بالملف الأصلي إن كنت قد تعدّل النموذج أو التعليقات لاحقًا.',
        },
        {
          question: 'هل يمنع التسطيح تعديل الملف؟',
          answer: 'ليس تمامًا. يمنع التغيير بالخطأ، لكن برنامج تحرير PDF يستطيع تغيير الصفحة.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يجري التسطيح على جهازك.' },
      ],
      goodToKnow: [
        'يضيع النص الذي داخل ملاحظة مغلقة ولا تبقى إلا أيقونتها. أما التظليل والرسومات والأختام ومربعات النص فتبقى كما تراها.',
        'تبقى الروابط والإشارات المرجعية، ويبقى النص قابلًا للتحديد، فالصفحات لا تتحول إلى صور.',
        'سطّح النموذج بعد تعبئته وقبل إرساله، لتظهر الإجابات نفسها في كل البرامج.',
        'يمكنك تسطيح الحقول وحدها وترك التعليقات، أو العكس.',
        'قد لا تُظهر بعض الطابعات والبرامج القديمة إجابات النموذج، والتسطيح يمنع ذلك.',
        'يصبح التوقيع الرقمي غير صالح لأن الملف يتغير. سطّح أولًا، ثم وقّع.',
        'لإخفاء معلومات نهائيًا استخدم الطمس، لأن التسطيح لا يحذف ما تحت العناصر.',
        'يبقى مقاس الصفحات وجودتها كما هما.',
      ],
    },
  },
  summary: {
    en: 'Make form fields and comments permanent.',
    ar: 'اجعل حقول النموذج والتعليقات ثابتة.',
  },
  keywords: {
    en: [
      'lock fields',
      'make permanent',
      'comments',
      'annotations',
      'print',
      'flatten pdf meaning',
    ],
    ar: ['تثبيت', 'تسطيح', 'حقول', 'تعليقات', 'طباعة'],
  },
  labels: {
    en: {
      start: 'Flatten PDF',
      working: 'Flattening…',
      done: 'Your PDF is ready',
      options: {
        what: {
          label: 'What to flatten',
          choices: {
            both: 'Form fields and comments',
            forms: 'Form fields only',
            comments: 'Comments and drawings only',
          },
        },
      },
    },
    ar: {
      start: 'سطّح الملف',
      working: 'جارٍ التسطيح…',
      done: 'ملفك جاهز',
      options: {
        what: {
          label: 'ما الذي تريد تسطيحه؟',
          choices: {
            both: 'حقول النموذج والتعليقات',
            forms: 'حقول النموذج فقط',
            comments: 'التعليقات والرسومات فقط',
          },
        },
      },
    },
  },
  variants: {},
};
