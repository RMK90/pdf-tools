import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const reorder: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Reorder PDF pages online free - rearrange and organize',
      description:
        'Reorder PDF pages by dragging them into place, and rotate or delete pages as you go. Free, no sign-up, and nothing is uploaded.',
      h1: 'Reorder PDF pages',
      intro:
        'Rearrange PDF pages by dragging them into a new order. You can organize a PDF in one go: rotate and delete pages here too. Nothing is uploaded.',
      howTo: [
        'Drag pages where you want them. On a phone, press and hold first.',
        'Rotate or delete pages if you need to.',
        'Click Save changes and download.',
      ],
      faq: [
        {
          question: 'How do I move several pages at once?',
          answer:
            'Select them, then drag one: the rest follow in order. On a computer, Shift-click selects a range and Ctrl-click (Cmd-click on a Mac) adds single pages.',
        },
        {
          question: 'Can I undo a change?',
          answer:
            'Yes. Undo and Redo go step by step, and “Reset to original order” takes you back to the start.',
        },
        {
          question: 'Can I reorder pages with the keyboard?',
          answer:
            'Yes. Go to a page with the arrow keys, then hold Alt and press an arrow key to move it. R rotates it, Delete marks it for deletion.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. The pages are rearranged on your device, and it works offline once the file is open.',
        },
      ],
      goodToKnow: [
        'Links and bookmarks still lead to the right page. The bookmark list keeps its own order.',
        'Each page shows its old number, so you can always see what moved.',
        "If the PDF needs a password, the new file keeps it. Limits on printing or copying aren't carried over.",
        'Works well up to about 200 MB and 4,000 pages on a computer, or 60 MB on a phone.',
      ],
    },
    ar: {
      title: 'ترتيب صفحات PDF مجانًا أونلاين - إعادة ترتيب الصفحات',
      description:
        'رتّب صفحات PDF بسحبها إلى مكانها الجديد، ودوّر الصفحات أو احذفها في الخطوة نفسها. مجانًا وبدون تسجيل، ولا يُرفع ملفك إلى الإنترنت.',
      h1: 'ترتيب صفحات PDF',
      intro:
        'لتغيير ترتيب صفحات في ملف PDF، اسحبها إلى المكان الذي تريده. ويمكنك هنا أيضًا تدوير الصفحات وحذفها. لا يُرفع ملفك.',
      howTo: [
        'اسحب الصفحات إلى مكانها. على الهاتف، اضغط مطولًا أولًا.',
        'دوّر الصفحات أو احذفها إن احتجت.',
        'اضغط «احفظ التغييرات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'كيف أنقل عدة صفحات معًا؟',
          answer:
            'حدّدها ثم اسحب واحدة منها، فتتبعها البقية بترتيبها. على الكمبيوتر، يحدّد النقر مع Shift مجموعة متتالية، والنقر مع Ctrl (أو Cmd على ماك) صفحات متفرقة.',
        },
        {
          question: 'هل يمكن التراجع عن تغيير؟',
          answer: 'نعم. يعمل «تراجع» و«إعادة» خطوة خطوة، ويعيدك «أعد الترتيب الأصلي» إلى البداية.',
        },
        {
          question: 'هل يمكن ترتيب الصفحات بلوحة المفاتيح؟',
          answer:
            'نعم. انتقل إلى الصفحة بالأسهم، ثم اضغط Alt مع سهم لنقلها. ويدوّرها حرف R، ويحدّدها مفتاح Delete للحذف.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer: 'لا. تُرتَّب الصفحات على جهازك، ويستمر العمل بلا إنترنت بعد فتح الملف.',
        },
      ],
      goodToKnow: [
        'تبقى الروابط والإشارات المرجعية تؤدي إلى صفحاتها الصحيحة، أما قائمة الإشارات فتحتفظ بترتيبها القديم.',
        'يظهر على كل صفحة رقمها القديم، فتعرف دائمًا ما الذي انتقل.',
        'إذا كان الملف محميًا بكلمة مرور، يبقى الملف الجديد محميًا بها. ولا تنتقل قيود الطباعة أو النسخ.',
        'يعمل جيدًا حتى نحو 200 ميجابايت و4000 صفحة على الكمبيوتر، و60 ميجابايت على الهاتف.',
      ],
    },
  },
  summary: {
    en: 'Drag pages into a new order, and rotate or delete them.',
    ar: 'اسحب الصفحات لترتيبها، ودوّرها أو احذفها.',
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
    en: { start: 'Save changes', working: 'Saving…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'احفظ التغييرات', working: 'جارٍ الحفظ…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
