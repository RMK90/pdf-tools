import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const flatten: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Flatten PDF online free - make form fields permanent',
      description:
        'Flatten PDF files to make form fields and comments a permanent part of the page, so that everyone sees the same. Free, and nothing is uploaded.',
      h1: 'Flatten a PDF',
      intro:
        'Turn form fields, comments and drawings into an ordinary part of the page. The file looks the same everywhere, prints with everything on it, and can no longer be filled in.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose what to flatten: form fields, comments, or both.',
        'Select “Flatten the file”.',
        'Download the result.',
      ],
      faq: [
        {
          question: 'What does flattening a PDF mean?',
          answer:
            'Fields, comments, stamps and drawings lie on top of a page as separate things. Flattening a PDF means drawing them into the page itself. They look the same, but they can no longer be filled in, moved or deleted with a click.',
        },
        {
          question: 'Can I undo it?',
          answer:
            'No. Keep your original if you may want to fill in the form or edit the comments again.',
        },
        {
          question: 'What happens to the text of comments?',
          answer:
            'What is visible on the page stays: highlights, drawings, stamps and text boxes. The text inside a closed note is not visible on the page, so it is gone. Only its small icon stays.',
        },
        {
          question: 'Do links and bookmarks still work?',
          answer:
            'Yes. Links, bookmarks and text stay as they are. Pages are not turned into pictures.',
        },
        {
          question: 'Does this protect the file from changes?',
          answer:
            'Not really. It only makes accidental changes harder. Someone with a PDF editor can still change a page.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The file is flattened in your browser, on your device, and is never sent to a server.',
        },
      ],
    },
    ar: {
      title: 'تسطيح ملف PDF أونلاين مجانًا',
      description:
        'أداة مجانية تتيح لك تسطيح ملف PDF، فتصبح حقول النماذج والتعليقات جزءًا من الصفحة ويرى الجميع الشيء نفسه. من دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تسطيح ملف PDF',
      intro:
        'حوّل حقول النماذج والتعليقات والرسومات إلى جزء عادي من الصفحة. يبدو الملف نفسه في كل مكان، ويُطبع بكل ما عليه، ولا يعود قابلًا للتعبئة.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر ما تريد تسطيحه: حقول النماذج أو التعليقات أو كليهما.',
        'اضغط «سطّح الملف».',
        'نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'ما معنى تسطيح ملف PDF؟',
          answer:
            'الحقول والتعليقات والأختام والرسومات عناصر منفصلة فوق الصفحة. ومعنى التسطيح أن تُرسم داخل الصفحة نفسها، فيبقى شكلها كما هو، لكن لا يمكن بعد ذلك تعبئتها أو نقلها أو حذفها بنقرة.',
        },
        {
          question: 'هل يمكنني التراجع عنه؟',
          answer:
            'لا. احتفظ بملفك الأصلي إن كنت قد تحتاج إلى تعبئة النموذج أو تعديل التعليقات مرة أخرى.',
        },
        {
          question: 'ماذا يحدث لنص التعليقات؟',
          answer:
            'يبقى ما يظهر على الصفحة: التظليل والرسومات والأختام ومربعات النص. أما النص داخل ملاحظة مغلقة فلا يظهر على الصفحة، لذلك يزول ولا يبقى إلا رمزها الصغير.',
        },
        {
          question: 'هل تبقى الروابط والإشارات المرجعية؟',
          answer: 'نعم. تبقى الروابط والإشارات المرجعية والنصوص كما هي، ولا تتحول الصفحات إلى صور.',
        },
        {
          question: 'هل يحمي هذا الملف من التعديل؟',
          answer:
            'ليس تمامًا. إنه يصعّب التغيير غير المقصود فقط، ويبقى تعديل الصفحة ممكنًا لمن لديه محرّر PDF.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. يُسطَّح الملف داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Make form fields and comments part of the page.',
    ar: 'اجعل حقول النماذج والتعليقات جزءًا من الصفحة.',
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
      start: 'Flatten the file',
      working: 'Flattening your file…',
      done: 'Your flattened file is ready.',
      options: {
        what: {
          label: 'What to flatten',
          choices: {
            both: 'Form fields and comments',
            forms: 'Only form fields',
            comments: 'Only comments and drawings',
          },
        },
      },
    },
    ar: {
      start: 'سطّح الملف',
      working: 'جارٍ تسطيح ملفك…',
      done: 'ملفك المسطّح جاهز.',
      options: {
        what: {
          label: 'ما الذي تريد تسطيحه؟',
          choices: {
            both: 'حقول النماذج والتعليقات',
            forms: 'حقول النماذج فقط',
            comments: 'التعليقات والرسومات فقط',
          },
        },
      },
    },
  },
  variants: {},
};
