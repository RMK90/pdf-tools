import type { Locale } from '../locales.ts';
import type { Question } from './types.ts';

/** What both compression tools answer the same way. All other questions belong to one of them (D-086). */
export const compressQuestions: Readonly<Record<Locale, readonly Question[]>> = {
  en: [
    {
      question: 'Is my file uploaded?',
      answer:
        'No. The file is made smaller in your browser, on your device. It is never sent to a server.',
    },
  ],
  ar: [
    {
      question: 'هل يُرفع ملفي؟',
      answer: 'لا. يُصغَّر الملف داخل متصفحك وعلى جهازك، ولا يُرسل إلى أي خادم أبدًا.',
    },
  ],
};
