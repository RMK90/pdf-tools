import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const compare: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Compare PDF files online free - find the differences',
      description:
        'Compare two PDFs side by side and highlight the differences in words, drawings and pages. Step through each change in a list. Both files stay with you.',
      h1: 'Compare two PDFs',
      intro:
        'See what changed between two versions of a contract, a report or a drawing. The words that differ are marked on both pages, and a list leads you from one change to the next.',
      howTo: [
        'Add the older version first, then the newer one. You can swap them in the list.',
        'Select “Compare”.',
        'Go through the changes with the arrows or in the list. Zoom in to read small print.',
        'On a phone, switch between “Before” and “After”.',
      ],
      faq: [
        {
          question: 'What counts as a difference?',
          answer:
            'A word that was changed, put in or taken out, a page that is new or gone, another page size, and anything else that looks different, such as a drawing or a stamp. A word that only moved to the next line does not count.',
        },
        {
          question: 'Can it compare scanned documents?',
          answer:
            'Only by their look. A scan is a picture of a page and has no words in it. Two scans of the same sheet always differ a little, so expect many marks that mean nothing.',
        },
        {
          question: 'What happens when a page was moved?',
          answer:
            'The tool looks for pages in the same order. A page that moved shows as taken out in one place and new in another, or as changed.',
        },
        {
          question: 'Why is so much marked although the text is the same?',
          answer:
            'Lines, tables and pictures that moved down a page look different there, even if nobody touched them. The words are compared by themselves, so look for entries in the list that quote words.',
        },
        {
          question: 'Does it work with Arabic?',
          answer:
            'Usually, yes. The words are put into reading order first, whichever way the file stores them. Vowel marks and unusual fonts can still lead to a difference that is none.',
        },
        {
          question: 'Can I rely on it for a contract?',
          answer:
            'Use it to find the places to read, not in place of reading. Text inside pictures is only seen as a picture, and notes that a program hides are not compared.',
        },
      ],
    },
    ar: {
      title: 'مقارنة بين ملفين PDF مجانًا أونلاين - إظهار الفروق',
      description:
        'قارن بين ملفين PDF جنبًا إلى جنب، وشاهد الفروق في الكلمات والرسوم والصفحات معلّمة على الصفحة وفي قائمة. مجانًا، ويبقى الملفان على جهازك.',
      h1: 'مقارنة بين ملفين PDF',
      intro:
        'اعرف ما الذي تغيّر بين نسختين من عقد أو تقرير أو رسم. تعلّم الأداة الكلمات المختلفة على الصفحتين، وتنقلك القائمة من فرق إلى الذي يليه.',
      howTo: [
        'أضف النسخة القديمة أولًا ثم الجديدة. يمكنك تبديلهما في القائمة.',
        'اضغط «قارن».',
        'انتقل بين الفروق بالأسهم أو من القائمة. كبّر العرض لقراءة الخط الصغير.',
        'على الهاتف بدّل بين «قبل» و«بعد».',
      ],
      faq: [
        {
          question: 'ما الذي تعدّه الأداة فرقًا؟',
          answer:
            'كلمة تغيّرت أو أُضيفت أو حُذفت، وصفحة جديدة أو محذوفة، ومقاس صفحة مختلف، وكل ما يختلف شكله مثل رسم أو ختم. أما الكلمة التي انتقلت إلى السطر التالي فقط فلا تُحسب.',
        },
        {
          question: 'هل تقارن الملفات الممسوحة ضوئيًا؟',
          answer:
            'تقارن شكلها فقط. المسح الضوئي صورة للصفحة ولا كلمات فيه. ويختلف مسحان للورقة نفسها قليلًا في كل مرة، فتوقّع علامات كثيرة لا معنى لها.',
        },
        {
          question: 'ماذا لو انتقلت صفحة من مكانها؟',
          answer:
            'تبحث الأداة عن الصفحات بالترتيب نفسه. لذلك تظهر الصفحة المنقولة محذوفة في مكان وجديدة في مكان آخر، أو تظهر متغيّرة.',
        },
        {
          question: 'لماذا توجد علامات كثيرة والنص لم يتغير؟',
          answer:
            'تبدو الخطوط المرسومة والجداول والصور التي نزلت في الصفحة مختلفة هناك، ولو لم يلمسها أحد. تقارن الأداة الكلمات وحدها، فابحث في القائمة عن الفروق التي تذكر كلمات.',
        },
        {
          question: 'هل تعمل مع النصوص العربية؟',
          answer:
            'نعم في العادة. ترتّب الأداة الكلمات بترتيب القراءة أولًا كيفما حفظها الملف. وقد يؤدي التشكيل أو خط غير مألوف إلى فرق غير حقيقي.',
        },
        {
          question: 'هل أعتمد عليها في مراجعة عقد؟',
          answer:
            'استخدمها لتعرف أين تقرأ، لا بدل القراءة. ترى الأداة النص داخل الصور صورة فقط، ولا تقارن الملاحظات التي يخفيها البرنامج.',
        },
      ],
    },
  },
  summary: {
    en: 'See what changed between two versions of a file.',
    ar: 'اعرف ما تغيّر بين نسختين من ملف.',
  },
  keywords: {
    en: [
      'compare two pdfs side by side',
      'highlight differences',
      'pdf diff',
      'versions',
      'changes',
    ],
    ar: ['مقارنة ملفات pdf', 'الفرق بين ملفين', 'فروق', 'نسختين', 'تغييرات'],
  },
  labels: {
    en: {
      start: 'Compare',
      working: 'Comparing your files…',
      done: 'This is what changed.',
      options: {},
    },
    ar: { start: 'قارن', working: 'جارٍ مقارنة الملفين…', done: 'هذا ما تغيّر.', options: {} },
  },
  variants: {},
};
