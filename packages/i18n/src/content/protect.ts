import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const protect: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Password protect PDF free - lock a PDF with a password',
      description:
        'Password protect PDF files with strong AES-256 encryption, and lock a PDF so that only your password opens it. Free, and nothing is ever uploaded.',
      h1: 'Protect a PDF with a password',
      intro:
        'Lock a PDF so that it only opens with the password you choose. You can also ask programs not to allow printing, copying or changes. It all happens in your browser.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Type a password, and type it again.',
        'If you like, choose what should not be allowed.',
        'Select “Protect the file”, then download it.',
      ],
      faq: [
        {
          question: 'How strong is the protection?',
          answer:
            'The file is encrypted with AES-256, the strongest kind that PDF files have. It is as good as your password: a long one that nobody can guess is safe, and a short or common one is not.',
        },
        {
          question: 'What if I forget the password?',
          answer:
            'Then the file cannot be opened, not by us either. The password is not stored or sent anywhere, so nobody can recover it. Keep your original in a safe place.',
        },
        {
          question: 'Do the limits on printing, copying and changing really stop people?',
          answer:
            'Only in programs that respect them. Anyone who can open the file with its password can find a program that ignores such limits. The password is what protects the content.',
        },
        {
          question: 'Which characters can I use in the password?',
          answer:
            'All of them, including spaces, Arabic letters and symbols, up to 127 bytes, which is about 60 Arabic or 127 English letters. Some programs do not take emoji or are strict about accents, so letters and digits are the safest choice.',
        },
        {
          question: 'Can I change the password of a file that already has one?',
          answer:
            'Yes. Open it here with its present password, then choose a new one. The old one no longer works for the new file.',
        },
        {
          question: 'What happens to a digital signature?',
          answer:
            'A certificate-based signature is no longer valid once the file is saved in a new form. Protect the file first and sign it afterwards.',
        },
        {
          question: 'Is my file or my password uploaded?',
          answer:
            'No. The file is encrypted in your browser, on your device. Neither the file nor the password is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'حماية ملف PDF بكلمة سر مجانًا - قفل ملف PDF',
      description:
        'أداة مجانية تتيح لك حماية ملف PDF بكلمة مرور وبتشفير AES-256 القوي، فلا يُفتح إلا بها. يتم قفل الملف على جهازك، ولا يُرسل الملف ولا كلمة المرور.',
      h1: 'حماية ملف PDF بكلمة مرور',
      intro:
        'تتيح لك الأداة قفل ملف PDF بكلمة سر تختارها، فلا يُفتح إلا بها. ويمكنك أيضًا أن تطلب من البرامج عدم السماح بالطباعة أو النسخ أو التعديل. يتم كل ذلك داخل متصفحك.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اكتب كلمة مرور، ثم اكتبها مرة أخرى.',
        'اختر ما لا تريد السماح به، إن شئت.',
        'اضغط «احمِ الملف»، ثم نزّله.',
      ],
      faq: [
        {
          question: 'ما مدى قوة الحماية؟',
          answer:
            'يُشفَّر الملف بتشفير AES-256، وهو أقوى تشفير متاح في ملفات PDF. وتعتمد قوته على كلمة المرور: الطويلة التي لا يمكن تخمينها آمنة، والقصيرة أو الشائعة ليست كذلك.',
        },
        {
          question: 'ماذا لو نسيت كلمة المرور؟',
          answer:
            'لن يمكن فتح الملف عندها، ولا حتى من جهتنا. لا تُحفظ كلمة المرور ولا تُرسل إلى أي مكان، فلا يستطيع أحد استعادتها. احتفظ بملفك الأصلي في مكان آمن.',
        },
        {
          question: 'هل تمنع قيود الطباعة والنسخ والتعديل الآخرين فعلًا؟',
          answer:
            'في البرامج التي تلتزم بها فقط. فمن يستطيع فتح الملف بكلمة مروره يمكنه أن يجد برنامجًا يتجاهل هذه القيود. كلمة المرور هي التي تحمي المحتوى.',
        },
        {
          question: 'ما الأحرف التي يمكنني استخدامها في كلمة المرور؟',
          answer:
            'جميعها، ومنها المسافات والحروف العربية والرموز، حتى 127 بايت، أي نحو 60 حرفًا عربيًا أو 127 حرفًا إنجليزيًا. بعض البرامج لا تقبل الرموز التعبيرية أو تتشدد في التشكيل، لذلك تبقى الحروف والأرقام الخيار الأضمن.',
        },
        {
          question: 'هل يمكنني تغيير كلمة مرور ملف محمي من قبل؟',
          answer:
            'نعم. افتحه هنا بكلمة مروره الحالية، ثم اختر كلمة جديدة. ولا تعود الكلمة القديمة صالحة للملف الجديد.',
        },
        {
          question: 'ماذا يحدث للتوقيع الرقمي؟',
          answer:
            'لا يبقى التوقيع المعتمد على شهادة صالحًا بعد حفظ الملف بشكل جديد. احمِ الملف أولًا ثم وقّعه.',
        },
        {
          question: 'هل يُرفع ملفي أو كلمة مروري؟',
          answer:
            'لا. يُشفَّر الملف داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا كلمة المرور إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Lock a PDF so that it only opens with your password.',
    ar: 'اقفل ملف PDF بحيث لا يُفتح إلا بكلمة مرورك.',
  },
  keywords: {
    en: ['lock', 'encrypt', 'password', 'secure', 'AES', 'lock pdf', 'protect pdf with password'],
    ar: ['قفل', 'تشفير', 'كلمة سر', 'كلمة مرور', 'تأمين', 'حماية', 'قفل ملف pdf'],
  },
  labels: {
    en: {
      start: 'Protect the file',
      working: 'Encrypting your file…',
      done: 'Your file is protected.',
      options: {
        noPrinting: { label: 'Do not allow printing' },
        noCopying: { label: 'Do not allow copying text and pictures' },
        noEditing: { label: 'Do not allow changes, notes or filling in' },
      },
    },
    ar: {
      start: 'احمِ الملف',
      working: 'جارٍ تشفير ملفك…',
      done: 'ملفك محمي.',
      options: {
        noPrinting: { label: 'منع الطباعة' },
        noCopying: { label: 'منع نسخ النصوص والصور' },
        noEditing: { label: 'منع التعديل وإضافة الملاحظات وتعبئة الحقول' },
      },
    },
  },
  variants: {},
};
