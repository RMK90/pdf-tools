import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const unlock: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Remove the password from a PDF online for free',
      description:
        'Know the password of a PDF, and tired of typing it? Remove it, along with limits on printing and copying. Free, without an account. Nothing is uploaded.',
      h1: 'Remove the password from a PDF',
      intro:
        'Enter the password once and get a copy that opens without it. Limits on printing, copying and changes are removed as well. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'If it asks for a password, enter it.',
        'Select “Remove the protection”.',
        'Download the file that opens freely.',
      ],
      faq: [
        {
          question: 'Can this tool open a file whose password I do not know?',
          answer:
            'No. It does not guess or crack passwords. A file that needs a password to open is only unlocked with the password you enter.',
        },
        {
          question: 'My file opens, but I cannot print or copy. Does this help?',
          answer:
            'Yes. Such a file has limits but no password for opening, so you do not have to enter anything. The copy you get has no limits.',
        },
        {
          question: 'Am I allowed to do this?',
          answer:
            'Remove protection only from files that are yours, or where you have permission. The law and any agreement about the document still apply.',
        },
        {
          question: 'Does anything else change?',
          answer:
            'No. Pages, text, bookmarks, links, comments and form fields stay as they are. A certificate-based signature, however, is no longer valid in the new file.',
        },
        {
          question: 'Is my file or my password uploaded?',
          answer:
            'No. The file is unlocked in your browser, on your device. Neither the file nor the password is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'إزالة كلمة المرور من ملف PDF أونلاين مجانًا',
      description:
        'تعرف كلمة مرور ملف PDF ولا تريد كتابتها كل مرة؟ أزلها مع قيود الطباعة والنسخ. مجانًا ومن دون حساب، ولا يُرفع أي شيء.',
      h1: 'إزالة كلمة المرور من ملف PDF',
      intro:
        'اكتب كلمة المرور مرة واحدة واحصل على نسخة تُفتح من دونها. وتُزال أيضًا قيود الطباعة والنسخ والتعديل. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'إذا طلب كلمة مرور، فاكتبها.',
        'اضغط «أزل الحماية».',
        'نزّل الملف الذي يُفتح بلا كلمة مرور.',
      ],
      faq: [
        {
          question: 'هل تفتح هذه الأداة ملفًا لا أعرف كلمة مروره؟',
          answer:
            'لا. لا تخمّن الأداة كلمات المرور ولا تكسرها. والملف الذي يحتاج إلى كلمة مرور لا يُفتح إلا بالكلمة التي تكتبها.',
        },
        {
          question: 'يُفتح ملفي لكن لا يمكنني طباعته أو النسخ منه. هل تفيدني الأداة؟',
          answer:
            'نعم. على مثل هذا الملف قيود، لكنه لا يحتاج إلى كلمة مرور لفتحه، فلا حاجة إلى كتابة شيء. والنسخة التي تحصل عليها بلا قيود.',
        },
        {
          question: 'هل يحق لي ذلك؟',
          answer:
            'أزل الحماية من الملفات التي تملكها أو لديك إذن بشأنها فقط. ويبقى القانون وأي اتفاق يخص المستند ساريًا.',
        },
        {
          question: 'هل يتغيّر شيء آخر؟',
          answer:
            'لا. تبقى الصفحات والنصوص والإشارات المرجعية والروابط والتعليقات وحقول النماذج كما هي. لكن التوقيع المعتمد على شهادة لا يبقى صالحًا في الملف الجديد.',
        },
        {
          question: 'هل يُرفع ملفي أو كلمة مروري؟',
          answer:
            'لا. تُزال الحماية داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا كلمة المرور إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Remove a password you know, and limits on printing and copying.',
    ar: 'أزل كلمة مرور تعرفها، وقيود الطباعة والنسخ.',
  },
  keywords: {
    en: ['decrypt', 'open', 'remove password', 'without password', 'unprotect'],
    ar: ['فتح', 'فك', 'إلغاء', 'كلمة سر', 'كلمة مرور', 'فك التشفير'],
  },
  labels: {
    en: {
      start: 'Remove the protection',
      working: 'Removing the protection…',
      done: 'Your file is ready.',
      options: {},
    },
    ar: {
      start: 'أزل الحماية',
      working: 'جارٍ إزالة الحماية…',
      done: 'ملفك جاهز.',
      options: {},
    },
  },
  variants: {},
};
