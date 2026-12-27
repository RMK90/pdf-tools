import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const sign: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Sign PDF online free - no sign-up, draw or type',
      description:
        'Sign a PDF online: draw or type your signature, or add an image of it, with the date if you need it. Free, no sign-up, nothing uploaded.',
      h1: 'Sign a PDF',
      intro:
        "Sign PDF documents by drawing your signature, typing your name or using a photo of it. It's a visual signature, like ink on paper, not a certificate-based one.",
      howTo: [
        'Draw or type your signature, or add an image of it.',
        'Drag it into place and resize it. Add the date if needed.',
        'Click Sign PDF and download.',
      ],
      faq: [
        {
          question: 'Is this a digital signature?',
          answer:
            "No, it's a visual one, without a certificate. It doesn't prove who signed or that the file is unchanged. Whether that's enough depends on the law and on who receives it.",
        },
        {
          question: 'Can I sign several pages?',
          answer:
            'Yes. Add your signature again on another page, or use “On every page” to put it in the same place throughout.',
        },
        {
          question: 'How do I use a photo of my signature?',
          answer:
            'Sign with a dark pen on white paper and take a photo in good light. The paper can be removed, so only the ink shows.',
        },
        {
          question: 'Is my file or signature uploaded?',
          answer:
            'No. Both stay on your device, and your signature is gone when you close the page.',
        },
      ],
      goodToKnow: [
        'You can type your name in Arabic or English. There is one lettering style for each.',
        "The signature becomes part of the page. It can't be moved like a comment, but a PDF editor could still change it.",
        'An existing certificate-based signature becomes invalid. Add the visual one first and sign with a certificate last.',
        'If a certificate is required, use a service that issues one.',
        'Is the document a form? Fill it in first and sign it last.',
      ],
    },
    ar: {
      title: 'توقيع ملف PDF مجانًا أونلاين - أضف توقيعك على PDF',
      description:
        'وقّع ملف PDF أونلاين: ارسم توقيعك أو اكتبه أو أضف صورته، وضع التاريخ بجانبه إن احتجت. مجانًا وبدون تسجيل، ولا يُرفع ملفك أبدًا.',
      h1: 'توقيع ملف PDF',
      intro:
        'وقّع ملف PDF (بي دي اف): ارسم توقيعك أو اكتب اسمك أو استخدم صورة لتوقيعك. إضافة توقيع بهذه الطريقة كالحبر على الورق، وليست توقيعًا رقميًا بشهادة.',
      howTo: [
        'ارسم توقيعك أو اكتبه أو أضف صورته.',
        'اسحبه إلى مكانه وغيّر حجمه، وأضف التاريخ إن احتجت.',
        'اضغط «وقّع الملف» ثم نزّله.',
      ],
      faq: [
        {
          question: 'هل هذا توقيع رقمي؟',
          answer:
            'لا، بل توقيع مرئي بلا شهادة. لا يثبت من وقّع ولا أن الملف لم يتغير. وكفايته تعتمد على القانون وعلى الجهة التي تستلم المستند.',
        },
        {
          question: 'هل يمكن توقيع عدة صفحات؟',
          answer:
            'نعم. أضف توقيعك من جديد في صفحة أخرى، أو اختر «في كل الصفحات» لوضعه في المكان نفسه فيها كلها.',
        },
        {
          question: 'كيف أستخدم صورة توقيعي؟',
          answer:
            'وقّع بقلم داكن على ورقة بيضاء وصوّرها في إضاءة جيدة. يمكن إزالة الورقة من الصورة ليظهر الحبر وحده.',
        },
        {
          question: 'هل يُرفع ملفي أو توقيعي؟',
          answer: 'لا. يبقى كلاهما على جهازك، ويختفي توقيعك عندما تغلق الصفحة.',
        },
      ],
      goodToKnow: [
        'يمكنك كتابة اسمك بالعربية أو الإنجليزية، ولكل منهما خط واحد.',
        'يصبح التوقيع جزءًا من الصفحة، فلا يُنقل كالتعليق، لكن برنامج تحرير PDF يستطيع تغييره.',
        'إذا كان في الملف توقيع بشهادة، فسيفقد صلاحيته. أضف التوقيع المرئي أولًا ثم وقّع بالشهادة.',
        'إذا كانت الشهادة مطلوبة، فاستخدم جهة تصدرها.',
        'هل المستند نموذج؟ املأه أولًا ووقّعه أخيرًا.',
      ],
    },
  },
  name: { en: 'Sign PDF', ar: 'توقيع الملف' },
  summary: { en: 'Draw, type or add your signature.', ar: 'ارسم توقيعك أو اكتبه أو أضف صورته.' },
  keywords: {
    en: ['signature', 'autograph', 'initials', 'e-sign', 'esign', 'draw', 'sign pdf documents'],
    ar: ['إمضاء', 'توقيع', 'وقّع', 'رسم التوقيع', 'التوقيع على ملف pdf', 'إضافة توقيع'],
  },
  labels: {
    en: { start: 'Sign PDF', working: 'Signing…', done: 'Your PDF is ready', options: {} },
    ar: { start: 'وقّع الملف', working: 'جارٍ التوقيع…', done: 'ملفك جاهز', options: {} },
  },
  variants: {},
};
