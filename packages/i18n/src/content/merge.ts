import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const merge: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Merge PDF files online free - combine PDFs into one',
      description:
        'Merge PDF files and combine PDFs into one, in any order. Free, no sign-up, and nothing is uploaded: it all runs in your browser.',
      h1: 'Merge PDF files',
      intro:
        'Combine PDFs into one file, in any order. Everything runs in your browser, so nothing is uploaded.',
      howTo: [
        'Add your PDFs.',
        'Drag them into the order you want.',
        'Click Merge PDF and download.',
      ],
      faq: [
        {
          question: 'Is there a limit on files or size?',
          answer:
            'No limit on the number of files. Size depends on your device: about 200 MB in total on a computer, 60 MB on a phone.',
        },
        {
          question: 'Are my files uploaded?',
          answer:
            "No. They're merged on your device, and it even works offline once the page has loaded.",
        },
        {
          question: 'Can I merge password-protected PDFs?',
          answer: 'Yes, if you know the password. The merged file comes out without one.',
        },
        {
          question: 'Do bookmarks, links and form fields survive?',
          answer:
            "Yes, along with comments and page sizes. Digital signatures don't, so sign again after merging.",
        },
      ],
      goodToKnow: [
        "Attachments and document properties (title, author) aren't carried over.",
        'If two files have a form field with the same name, the second is renamed so both keep their values.',
        'A file that opens without a password is merged as it is, even if printing or copying was limited.',
        'Need only some pages of a file? Extract them first, then merge.',
        "Files above 500 MB in total can't be added.",
      ],
    },
    ar: {
      title: 'دمج ملفات PDF في ملف واحد مجانًا - دمج PDF أونلاين',
      description:
        'ادمج ملفات PDF في ملف واحد بالترتيب الذي تريده، بلا حد لعدد الملفات. مجانًا وبدون تسجيل، ولا يُرفع أي ملف: كل شيء يجري داخل متصفحك.',
      h1: 'دمج ملفات PDF',
      intro:
        'ادمج عدة ملفات PDF في ملف واحد بالترتيب الذي تريده. كل شيء يجري داخل متصفحك، ولا يُرفع أي ملف.',
      howTo: ['أضف ملفات PDF.', 'اسحبها لترتيبها.', 'اضغط «ادمج الملفات» ثم نزّل الملف.'],
      faq: [
        {
          question: 'هل يوجد حد لعدد الملفات أو حجمها؟',
          answer:
            'لا حد لعدد الملفات. أما الحجم فيحدده جهازك: نحو 200 ميجابايت في المجموع على الكمبيوتر، و60 ميجابايت على الهاتف.',
        },
        {
          question: 'هل يمكن دمج ملفات PDF بدون إنترنت؟',
          answer:
            'نعم. يجري الدمج على جهازك ولا يُرفع أي ملف، فتعمل الأداة حتى بعد قطع الاتصال ما دامت الصفحة مفتوحة.',
        },
        {
          question: 'هل يمكن دمج ملفات محمية بكلمة مرور؟',
          answer: 'نعم، إذا كنت تعرف كلمة المرور. ويخرج الملف المدمج بلا كلمة مرور.',
        },
        {
          question: 'هل تبقى الإشارات المرجعية والروابط وحقول النماذج؟',
          answer:
            'نعم، ومعها التعليقات ومقاسات الصفحات. أما التوقيعات الرقمية فتفقد صلاحيتها، فوقّع من جديد بعد الدمج.',
        },
      ],
      goodToKnow: [
        'لا تنتقل المرفقات ولا خصائص الملف مثل العنوان والمؤلف.',
        'إذا تكرر اسم حقل في ملفين، يُعاد تسمية الثاني ليحتفظ كل حقل بقيمته.',
        'الملف الذي يُفتح بلا كلمة مرور يُدمج كما هو، حتى لو كانت الطباعة أو النسخ مقيدة فيه.',
        'تحتاج إلى بعض صفحات ملف فقط؟ استخرجها أولًا، ثم ادمجها.',
        'لا يمكن إضافة ملفات يتجاوز مجموعها 500 ميجابايت.',
      ],
    },
  },
  summary: { en: 'Combine several PDFs into one file.', ar: 'اجمع عدة ملفات PDF في ملف واحد.' },
  keywords: {
    en: [
      'combine',
      'join',
      'put together',
      'unite',
      'append',
      'one file',
      'combine pdf',
      'merge pdfs into one',
    ],
    ar: ['جمع', 'ضم', 'توحيد', 'تجميع', 'ملف واحد', 'دمج pdf', 'دمج ملفات pdf بدون إنترنت'],
  },
  labels: {
    en: { start: 'Merge PDF', working: 'Merging…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'ادمج الملفات', working: 'جارٍ الدمج…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
