import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const redact: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Redact PDF online free - black out text permanently',
      description:
        "Black out text, names and images in a PDF for good. What's under a box is removed from the file, not just covered. Nothing is uploaded.",
      h1: 'Redact a PDF',
      intro:
        'Remove text from a PDF for good, and images too. Draw boxes over what nobody should read. Everything under them is deleted, not just hidden, and the result is checked before you get it.',
      howTo: [
        'Draw a box over everything that should go, a little wider than the words.',
        'Click Redact PDF, then check each page and the list of repeated words.',
        'Download, and keep the original somewhere private.',
      ],
      faq: [
        {
          question: 'Is the text really gone?',
          answer:
            "Yes. To hide text in a PDF, many programs only draw a box over it. Here it's removed, and if anything is left under a box, you get no file.",
        },
        {
          question: 'Is the same name removed on other pages too?',
          answer:
            "Only what you mark. Afterwards, you see where else the same words appear and can mark them too. Images can't be searched, and other spellings aren't found.",
        },
        {
          question: 'Can someone guess what was there?',
          answer:
            'Sometimes. The length of a box hints at the length of a word. Draw boxes wider than the words, or over the whole line.',
        },
        {
          question: 'Does it work on scans?',
          answer:
            'Yes. That part of the image is wiped, along with any searchable text under the box. Look for repeats on other pages yourself.',
        },
        { question: 'Is my file uploaded?', answer: "No. It's redacted on your device." },
      ],
      goodToKnow: [
        'Bookmarks, attachments, scripts, properties and screen reader tags are always removed from the whole file, since words can hide there. That makes it less accessible.',
        'Digital signatures are removed. A form field that a box touches goes completely, wherever its value appears.',
        'To check a blackout PDF yourself, try to select or copy the text under a box. Nothing should be there.',
        "If something can't be removed safely, you get no file. Convert the pages to images, make a PDF of them and redact that.",
      ],
    },
    ar: {
      title: 'حذف نص من ملف PDF نهائيًا مجانًا - طمس وإخفاء النص',
      description:
        'اطمس النصوص والأسماء والصور في ملف PDF نهائيًا. ما تحت المستطيل يُحذف من الملف ولا يُغطّى فقط. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
      h1: 'حذف نص من ملف PDF نهائيًا',
      intro:
        'ارسم مستطيلات فوق ما لا تريد أن يقرأه أحد. مسح الكتابة من PDF هنا حذف فعلي للنص والصور لا إخفاء، ويُفحص الملف قبل أن تحصل عليه.',
      howTo: [
        'ارسم مستطيلًا فوق كل ما تريد حذفه، أعرض قليلًا من الكلمات.',
        'اضغط «اطمس النص»، ثم راجع كل صفحة وقائمة الكلمات المتكررة.',
        'نزّل الملف، واحفظ الأصل في مكان خاص.',
      ],
      faq: [
        {
          question: 'هل يُحذف النص فعلًا؟',
          answer:
            'نعم. ترسم برامج كثيرة مستطيلًا فوق النص فقط، أما هنا فيُحذف. وإذا بقي شيء تحت مستطيل، فلن تحصل على ملف.',
        },
        {
          question: 'هل يُحذف الاسم نفسه من الصفحات الأخرى؟',
          answer:
            'يُحذف ما تحدده فقط. بعدها ترى أين بقيت الكلمات نفسها وتستطيع تحديدها أيضًا. لا يشمل البحث الصور ولا الاسم إذا كُتب بشكل آخر.',
        },
        {
          question: 'هل يمكن تخمين ما كان مكتوبًا؟',
          answer:
            'أحيانًا، لأن طول المستطيل يدل على طول الكلمة. ارسمه أعرض من الكلمات أو فوق السطر كله.',
        },
        {
          question: 'هل يعمل مع الملفات الممسوحة ضوئيًا؟',
          answer:
            'نعم. يُمسح ذلك الجزء من الصورة، ومعه أي نص قابل للبحث تحت المستطيل. وابحث بنفسك عن التكرار في الصفحات الأخرى.',
        },
        { question: 'هل يُرفع ملفي؟', answer: 'لا. يجري الطمس على جهازك.' },
      ],
      goodToKnow: [
        'تُحذف دائمًا من الملف كله الإشارات المرجعية والمرفقات والبرامج النصية والخصائص ووسوم قارئ الشاشة، فقد تختبئ فيها كلمات. ويصعب بذلك استخدامه مع قارئ الشاشة.',
        'يُحذف التوقيع الرقمي. ويُحذف حقل النموذج الذي يلمسه مستطيل كاملًا، حيثما ظهرت قيمته.',
        'إذا تعذّر حذف شيء بأمان، فلن تحصل على ملف. حوّل الصفحات إلى صور، وأنشئ منها ملف PDF ثم اطمسه.',
        'للتحقق بنفسك، حاول تحديد النص تحت مستطيل أو نسخه. ينبغي ألا تجد شيئًا.',
      ],
    },
  },
  name: { en: 'Redact PDF', ar: 'طمس النص' },
  summary: {
    en: 'Remove text and images for good, not just cover them.',
    ar: 'احذف النصوص والصور فعلًا، لا بتغطيتها.',
  },
  keywords: {
    en: [
      'blackout pdf',
      'hide text in pdf',
      'remove text from pdf',
      'black out',
      'censor',
      'names',
    ],
    ar: ['طمس', 'إخفاء النص', 'مسح الكتابة من pdf', 'تغطية', 'تظليل بالأسود', 'أسماء'],
  },
  labels: {
    en: {
      start: 'Redact PDF',
      working: 'Redacting and checking…',
      done: 'Redacted. Check each page before you download.',
      options: { colour: { label: 'Box colour', choices: { black: 'Black', white: 'White' } } },
    },
    ar: {
      start: 'اطمس النص',
      working: 'جارٍ الطمس والفحص…',
      done: 'انتهى الطمس. راجع كل صفحة قبل التنزيل.',
      options: { colour: { label: 'لون المستطيل', choices: { black: 'أسود', white: 'أبيض' } } },
    },
  },
  variants: {},
};
