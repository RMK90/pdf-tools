import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const unlock: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Unlock PDF free - remove the password from a PDF',
      description:
        'Unlock a PDF whose password you know, and remove limits on printing, copying and editing. Free, no sign-up, and nothing is uploaded.',
      h1: 'Remove the password from a PDF',
      intro:
        'Remove the password from a PDF and get a copy that opens without one. This also unlocks the PDF for editing, printing and copying. Nothing is uploaded.',
      howTo: ['Enter the password, if the file asks for one.', 'Click Unlock PDF and download.'],
      faq: [
        {
          question: 'Can I unlock a PDF without the password?',
          answer:
            'Only if it opens without one: then the limits on printing, copying and editing are removed. Passwords are never guessed or cracked here.',
        },
        {
          question: "My PDF opens, but I can't print or copy. Will this help?",
          answer:
            "Yes. The file has limits but no opening password, so there's nothing to enter. Your copy has no limits.",
        },
        {
          question: 'Am I allowed to unlock a PDF?',
          answer:
            "Yes, if it's yours or you have permission. The law, and any agreement about the document, still apply.",
        },
        {
          question: 'Is my file or password uploaded?',
          answer: 'No. The file is unlocked on your device, and the password never leaves it.',
        },
      ],
      goodToKnow: [
        'Pages, text, bookmarks, links, comments and form fields stay as they are.',
        'A digital signature is no longer valid in the unlocked copy.',
        'If the file had no password and no limits, you get it back unchanged.',
        'Your original stays protected.',
        "Forgot the password? Ask whoever sent you the file. It can't be worked out from the PDF.",
      ],
    },
    ar: {
      title: 'فتح قفل ملف PDF مجانًا - إزالة كلمة السر من PDF',
      description:
        'افتح قفل ملف PDF تعرف كلمة سره، وأزل قيود الطباعة والنسخ والتعديل. مجانًا وبدون تسجيل، ولا يُرفع الملف ولا كلمة السر أبدًا.',
      h1: 'إزالة كلمة المرور من ملف PDF',
      intro:
        'أزل كلمة السر من ملف PDF واحصل على نسخة تُفتح من دونها. وتشمل إزالة كلمة المرور من ملف PDF رفع قيود الطباعة والنسخ والتعديل. لا يُرفع ملفك.',
      howTo: ['اكتب كلمة المرور إذا طُلبت منك.', 'اضغط «افتح القفل» ثم نزّل الملف.'],
      faq: [
        {
          question: 'هل يمكن فتح قفل الملف من دون كلمة المرور؟',
          answer:
            'فقط إذا كان يُفتح من دونها، فتُزال عندها قيود الطباعة والنسخ والتعديل. لا تخمين هنا لكلمات المرور ولا كسر لها.',
        },
        {
          question: 'يُفتح ملفي لكني لا أستطيع طباعته أو النسخ منه. هل ينفع هذا؟',
          answer:
            'نعم. عليه قيود وليست له كلمة مرور للفتح، فلا تحتاج إلى كتابة شيء. ونسختك تخرج بلا قيود.',
        },
        {
          question: 'هل يحق لي فتح قفل الملف؟',
          answer: 'نعم، إذا كان ملفك أو كان لديك إذن. ويبقى القانون وأي اتفاق بشأن المستند ساريين.',
        },
        {
          question: 'هل يُرفع ملفي أو كلمة المرور؟',
          answer: 'لا. يُفتح القفل على جهازك، ولا تغادره كلمة المرور.',
        },
      ],
      goodToKnow: [
        'تبقى الصفحات والنصوص والإشارات المرجعية والروابط والتعليقات وحقول النماذج كما هي.',
        'لا يبقى التوقيع الرقمي صالحًا في النسخة المفتوحة.',
        'إذا لم تكن على الملف كلمة مرور ولا قيود، يعود إليك كما هو.',
        'يبقى ملفك الأصلي محميًا.',
        'نسيت كلمة المرور؟ اطلبها ممن أرسل الملف، فلا يمكن معرفتها من ملف PDF نفسه.',
      ],
    },
  },
  summary: {
    en: 'Remove a password you know, and limits on printing.',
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
    en: { start: 'Unlock PDF', working: 'Unlocking…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'افتح القفل', working: 'جارٍ فتح القفل…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
