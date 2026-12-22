import type { Locale } from '../locales.ts';
import type { Question } from './types.ts';

/** What both compression tools are asked, see docs/tools/compress.md. */
export const compressQuestions: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'What is made smaller?',
      answer:
        'Mostly the pictures: photographs and scans are brought down to the resolution they need on the page and saved as JPEG. The rest of the file is packed more tightly, and unused parts and page thumbnails are removed.',
    },
    {
      question: 'What stays as it was?',
      answer:
        'Text stays text, so you can still select, search and copy it. Bookmarks, links, comments, form fields and attachments are kept, and so are black and white scans, transparent parts and colour profiles. A file that needs a password to open needs the same password afterwards, with AES-256 encryption. Limits on printing or copying are not carried over.',
    },
    {
      question: 'Can the file get larger?',
      answer:
        'No. If the result would not be smaller, you get your file back unchanged, and the tool tells you so. That happens with files that are already well compressed, or that hold mostly text.',
    },
    {
      question: 'Why is a size sometimes out of reach?',
      answer:
        'Text, fonts and drawings cannot be made smaller without losing them, and pictures can only lose so much before they are unreadable. When even the smallest version is above your target, you get that version and its size.',
    },
    {
      question: 'What does turning pages into pictures lose?',
      answer:
        'It is offered only when a target is out of reach, and only if you choose it. Each page becomes one picture, so text can no longer be selected, searched or read aloud, and links, bookmarks, comments and form fields are gone. Keep your original.',
    },
    {
      question: 'Is my file uploaded?',
      answer:
        'No. The file is made smaller in your browser, on your device. It is never sent to a server.',
    },
  ],
  ar: [
    {
      question: 'ما الذي يُصغَّر؟',
      answer:
        'الصور في الأساس: تُخفَّض دقة الصور الفوتوغرافية والممسوحة إلى ما تحتاجه على الصفحة وتُحفظ بصيغة JPEG. ويُضغط باقي الملف بإحكام أكبر، وتُحذف الأجزاء غير المستخدمة والصور المصغّرة للصفحات.',
    },
    {
      question: 'ما الذي يبقى كما هو؟',
      answer:
        'يبقى النص نصًا، فيمكنك تحديده والبحث فيه ونسخه. وتبقى الإشارات المرجعية والروابط والتعليقات وحقول النماذج والمرفقات، وكذلك المسح بالأبيض والأسود والأجزاء الشفافة وملفات تعريف الألوان. والملف الذي يحتاج إلى كلمة مرور لفتحه يحتاج إلى كلمة المرور نفسها بعد الضغط، بتشفير AES-256. ولا تنتقل قيود الطباعة أو النسخ.',
    },
    {
      question: 'هل يمكن أن يكبر الملف؟',
      answer:
        'لا. إذا لم تكن النتيجة أصغر، يعود إليك ملفك كما هو وتخبرك الأداة بذلك. ويحدث هذا مع الملفات المضغوطة جيدًا من قبل، أو التي يغلب عليها النص.',
    },
    {
      question: 'لماذا يتعذّر الوصول إلى حجم معيّن أحيانًا؟',
      answer:
        'لا يمكن تصغير النصوص والخطوط والرسوم دون فقدانها، ولا يمكن تصغير الصور إلا إلى حدّ تبقى معه مقروءة. فإذا كانت أصغر نسخة ممكنة أكبر من الحجم المطلوب، تحصل على تلك النسخة مع حجمها.',
    },
    {
      question: 'ماذا أفقد عند تحويل الصفحات إلى صور؟',
      answer:
        'لا يُعرض هذا الخيار إلا عندما يتعذّر الوصول إلى الحجم المطلوب، ولا يُطبَّق إلا إذا اخترته. تصبح كل صفحة صورة واحدة، فلا يعود النص قابلًا للتحديد أو البحث أو القراءة بصوت عالٍ، وتختفي الروابط والإشارات المرجعية والتعليقات وحقول النماذج. احتفظ بملفك الأصلي.',
    },
    {
      question: 'هل يُرفع ملفي؟',
      answer: 'لا. يُصغَّر الملف داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.',
    },
  ],
};
