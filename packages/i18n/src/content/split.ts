import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const split: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Split PDF online free - separate pages into files',
      description:
        'Split PDF pages into multiple files or into single pages: click them, type ranges or set a size. Free, without an account, and nothing is uploaded.',
      h1: 'Split a PDF',
      intro:
        'Split PDF pages into multiple files, or into individual pages. Build each file by clicking its pages, or start from every few pages, a largest file size, the chapter bookmarks, or one file per page, and change it from there. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Click the pages of the first file. Select “Add another file”, then click the pages of the next one. You can also type the pages of each file, or start with a quick choice such as every few pages.',
        'Pages that are in no file are named below the pages. Select “Put the rest in a new file” to keep them too.',
        'Select “Split the file”, then download each file, or all of them together as one ZIP file.',
      ],
      faq: [
        {
          question: 'How do I put pages in different files?',
          answer:
            'Each file has its own colour and number, shown on its pages. Clicking a page puts it in the file you are working on, and clicking it again takes it out. “Add another file” starts the next one. On a computer, Shift-click adds every page from the last one you clicked, dragging across pages adds them all, and Ctrl-click (Cmd-click on a Mac) starts a new file with that page.',
        },
        {
          question: 'Can I type the pages instead?',
          answer:
            'Yes. Every file in the list has a field for its pages, such as “1-3, 5, 8-”. Commas separate pages of the same file, “8-” goes to the end, and “last” is the last page. A page that is already in another file moves to this one, and the tool tells you.',
        },
        {
          question: 'What happens to pages I did not put in a file?',
          answer:
            'They are left out. The tool names them under the pages, and “Put the rest in a new file” puts them all in one more file.',
        },
        {
          question: 'What does splitting at bookmarks do?',
          answer:
            'A new file starts at every page that a top-level bookmark leads to, such as each chapter. Pages before the first bookmark become a file of their own. You can change the files afterwards.',
        },
        {
          question: 'How do I split a PDF into files small enough to send?',
          answer:
            'Type the largest size of a file, such as 10 MB for an email, and select “By file size”. Each file takes as many pages as fit, in their order, and is never above that size. The tool measures the real files, so this can take a few seconds for a large PDF. A page that is larger by itself gets a file of its own, and the tool tells you which. To make such pages smaller, compress the PDF first. Files you change by hand afterwards are not measured again.',
        },
        {
          question: 'Do the chapters and links still work in the new files?',
          answer:
            'Each new file keeps the bookmarks and links that lead to its own pages. Those that lead to a page in another file are left out, since they would lead nowhere. Comments and form fields go with their page.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'تقسيم ملف PDF إلى عدة ملفات مجانًا - فصل صفحات PDF',
      description:
        'قسّم ملف PDF إلى عدة ملفات أو افصل صفحاته، بالنقر عليها أو بكتابة أرقامها أو حسب الحجم. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'تقسيم ملف PDF',
      intro:
        'يمكنك تقسيم PDF (بي دي اف) إلى صفحات منفردة أو إلى أجزاء أو إلى ملفين. كوّن كل ملف بالنقر على صفحاته، أو ابدأ بالتقسيم كل بضع صفحات أو بحجم أقصى للملف أو عند الإشارات المرجعية للفصول أو بملف لكل صفحة، ثم عدّل ما تشاء. تعمل الأداة داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'انقر صفحات الملف الأول. ثم اضغط «أضف ملفًا آخر» وانقر صفحات الملف التالي. ويمكنك أيضًا كتابة صفحات كل ملف، أو البدء باختيار سريع مثل التقسيم كل بضع صفحات.',
        'تظهر أسفل الصفحات أرقام الصفحات التي لم تدخل أي ملف. اضغط «ضع الباقي في ملف جديد» للاحتفاظ بها أيضًا.',
        'اضغط «قسّم الملف»، ثم نزّل كل ملف على حدة، أو نزّلها كلها معًا في ملف ZIP واحد.',
      ],
      faq: [
        {
          question: 'كيف أضع الصفحات في ملفات مختلفة؟',
          answer:
            'لكل ملف لون ورقم يظهران على صفحاته. النقر على صفحة يضعها في الملف الذي تعمل عليه، والنقر عليها مرة أخرى يُخرجها منه. ويبدأ الزر «أضف ملفًا آخر» الملف التالي. وعلى الكمبيوتر، يضيف النقر مع Shift كل الصفحات من آخر صفحة نقرتها، ويضيف السحب فوق الصفحات كل ما يمر عليه، ويبدأ النقر مع Ctrl (أو Cmd على Mac) ملفًا جديدًا بتلك الصفحة.',
        },
        {
          question: 'هل يمكنني كتابة الصفحات بدلًا من ذلك؟',
          answer:
            'نعم. لكل ملف في القائمة حقل لصفحاته، مثل «1-3، 5، 8-». تفصل الفواصل بين صفحات الملف نفسه، و«8-» تعني حتى النهاية، و«الأخيرة» تعني الصفحة الأخيرة. ويمكنك كتابة الأرقام بالشكلين: 123 أو ١٢٣. وإذا كانت الصفحة في ملف آخر انتقلت إلى هذا الملف، وتخبرك الأداة بذلك.',
        },
        {
          question: 'ماذا يحدث للصفحات التي لم أضعها في أي ملف؟',
          answer:
            'تُستبعد. تذكرها الأداة أسفل الصفحات، ويضعها الزر «ضع الباقي في ملف جديد» كلها في ملف إضافي.',
        },
        {
          question: 'ماذا يعني التقسيم عند الإشارات المرجعية؟',
          answer:
            'يبدأ ملف جديد عند كل صفحة تؤدي إليها إشارة مرجعية رئيسية، مثل كل فصل. وتصبح الصفحات التي تسبق أول إشارة ملفًا مستقلًا. ويمكنك تعديل الملفات بعد ذلك.',
        },
        {
          question: 'كيف أقسّم ملف PDF إلى ملفات صغيرة يمكن إرسالها؟',
          answer:
            'اكتب أقصى حجم للملف، مثل 10 ميجابايت للبريد الإلكتروني، ثم اضغط «حسب حجم الملف». يأخذ كل ملف أكبر عدد من الصفحات يتسع له، بترتيبها، ولا يتجاوز هذا الحجم أبدًا. تقيس الأداة الملفات الفعلية، لذلك قد يستغرق الأمر بضع ثوانٍ مع الملفات الكبيرة. وإذا كانت صفحة واحدة أكبر من هذا الحجم وُضعت في ملف مستقل، وتخبرك الأداة برقمها. ولتصغير مثل هذه الصفحات، استخدم أداة «ضغط ملف PDF» أولًا. ولا تعيد الأداة قياس الملفات التي تعدّلها يدويًا بعد ذلك.',
        },
        {
          question: 'هل تبقى الفصول والروابط صالحة في الملفات الجديدة؟',
          answer:
            'يحتفظ كل ملف جديد بالإشارات المرجعية والروابط التي تؤدي إلى صفحاته. أما التي تؤدي إلى صفحة في ملف آخر فتُستبعد، لأنها لن تؤدي إلى شيء. وتنتقل التعليقات وحقول النماذج مع صفحاتها.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Cut a PDF into several files: click or type the pages of each one.',
    ar: 'قسّم ملف PDF إلى عدة ملفات بالنقر على صفحات كل ملف أو كتابتها.',
  },
  keywords: {
    en: [
      'divide',
      'cut',
      'separate',
      'break up',
      'several files',
      'chapters',
      'by size',
      'split pdf pages',
      'into multiple files',
      'into individual pages',
    ],
    ar: [
      'فصل',
      'تجزئة',
      'تقطيع',
      'عدة ملفات',
      'فصول',
      'حسب الحجم',
      'تقسيم pdf إلى صفحات',
      'إلى أجزاء',
      'إلى ملفين',
    ],
  },
  labels: {
    en: {
      start: 'Split the file',
      working: 'Splitting your file…',
      done: 'Your files are ready.',
      options: {},
    },
    ar: {
      start: 'قسّم الملف',
      working: 'جارٍ تقسيم ملفك…',
      done: 'ملفاتك جاهزة.',
      options: {},
    },
  },
  variants: {},
};
