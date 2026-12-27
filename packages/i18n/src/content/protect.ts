import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const protect: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Password protect PDF free - lock a PDF with a password',
      description:
        'Password protect a PDF with AES-256 encryption, so it only opens with your password. Free, no sign-up, and nothing is uploaded.',
      h1: 'Protect a PDF with a password',
      intro:
        'Lock a PDF so it only opens with your password. You can also limit printing, copying and editing. Nothing is uploaded.',
      howTo: [
        'Enter a password twice.',
        'Choose what to limit, if anything.',
        'Click Protect PDF and download.',
      ],
      faq: [
        {
          question: 'How strong is the protection?',
          answer:
            "The file is encrypted with AES-256, the strongest option PDFs have. It's as good as your password, so use a long one that's hard to guess.",
        },
        {
          question: 'What if I forget the password?',
          answer:
            "Then nobody can open the file, including us. The password isn't stored anywhere, so keep your original somewhere safe.",
        },
        {
          question: 'Do limits on printing and copying really work?',
          answer:
            "Only in programs that respect them. Anyone with the password can find one that doesn't, so rely on the password itself.",
        },
        {
          question: 'Is my file or password uploaded?',
          answer: 'No. The file is encrypted on your device, and the password never leaves it.',
        },
      ],
      goodToKnow: [
        'To change the password of a protected PDF, open it here with the current one and set a new one.',
        'A digital signature becomes invalid. Protect the file first, then sign it.',
        'Passwords can have up to 127 letters and digits, or about 60 Arabic letters. Some programs have trouble with emoji and accents.',
        'Send the password by another way than the file, such as a call or a message.',
        'Merging or converting the file later may drop the password, so protect it last.',
      ],
    },
    ar: {
      title: 'حماية ملف PDF بكلمة سر مجانًا - قفل ملف PDF',
      description:
        'احمِ ملف PDF بكلمة سر وبتشفير AES-256، فلا يفتحه إلا من يعرفها. مجانًا وبدون تسجيل، ولا يُرفع الملف ولا كلمة السر إلى أي خادم.',
      h1: 'حماية ملف PDF بكلمة مرور',
      intro:
        'اقفل ملف PDF بكلمة سر، فلا يُفتح إلا بها. وقيّد معها الطباعة والنسخ والتعديل إن أردت. لا يُرفع ملفك.',
      howTo: ['اكتب كلمة المرور مرتين.', 'اختر ما تريد منعه، إن شئت.', 'اضغط «احمِ الملف» ثم نزّله.'],
      faq: [
        {
          question: 'ما مدى قوة الحماية؟',
          answer:
            'يُشفَّر الملف بمعيار AES-256، وهو الأقوى في ملفات PDF. لكن الحماية بقوة كلمة المرور، فاختر كلمة طويلة يصعب تخمينها.',
        },
        {
          question: 'ماذا لو نسيت كلمة المرور؟',
          answer:
            'لن يستطيع أحد فتح الملف، ولا نحن. لا تُحفظ كلمة المرور في أي مكان، فاحتفظ بالأصل في مكان آمن.',
        },
        {
          question: 'هل يمنع تقييد الطباعة والنسخ ذلك فعلًا؟',
          answer:
            'فقط في البرامج التي تلتزم به. ومن يعرف كلمة المرور قد يجد برنامجًا لا يلتزم، فاعتمد على كلمة المرور نفسها.',
        },
        {
          question: 'هل يُرفع ملفي أو كلمة المرور؟',
          answer: 'لا. يُشفَّر الملف على جهازك، ولا تغادره كلمة المرور.',
        },
      ],
      goodToKnow: [
        'لتغيير كلمة مرور ملف محمي، افتحه هنا بالكلمة الحالية ثم اكتب كلمة جديدة.',
        'يفقد التوقيع الرقمي صلاحيته، فاحمِ الملف أولًا ثم وقّعه.',
        'تتسع كلمة المرور لنحو 60 حرفًا عربيًا أو 127 حرفًا إنجليزيًا ورقمًا. وقد لا تقبل بعض البرامج الرموز التعبيرية.',
        'أرسل كلمة المرور بطريقة غير التي ترسل بها الملف، كمكالمة أو رسالة.',
        'قد يزيل دمج الملف أو تحويله لاحقًا كلمة المرور، فاجعل الحماية آخر خطوة.',
      ],
    },
  },
  name: { en: 'Protect PDF', ar: 'حماية الملف بكلمة مرور' },
  summary: { en: 'Lock a PDF with a password.', ar: 'اقفل ملف PDF بكلمة مرور.' },
  keywords: {
    en: ['lock', 'encrypt', 'password', 'secure', 'AES', 'lock pdf', 'protect pdf with password'],
    ar: ['قفل', 'تشفير', 'كلمة سر', 'كلمة مرور', 'تأمين', 'حماية', 'قفل ملف pdf'],
  },
  labels: {
    en: {
      start: 'Protect PDF',
      working: 'Encrypting…',
      done: 'Your PDF is ready',
      options: {
        noPrinting: { label: 'Block printing' },
        noCopying: { label: 'Block copying text and images' },
        noEditing: { label: 'Block editing, comments and form filling' },
      },
    },
    ar: {
      start: 'احمِ الملف',
      working: 'جارٍ التشفير…',
      done: 'ملفك جاهز',
      options: {
        noPrinting: { label: 'منع الطباعة' },
        noCopying: { label: 'منع نسخ النص والصور' },
        noEditing: { label: 'منع التعديل والتعليق وتعبئة النماذج' },
      },
    },
  },
  variants: {},
};
