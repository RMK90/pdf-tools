import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const repair: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Repair PDF online free - fix a corrupted or damaged PDF',
      description:
        'Repair a PDF that is damaged or will not open, and see which pages came back and which did not. This PDF repair tool is free and uploads nothing.',
      h1: 'Repair a PDF',
      intro:
        'When a PDF won’t open, part of it is often still there. This PDF repair tool looks for the pages, puts them into a new file and tells you exactly what is missing. It works in your browser, on your device.',
      howTo: [
        'Choose the damaged PDF file, or drop it on the tool.',
        'Select “Repair the file”.',
        'Read which pages came back, and whether any of them is empty.',
        'Download the new file. Keep the damaged one until you have looked through the result.',
      ],
      faq: [
        {
          question: 'Which damage can be fixed?',
          answer:
            'Damage to the structure of the file: a broken or missing table of contents that programs read first, a lost beginning, wrong lengths, or extra data in front. To fix a corrupted PDF of this kind, the tool finds the pages in the file itself and writes that structure again.',
        },
        {
          question: 'Why did nothing come back from my download?',
          answer:
            'Many PDF files keep the list of their pages at the very end. If a download stopped early, that part never arrived, and no program can work it out. Download the file again, or ask the sender for it once more.',
        },
        {
          question: 'Why are some pages empty?',
          answer:
            'The file still names those pages, but what was on them is gone. The tool gives the numbers of such pages, so that you know what to ask for. It also names pages with a picture that cannot be read.',
        },
        {
          question: 'Can the tool miss some damage?',
          answer:
            'Yes. It checks that every page can be read, that it shows something, and that its pictures are complete. It cannot tell that a word or a line is missing, or that a picture has wrong colours. Look through the pages before you rely on the new file.',
        },
        {
          question: 'My PDF won’t open. Is it always damaged?',
          answer:
            'No. It may need a password, or be another kind of file with the ending .pdf. The tool tells you which. If it finds no damage, it changes nothing: try another program to open the file.',
        },
        {
          question: 'What if the damaged file has a password?',
          answer:
            'The tool asks for it, and the repaired file needs the same one. If the part that holds the encryption is lost, the pages cannot be read any more, even with the right password.',
        },
        {
          question: 'Does the damaged file leave my device?',
          answer:
            'No. It is read and repaired in your browser. Your original file is not changed either: you get a new one.',
        },
      ],
    },
    ar: {
      title: 'إصلاح ملف PDF تالف مجانًا أونلاين - ملف PDF لا يفتح',
      description:
        'أصلح ملف PDF تالفًا أو معطوبًا لا يفتح، واعرف أي صفحات عادت وأيها لم تعد. تعمل الأداة مجانًا ومن دون حساب، ولا يُرفع ملفك إلى الإنترنت أبدًا.',
      h1: 'إصلاح ملف PDF',
      intro:
        'عندما يكون ملف PDF معطوبًا ولا يفتح، يبقى جزء منه موجودًا في الغالب. تبحث الأداة عن الصفحات وتضعها في ملف جديد، وتخبرك بما ينقص بالتحديد. وتعمل داخل متصفحك وعلى جهازك.',
      howTo: [
        'اختر ملف PDF التالف، أو أفلِته فوق الأداة.',
        'اضغط «أصلح الملف».',
        'اقرأ أي صفحات عادت، وهل بينها صفحات فارغة.',
        'نزّل الملف الجديد. واحتفظ بالملف التالف حتى تراجع النتيجة.',
      ],
      faq: [
        {
          question: 'ما الأعطال التي يمكن إصلاحها؟',
          answer:
            'الأعطال في بنية الملف: فهرس داخلي مكسور أو مفقود تقرؤه البرامج أولًا، أو بداية ضائعة، أو أطوال خاطئة، أو بيانات زائدة في أوله. تجد الأداة الصفحات في الملف نفسه، ثم تكتب هذه البنية من جديد.',
        },
        {
          question: 'لماذا لم يعد شيء من الملف الذي نزّلته؟',
          answer:
            'تحفظ ملفات PDF كثيرة قائمة صفحاتها في آخر الملف. فإذا توقف التنزيل مبكرًا، لم يصل هذا الجزء، ولا يستطيع أي برنامج أن يستنتجه. نزّل الملف مرة أخرى، أو اطلبه من مرسله من جديد.',
        },
        {
          question: 'لماذا بعض الصفحات فارغة؟',
          answer:
            'ما زال الملف يذكر هذه الصفحات، لكن محتواها ضاع. تعطيك الأداة أرقامها لتعرف ما الذي تطلبه. وتذكر أيضًا الصفحات التي فيها صورة لا يمكن قراءتها.',
        },
        {
          question: 'هل يمكن أن تفوت الأداةَ بعضُ الأعطال؟',
          answer:
            'نعم. تتحقق الأداة من أن كل صفحة تُقرأ وتُظهر شيئًا وأن صورها كاملة. لكنها لا تعرف أن كلمة أو سطرًا ناقص، ولا أن ألوان صورة خاطئة. راجع الصفحات قبل أن تعتمد على الملف الجديد.',
        },
        {
          question: 'ملف PDF لا يفتح عندي. هل هو تالف دائمًا؟',
          answer:
            'لا. قد يحتاج إلى كلمة مرور، أو يكون ملفًا من نوع آخر ينتهي اسمه بـ ‎.pdf. تخبرك الأداة بذلك. وإذا لم تجد عطلًا فلا تغيّر شيئًا: جرّب عندها فتح الملف ببرنامج آخر.',
        },
        {
          question: 'ماذا لو كان الملف التالف محميًا بكلمة مرور؟',
          answer:
            'تطلب الأداة كلمة المرور، ويحتاج الملف بعد إصلاحه إلى الكلمة نفسها. أما إذا ضاع الجزء الخاص بالتشفير، فلا يمكن قراءة الصفحات بعد ذلك حتى بكلمة المرور الصحيحة.',
        },
        {
          question: 'هل يغادر الملف التالف جهازي؟',
          answer:
            'لا. تقرأ الأداة الملف وتصلحه داخل متصفحك. ولا يتغير ملفك الأصلي أيضًا، بل تحصل على ملف جديد.',
        },
      ],
    },
  },
  summary: {
    en: 'Bring back the pages of a damaged file, and see what is missing.',
    ar: 'أعد صفحات ملف تالف، واعرف ما ينقص منه.',
  },
  keywords: {
    en: [
      'fix',
      'corrupt',
      'corrupted',
      'damaged',
      'broken',
      'pdf repair tool',
      'fix corrupted pdf',
      "pdf won't open",
    ],
    ar: ['تالف', 'معطوب', 'لا يفتح', 'تصليح', 'خراب', 'فتح ملف pdf تالف', 'ملف pdf لا يفتح'],
  },
  labels: {
    en: {
      start: 'Repair the file',
      working: 'Looking for the pages…',
      done: 'The file was examined.',
      options: {},
    },
    ar: {
      start: 'أصلح الملف',
      working: 'جارٍ البحث عن الصفحات…',
      done: 'انتهى فحص الملف.',
      options: {},
    },
  },
  variants: {},
};
