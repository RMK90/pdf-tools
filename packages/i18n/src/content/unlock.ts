import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const unlock: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Unlock PDF free - remove the password from a PDF',
      description:
        'Unlock PDF files whose password you know: remove the password, and any limits on printing, copying and editing. Free, and nothing is uploaded.',
      h1: 'Remove the password from a PDF',
      intro:
        'Enter the password once and get a copy that opens without it. Limits on printing, copying and changes are removed as well, which unlocks the PDF for editing. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'If it asks for a password, enter it.',
        'Select “Remove the protection”.',
        'Download the file that opens freely.',
      ],
      faq: [
        {
          question: 'Can I unlock a PDF without the password?',
          answer:
            'Only a file that opens without one. Its limits on printing, copying and changes are then removed. A file that needs a password to open is only unlocked with the password you enter. The tool never guesses or cracks passwords.',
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
      title: 'فتح قفل ملف PDF مجانًا - إزالة كلمة السر من PDF',
      description:
        'أداة مجانية تتيح لك فتح قفل ملف PDF تعرف كلمة مروره، وإزالة كلمة المرور منه مع قيود الطباعة والنسخ والتعديل. من دون حساب، ولا يُرفع أي شيء.',
      h1: 'إزالة كلمة المرور من ملف PDF',
      intro:
        'اكتب كلمة السر مرة واحدة واحصل على نسخة تُفتح من دونها. وتُزال أيضًا قيود الطباعة والنسخ والتعديل. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'إذا طلب كلمة مرور، فاكتبها.',
        'اضغط «أزل الحماية».',
        'نزّل الملف الذي يُفتح بلا كلمة مرور.',
      ],
      faq: [
        {
          question: 'هل يمكنني فتح قفل ملف PDF من دون كلمة المرور؟',
          answer:
            'فقط إذا كان الملف يُفتح من دونها، فتُزال عندها قيود الطباعة والنسخ والتعديل. أما الملف الذي يحتاج إلى كلمة مرور لفتحه، فلا يُفتح إلا بالكلمة التي تكتبها. ولا تخمّن الأداة كلمات المرور ولا تكسرها أبدًا.',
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
    en: [
      'decrypt',
      'open',
      'remove password',
      'without password',
      'unprotect',
      'remove password from pdf',
      'unlock pdf for editing',
    ],
    ar: [
      'فتح',
      'فك',
      'إلغاء',
      'كلمة سر',
      'كلمة مرور',
      'فك التشفير',
      'إزالة كلمة المرور من ملف pdf',
    ],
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
