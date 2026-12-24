import type { Locale } from '../locales.ts';
import type { Question } from './types.ts';

/**
 * What every tool for the pages of one file answers the same way: upload, passwords and size. All
 * other questions belong to one tool (D-086).
 */
export const pageQuestions: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'Is my file uploaded?',
      answer:
        'No. The file is opened and changed inside your browser, in a separate part of the page that ads have no access to. Once it is open, the tool even works without an internet connection.',
    },
    {
      question: 'Can I use a file that is protected with a password?',
      answer:
        'Yes, if you know the password. The tool asks for it, and the password stays on your device. The new files need the same password to open, and are protected with AES-256 encryption. A file that opens without a password is used as it is, and the result is not protected. Limits on printing or copying are not carried over.',
    },
    {
      question: 'How large can the file be?',
      answer:
        'On a computer, up to about 200 MB and 4,000 pages works well. On a phone, stay below about 60 MB. Above 500 MB the tool declines.',
    },
  ],
  ar: [
    {
      question: 'هل يُرفع ملفي إلى الإنترنت؟',
      answer:
        'لا. يُفتح الملف ويُعدَّل داخل متصفحك، في جزء منفصل من الصفحة لا تصل إليه الإعلانات. وبعد فتحه تعمل الأداة حتى من دون اتصال بالإنترنت.',
    },
    {
      question: 'هل يمكنني استخدام ملف محمي بكلمة مرور؟',
      answer:
        'نعم، إذا كنت تعرف كلمة المرور. تطلبها الأداة منك وتبقى على جهازك. وتحتاج الملفات الناتجة إلى كلمة المرور نفسها لفتحها، وتُحمى بتشفير AES-256. أما الملف الذي يُفتح من دون كلمة مرور فيُستخدم كما هو، ولا تكون نتيجته محمية. ولا تنتقل قيود الطباعة أو النسخ.',
    },
    {
      question: 'ما الحد الأقصى لحجم الملف؟',
      answer:
        'على الكمبيوتر تعمل الأداة جيدًا حتى نحو 200 ميجابايت و4000 صفحة، وعلى الهاتف يُفضَّل ألا يتجاوز الملف 60 ميجابايت. ولا تقبل الأداة أكثر من 500 ميجابايت.',
    },
  ],
};
