import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const pdfToText: ToolContent<Locale> = {
  page: {
    en: {
      title: 'PDF to text converter free online - extract text from PDF',
      description:
        'Extract the text of a PDF to copy it or save it as a .txt file. Handles English, Arabic and both on one page. Free, and your file is never uploaded.',
      h1: 'Convert a PDF to text',
      intro:
        'Get the words out of a PDF without its layout, to quote them, search them or work on them elsewhere. Copy text from the PDF with one press, or keep it as a plain .txt file.',
      howTo: [
        'Choose a PDF file.',
        'Select “Get the text”.',
        'Look at the beginning of the text to see whether it is what you need.',
        'Copy all of it, or download the .txt file.',
      ],
      faq: [
        {
          question: 'Why does my scanned PDF give no text?',
          answer:
            'A scan is a photograph of a page. It shows letters, but there are none in the file. This tool takes out text that is there, and does not read pictures. It tells you which pages have no text.',
        },
        {
          question: 'Does it work with Arabic?',
          answer:
            'Usually, yes. Many PDF files store Arabic backwards or as shapes instead of letters. The tool works out the reading order from where the letters stand on the page, also with numbers and English words in between.',
        },
        {
          question: 'What can come out wrong?',
          answer:
            'Vowel marks in some files, headings that are half in one language and half in another, notes in the margin, and tables with merged cells. Check names, dates and amounts against the PDF before you use them.',
        },
        {
          question: 'What happens to tables and columns?',
          answer:
            'Columns of text come one after the other. In a table, each row becomes a line with tabs between its cells, so you can paste a simple one into a spreadsheet.',
        },
        {
          question: 'Does each line of the PDF stay a line?',
          answer:
            'Yes. A PDF does not say where a paragraph ends, so the tool does not guess. Lines stay as they are on the page, with an empty line between two pages.',
        },
        {
          question: 'Which programs open the .txt file?',
          answer:
            'Every text editor and word processor. The file is saved as UTF-8, which has the letters of all languages. If you see strange signs instead of Arabic, choose UTF-8 when you open it.',
        },
      ],
    },
    ar: {
      title: 'تحويل PDF إلى نص قابل للنسخ مجانًا - استخراج النص من PDF',
      description:
        'استخرج النص من ملف PDF لتنسخه أو تحفظه بصيغة txt. تقرأ الأداة العربية والإنجليزية ولو اجتمعتا في صفحة واحدة. مجانًا، ومن دون رفع الملف.',
      h1: 'تحويل PDF إلى نص',
      intro:
        'خذ الكلمات من ملف PDF من دون تنسيقه، لتقتبسها أو تبحث فيها أو تعمل عليها في برنامج آخر. يمكنك نسخ النص من PDF بضغطة واحدة، أو حفظه في ملف txt.',
      howTo: [
        'اختر ملف PDF.',
        'اضغط «استخرج النص».',
        'انظر إلى بداية النص لتعرف هل هو ما تحتاجه.',
        'انسخ النص كله، أو نزّل ملف txt.',
      ],
      faq: [
        {
          question: 'لماذا لا يخرج نص من ملفي الممسوح ضوئيًا؟',
          answer:
            'المسح الضوئي صورة للصفحة. تُظهر الصورة حروفًا، لكن الملف لا يحتوي عليها. تستخرج هذه الأداة النص الموجود ولا تقرأ الصور، وتخبرك بالصفحات التي لا نص فيها.',
        },
        {
          question: 'هل تخرج العربية بترتيب صحيح؟',
          answer:
            'نعم في العادة. تحفظ ملفات PDF كثيرة العربية معكوسة، أو تحفظ أشكال الحروف بدل الحروف. تحدد الأداة ترتيب القراءة من مواضع الحروف على الصفحة، حتى مع الأرقام والكلمات الإنجليزية بينها.',
        },
        {
          question: 'ما الذي قد يخرج خاطئًا؟',
          answer:
            'التشكيل في بعض الملفات، والعناوين التي نصفها بلغة ونصفها بأخرى، والملاحظات في الهامش، والجداول ذات الخلايا المدمجة. قارن الأسماء والتواريخ والمبالغ بملف PDF قبل استخدامها.',
        },
        {
          question: 'ماذا يحدث للجداول والأعمدة؟',
          answer:
            'تخرج أعمدة النص واحدًا بعد الآخر. ويصبح كل صف في الجدول سطرًا بين خلاياه علامات جدولة، فيمكنك لصق جدول بسيط في برنامج جداول.',
        },
        {
          question: 'هل يبقى كل سطر سطرًا؟',
          answer:
            'نعم. لا يحدد ملف PDF أين تنتهي الفقرة، ولا تخمّن الأداة ذلك. تبقى الأسطر كما هي على الصفحة، وبين كل صفحتين سطر فارغ.',
        },
        {
          question: 'أي برنامج يفتح ملف txt؟',
          answer:
            'كل محررات النصوص وبرامج الكتابة. تحفظ الأداة الملف بترميز UTF-8 الذي يشمل حروف كل اللغات. وإن ظهرت رموز غريبة بدل العربية، فاختر UTF-8 عند فتح الملف.',
        },
      ],
    },
  },
  summary: {
    en: 'Take the text out of a PDF, to copy it or save it as .txt.',
    ar: 'استخرج النص من ملف PDF لتنسخه أو تحفظه بصيغة txt.',
  },
  keywords: {
    en: ['pdf to txt', 'extract text', 'copy text from pdf', 'plain text', 'words', 'arabic'],
    ar: ['txt', 'نسخ النص من pdf', 'استخراج النص', 'نسخ الكتابة', 'كلمات'],
  },
  labels: {
    en: {
      start: 'Get the text',
      working: 'Reading your file…',
      done: 'Here is the text.',
      options: {},
    },
    ar: { start: 'استخرج النص', working: 'جارٍ قراءة ملفك…', done: 'هذا هو النص.', options: {} },
  },
  variants: {},
};
