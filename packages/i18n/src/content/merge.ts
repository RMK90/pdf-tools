import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const merge: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Merge PDF files online free - combine PDFs into one',
      description:
        'Merge PDF files in your browser and combine PDFs into one, in the order you choose. Free, without an account, and your files are never uploaded.',
      h1: 'Merge PDF files',
      intro:
        'Combine PDF documents, or merge many PDFs into one, in the order you choose. The work happens in your browser, so your files never leave your device.',
      howTo: [
        'Choose your PDF files, or drop them on the tool.',
        'Drag the files into the order you want, or use the arrow buttons.',
        'Select “Merge files”, then download the result.',
      ],
      faq: [
        {
          question: 'Are my files uploaded?',
          answer:
            'No. The files are opened and merged inside your browser. Once your files are open, the tool even works without an internet connection.',
        },
        {
          question: 'Can I merge PDF files without an internet connection?',
          answer:
            'Yes, once the page is open and your files are in the list. Try it yourself: open the tool, choose your files, then disconnect from the internet. The tool keeps working.',
        },
        {
          question: 'Can ads read my file?',
          answer:
            'No, ads cannot read your file. The tool runs in a separate part of the page that ads have no access to.',
        },
        {
          question: 'What is kept when files are merged?',
          answer:
            'Pages keep their size and rotation. Bookmarks, links, comments, form fields and page labels are kept too. If two files have a form field with the same name, the later one is renamed so that both keep their content.',
        },
        {
          question: 'What is not kept?',
          answer:
            'Titles, authors and other details about the original files, files attached to a document, and the validity of digital signatures. A signature vouches for the original file, so sign again after merging.',
        },
        {
          question: 'Can I merge files that are protected with a password?',
          answer:
            'Yes, if you know the password. The tool asks for it, and the password stays on your device. A file that opens without a password is merged as it is. The merged file is not protected, and limits on printing or copying are not carried over.',
        },
        {
          question: 'How large can the files be?',
          answer:
            'On a computer, up to about 200 MB in total works well. On a phone, stay below about 60 MB. Above 500 MB in total the tool declines.',
        },
      ],
    },
    ar: {
      title: 'دمج ملفات PDF في ملف واحد مجانًا - دمج PDF أونلاين',
      description:
        'ادمج ملفات PDF في ملف واحد بالترتيب الذي تختاره، مجانًا ومن دون حساب. يعمل دمج PDF داخل متصفحك، فلا تُرفع ملفاتك إلى أي خادم أبدًا.',
      h1: 'دمج ملفات PDF',
      intro:
        'اجمع ملفَّي PDF (بي دي اف) أو أكثر في ملف واحد بالترتيب الذي تختاره. يعمل دمج PDF داخل متصفحك، فلا تغادر ملفاتك جهازك أبدًا.',
      howTo: [
        'اختر ملفات PDF، أو أفلِتها فوق الأداة.',
        'اسحب الملفات إلى الترتيب الذي تريده، أو استخدم أزرار الأسهم.',
        'اضغط «ادمج الملفات»، ثم نزّل النتيجة.',
      ],
      faq: [
        {
          question: 'هل تُرفع ملفاتي إلى الإنترنت؟',
          answer:
            'لا. تُفتح الملفات وتُدمج داخل متصفحك. وبعد فتح ملفاتك تعمل الأداة حتى من دون اتصال بالإنترنت.',
        },
        {
          question: 'هل يمكنني دمج ملفات PDF بدون إنترنت؟',
          answer:
            'نعم، بعد فتح الصفحة واختيار ملفاتك. جرّب بنفسك: افتح الأداة، واختر ملفاتك، ثم اقطع الاتصال بالإنترنت. ستواصل الأداة عملها.',
        },
        {
          question: 'هل تستطيع الإعلانات قراءة ملفي؟',
          answer:
            'لا، لا تستطيع الإعلانات قراءة ملفك. تعمل الأداة في جزء منفصل من الصفحة لا تصل إليه الإعلانات.',
        },
        {
          question: 'ما الذي يبقى بعد دمج الملفات؟',
          answer:
            'تحتفظ الصفحات بمقاسها واتجاهها، وتبقى الإشارات المرجعية والروابط والتعليقات وحقول النماذج وتسميات الصفحات. وإذا احتوى ملفان على حقل نموذج بالاسم نفسه، تُعاد تسمية الحقل اللاحق ليحتفظ كل منهما بمحتواه.',
        },
        {
          question: 'ما الذي لا يبقى؟',
          answer:
            'لا يبقى العنوان واسم المؤلف وسائر بيانات الملفات الأصلية، ولا الملفات المرفقة بالمستند، ولا صلاحية التوقيعات الرقمية. فالتوقيع يخص الملف الأصلي، لذا وقّع من جديد بعد الدمج.',
        },
        {
          question: 'هل يمكنني دمج ملفات محمية بكلمة مرور؟',
          answer:
            'نعم، إذا كنت تعرف كلمة المرور. تطلبها الأداة منك وتبقى على جهازك. أما الملف الذي يُفتح من دون كلمة مرور فيُدمج كما هو. ولا يكون الملف المدموج محميًا، ولا تنتقل إليه قيود الطباعة أو النسخ.',
        },
        {
          question: 'ما الحد الأقصى لحجم الملفات؟',
          answer:
            'على الكمبيوتر تعمل الأداة جيدًا حتى نحو 200 ميجابايت في المجموع، وعلى الهاتف يُفضَّل ألا تتجاوز 60 ميجابايت. ولا تقبل الأداة أكثر من 500 ميجابايت في المجموع.',
        },
      ],
    },
  },
  summary: {
    en: 'Combine several PDF files into one, in the order you choose.',
    ar: 'اجمع عدة ملفات PDF في ملف واحد بالترتيب الذي تختاره.',
  },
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
    en: {
      start: 'Merge files',
      working: 'Merging your files…',
      done: 'Your merged file is ready.',
      options: {},
    },
    ar: {
      start: 'ادمج الملفات',
      working: 'جارٍ دمج ملفاتك…',
      done: 'ملفك المدموج جاهز.',
      options: {},
    },
  },
  variants: {},
};
