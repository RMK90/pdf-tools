import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const pdfToText: ToolContent<Locale> = {
  page: {
    en: {
      title: 'PDF to text converter free online - extract text from PDF',
      description:
        'Extract text from a PDF, then copy it or save it as a TXT file. Works with English and Arabic. Free, no sign-up, nothing uploaded.',
      h1: 'Convert a PDF to text',
      intro:
        'Copy text from a PDF in one click, or convert PDF to TXT. You get the words without the layout. Nothing is uploaded.',
      howTo: [
        'Click Extract text and check the beginning.',
        'Copy all of it, or download the .txt file.',
      ],
      faq: [
        {
          question: 'Why does my scanned PDF give no text?',
          answer:
            "A scan is a photo of a page: it shows letters, but the file has none. Text in images isn't read here, and you'll see which pages have no text.",
        },
        {
          question: 'Does it work with Arabic?',
          answer:
            'Usually, yes. Many PDFs store Arabic backwards or as shapes, so the reading order is worked out from where the letters stand on the page.',
        },
        {
          question: 'What happens to tables and columns?',
          answer:
            'Columns follow one another. Each table row becomes one line with tabs between cells, so simple tables can be pasted into a spreadsheet.',
        },
        { question: 'Is my file uploaded?', answer: 'No. The text is read on your device.' },
      ],
      goodToKnow: [
        'Vowel marks, side notes, mixed-language headings and merged cells can come out wrong. Check names, dates and amounts.',
        'Lines stay as they are on the page, with an empty line between pages.',
        'The file is saved as UTF-8. If you see strange characters instead of Arabic, choose UTF-8 when you open it.',
        "Images, fonts and colours aren't part of a text file. Keep the PDF for the layout.",
        'Every text editor and word processor opens the file.',
      ],
    },
    ar: {
      title: 'تحويل PDF إلى نص قابل للنسخ مجانًا - استخراج النص من PDF',
      description:
        'استخرج النص من ملف PDF لتنسخه أو تحفظه في ملف TXT. يعمل مع العربية والإنجليزية. مجانًا وبدون تسجيل، ولا يُرفع ملفك إلى الإنترنت.',
      h1: 'تحويل PDF إلى نص',
      intro:
        'تحتاج إلى نسخ النص من PDF؟ انسخه بضغطة واحدة، أو احفظه في ملف txt. تحصل على الكلمات من دون التنسيق. لا يُرفع ملفك.',
      howTo: ['اضغط «استخرج النص» وراجع بدايته.', 'انسخ النص كله، أو نزّل ملف txt.'],
      faq: [
        {
          question: 'لماذا لا يخرج نص من ملفي الممسوح ضوئيًا؟',
          answer:
            'لأن المسح صورة للصفحة: ترى حروفًا، لكن الملف خالٍ منها. لا يُقرأ هنا النص الذي في الصور، وستعرف أي الصفحات بلا نص.',
        },
        {
          question: 'هل يخرج النص العربي بترتيب صحيح؟',
          answer:
            'نعم في العادة. تحفظ ملفات كثيرة العربية معكوسة أو أشكالًا، لذلك يُستنتج ترتيب القراءة من مواضع الحروف على الصفحة.',
        },
        {
          question: 'ماذا يحدث للجداول والأعمدة؟',
          answer:
            'تأتي الأعمدة واحدًا بعد آخر. ويصبح كل صف في الجدول سطرًا تفصل بين خلاياه علامات جدولة، فيمكن لصق الجداول البسيطة في برنامج جداول.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يُقرأ النص على جهازك.' },
      ],
      goodToKnow: [
        'قد يخطئ التشكيل والحواشي الجانبية والعناوين المختلطة اللغة والخلايا المدمجة. راجع الأسماء والتواريخ والمبالغ.',
        'تبقى الأسطر كما هي على الصفحة، ويفصل سطر فارغ بين الصفحات.',
        'يُحفظ الملف بترميز UTF-8. إذا ظهرت رموز غريبة بدل العربية، فاختر UTF-8 عند فتحه.',
        'لا يحتوي الملف النصي على الصور والخطوط والألوان، فاحتفظ بملف PDF للتنسيق.',
        'يُفتح الملف في كل محررات النصوص وبرامج الكتابة.',
      ],
    },
  },
  summary: {
    en: 'Copy the text of a PDF, or save it as a TXT file.',
    ar: 'انسخ نص ملف PDF، أو احفظه في ملف txt.',
  },
  keywords: {
    en: ['pdf to txt', 'extract text', 'copy text from pdf', 'plain text', 'words', 'arabic'],
    ar: ['txt', 'نسخ النص من pdf', 'استخراج النص', 'نسخ الكتابة', 'كلمات'],
  },
  labels: {
    en: { start: 'Extract text', working: 'Extracting…', done: 'Extracted text', options: {} },
    ar: { start: 'استخرج النص', working: 'جارٍ الاستخراج…', done: 'النص المستخرج', options: {} },
  },
  variants: {},
};
