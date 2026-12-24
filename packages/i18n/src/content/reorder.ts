import type { Locale } from '../locales.ts';
import { pageQuestions } from './page-questions.ts';
import type { ToolContent } from './types.ts';

export const reorder: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Reorder PDF pages online free - rearrange and organize',
      description:
        'Reorder PDF pages by dragging them, rearrange several at once, and turn or delete pages as you go. Free, without an account, and nothing is uploaded.',
      h1: 'Reorder PDF pages',
      intro:
        'Rearrange PDF pages by dragging them into the order you want. To organise a PDF in one go, you can also turn pages and delete the ones you do not need. Everything happens in your browser, so your file never leaves your device.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Drag a page from anywhere on it to its new place: the other pages move aside to show where it will land. On a phone, hold your finger on the page until it lifts, or drag it at once by its handle.',
        'Or select a page and use “Move earlier” and “Move later”. The same buttons turn a page or delete it. To move several pages together, select them first.',
        'Each page shows its new place, and the number it had before. “Undo”, “Redo” and “Reset to original order” take back any change.',
        'Select “Save the new order”, then download the result.',
      ],
      faq: [
        {
          question: 'How do I move several pages at once?',
          answer:
            'Select them, then drag one of them: the others come along in their order. On a computer, Ctrl-click (Cmd-click on a Mac) adds a page to the selection and Shift-click adds a run of pages. On a phone, tap each page.',
        },
        {
          question: 'Can I turn or delete pages here too?',
          answer:
            'Yes. Select a page, then use “Rotate right” or “Delete”. A page marked for deletion stays visible until you save, and selecting “Keep” brings it back. At least one page has to stay.',
        },
        {
          question: 'Can I move pages with the keyboard?',
          answer:
            'Yes. Move to a page with the arrow keys, then hold Alt and press an arrow key to move the page. R turns it right and Shift+R left, Delete marks it for deletion, and Ctrl+Z undoes.',
        },
        {
          question: 'Do bookmarks still lead to the right page?',
          answer:
            'Yes. Bookmarks and links follow their page to its new place. The list of bookmarks keeps its own order, so it may no longer match the order of the pages.',
        },
        ...pageQuestions.en,
      ],
    },
    ar: {
      title: 'ترتيب صفحات PDF مجانًا أونلاين - إعادة ترتيب الصفحات',
      description:
        'رتّب صفحات PDF بسحبها إلى مكانها، وانقل عدة صفحات معًا، ودوّرها أو احذف ما لا تحتاج إليه. مجانًا ومن دون حساب، ولا يُرفع ملفك أبدًا.',
      h1: 'ترتيب صفحات PDF',
      intro:
        'لتغيير ترتيب صفحات في ملف PDF، اسحبها إلى الترتيب الذي تريده. ويمكنك أيضًا تدوير الصفحات وحذف ما لا تحتاج إليه في الخطوة نفسها. تعمل الأداة داخل متصفحك، فلا يغادر ملفك جهازك أبدًا.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اسحب الصفحة من أي مكان فيها إلى موضعها الجديد، فتتنحّى الصفحات الأخرى لتُظهر أين ستستقر. وعلى الهاتف، اضغط بإصبعك على الصفحة حتى ترتفع، أو اسحبها فورًا من مقبضها.',
        'أو حدّد صفحة واستخدم «انقل إلى موضع سابق» و«انقل إلى موضع لاحق». وتدير الأزرار نفسها الصفحة أو تحذفها. ولنقل عدة صفحات معًا، حدّدها أولًا.',
        'تُظهر كل صفحة موضعها الجديد والرقم الذي كان لها. ويتراجع «تراجع» و«إعادة» و«أعد الترتيب الأصلي» عن أي تغيير.',
        'اضغط «احفظ الترتيب الجديد»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'كيف أنقل عدة صفحات دفعة واحدة؟',
          answer:
            'حدّدها ثم اسحب إحداها، فتتبعها الأخرى بترتيبها. على الكمبيوتر، يضيف النقر مع Ctrl (أو Cmd على Mac) صفحة إلى التحديد، ويضيف النقر مع Shift سلسلة من الصفحات. وعلى الهاتف، انقر كل صفحة.',
        },
        {
          question: 'هل يمكنني تدوير الصفحات أو حذفها هنا أيضًا؟',
          answer:
            'نعم. حدّد صفحة ثم استخدم «تدوير لليمين» أو «احذف». وتبقى الصفحة المعلَّمة للحذف ظاهرة حتى تحفظ، ويعيدها الزر «أبقِها». ويجب أن تبقى صفحة واحدة على الأقل.',
        },
        {
          question: 'هل يمكنني نقل الصفحات باستخدام لوحة المفاتيح؟',
          answer:
            'نعم. انتقل إلى الصفحة بمفاتيح الأسهم، ثم اضغط مع الاستمرار على Alt واضغط سهمًا لنقل الصفحة. ويديرها R لليمين وShift+R لليسار، ويعلّمها Delete للحذف، ويتراجع Ctrl+Z عن آخر تغيير.',
        },
        {
          question: 'هل تبقى الإشارات المرجعية تؤدي إلى الصفحة الصحيحة؟',
          answer:
            'نعم. تتبع الإشارات المرجعية والروابط صفحاتها إلى موضعها الجديد. أما قائمة الإشارات فتحتفظ بترتيبها، وقد لا تطابق بعد ذلك ترتيب الصفحات.',
        },
        ...pageQuestions.ar,
      ],
    },
  },
  summary: {
    en: 'Put the pages of a PDF in a new order, and turn or delete pages.',
    ar: 'رتّب صفحات ملف PDF بترتيب جديد، وأدِر الصفحات أو احذفها.',
  },
  keywords: {
    en: [
      'arrange',
      'move',
      'sort',
      'rearrange',
      'organise',
      'organize',
      'order',
      'rearrange pdf pages',
      'organize pdf',
    ],
    ar: ['إعادة ترتيب', 'نقل', 'تنظيم', 'تغيير مكان', 'ترتيب صفحات في ملف pdf'],
  },
  labels: {
    en: {
      start: 'Save the new order',
      working: 'Putting your pages in order…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ الترتيب الجديد',
      working: 'جارٍ ترتيب صفحاتك…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
