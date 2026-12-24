import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const sign: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Sign PDF online free - no sign-up, draw or type',
      description:
        'Sign PDF documents online with a signature that you draw, type or add as a picture, and put the date beside it. Free, no sign-up, nothing is uploaded.',
      h1: 'Sign a PDF',
      intro:
        'Sign PDF documents by drawing your signature, typing your name or using a picture of it, then drag it to its place. This is a visual signature, like ink on paper. It is not a certificate-based digital signature.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Draw your signature, type your name, or choose a picture of it, then add it to the page.',
        'Drag it to its place and make it larger or smaller. Add the date if you need it.',
        'Select “Save the signed file”, then download it.',
      ],
      faq: [
        {
          question: 'Is this a digital signature?',
          answer:
            'No. It is a visual signature: a drawing on the page. It has no certificate, so it does not prove who signed or whether the file was changed later. Whether it is enough depends on the law where you are and on who receives the document. If a certificate is asked for, use a service for that.',
        },
        {
          question: 'Is my signature stored?',
          answer:
            'No. It is kept only while this page is open, so that you can put it in several places. It is gone when you close or reload the page.',
        },
        {
          question: 'Can I sign several pages?',
          answer:
            'Yes. Go to another page and select your signature again to put it there, or use “On every page” to put it in the same place on all pages.',
        },
        {
          question: 'How does the picture of my signature look best?',
          answer:
            'Sign with a dark pen on white paper and take a photo in good light. The tool can take the paper out, so that only the ink is on the page.',
        },
        {
          question: 'Can I type my name in Arabic?',
          answer:
            'Yes. Arabic letters are joined correctly, also together with Latin letters and numbers. There is one style of letters for each script.',
        },
        {
          question: 'Can others move or delete the signature?',
          answer:
            'It becomes part of the page, so it cannot be moved like a comment. Someone with a PDF editor could still change it, as with anything on a page.',
        },
        {
          question: 'My file already has a certificate-based signature. What happens to it?',
          answer:
            'It is no longer valid, because the file changes. Put the visual signature on first, and sign with a certificate last.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. Everything happens in your browser, on your device. Neither the file nor your signature is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'توقيع ملف PDF مجانًا أونلاين - أضف توقيعك على PDF',
      description:
        'وقّع ملف PDF أونلاين: ارسم توقيعك أو اكتبه أو أضف صورته إلى أي صفحة، وضع التاريخ بجانبه. مجانًا ومن دون حساب، ولا يُرفع أي شيء أبدًا.',
      h1: 'توقيع ملف PDF',
      intro:
        'يمكنك التوقيع على ملف PDF (بي دي اف) برسم توقيعك أو كتابة اسمك أو إضافة توقيع من صورة، ثم سحبه إلى مكانه. هذا توقيع مرئي يشبه الحبر على الورق، وليس توقيعًا رقميًا معتمدًا على شهادة.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'ارسم توقيعك أو اكتب اسمك أو اختر صورة لتوقيعك، ثم أضفه إلى الصفحة.',
        'اسحبه إلى مكانه وكبّره أو صغّره. وأضف التاريخ إن احتجت إليه.',
        'اضغط «احفظ الملف الموقّع»، ثم نزّله.',
      ],
      faq: [
        {
          question: 'هل هذا توقيع رقمي؟',
          answer:
            'لا. إنه توقيع مرئي، أي رسم على الصفحة. لا يحمل شهادة، فلا يثبت هوية الموقّع ولا أن الملف لم يتغير بعد ذلك. ويتوقف قبوله على القانون في بلدك وعلى الجهة التي تتسلّم المستند. وإذا طُلب منك توقيع بشهادة، فاستخدم خدمة مخصصة لذلك.',
        },
        {
          question: 'هل يُحفظ توقيعي؟',
          answer:
            'لا. يبقى ما دامت هذه الصفحة مفتوحة فقط، لتضعه في أكثر من مكان. ويزول عند إغلاق الصفحة أو إعادة تحميلها.',
        },
        {
          question: 'هل يمكنني توقيع عدة صفحات؟',
          answer:
            'نعم. انتقل إلى صفحة أخرى واضغط على توقيعك لوضعه فيها، أو استخدم «على كل الصفحات» لوضعه في المكان نفسه من جميع الصفحات.',
        },
        {
          question: 'كيف تبدو صورة توقيعي أفضل؟',
          answer:
            'وقّع بقلم داكن على ورقة بيضاء وصوّرها في إضاءة جيدة. تستطيع الأداة إزالة الورقة من الصورة، فلا يبقى على الصفحة إلا الحبر.',
        },
        {
          question: 'هل يمكنني كتابة اسمي بالعربية؟',
          answer:
            'نعم. تتصل الحروف العربية بشكل صحيح، حتى مع الحروف اللاتينية والأرقام. ويتوفر شكل خط واحد لكل كتابة.',
        },
        {
          question: 'هل يستطيع الآخرون نقل التوقيع أو حذفه؟',
          answer:
            'يصبح التوقيع جزءًا من الصفحة، فلا يمكن نقله مثل التعليق. لكن من لديه محرّر PDF يستطيع تغييره كأي شيء آخر على الصفحة.',
        },
        {
          question: 'في ملفي توقيع معتمد على شهادة. ماذا يحدث له؟',
          answer:
            'لا يبقى صالحًا لأن الملف يتغير. ضع التوقيع المرئي أولًا، ثم وقّع بالشهادة في النهاية.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer:
            'لا. تضع الأداة توقيعك على الصفحة داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا توقيعك إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Put your drawn, typed or photographed signature on a PDF.',
    ar: 'ضع توقيعك المرسوم أو المكتوب أو المصوَّر على ملف PDF.',
  },
  keywords: {
    en: ['signature', 'autograph', 'initials', 'e-sign', 'esign', 'draw', 'sign pdf documents'],
    ar: ['إمضاء', 'توقيع', 'وقّع', 'رسم التوقيع', 'التوقيع على ملف pdf', 'إضافة توقيع'],
  },
  labels: {
    en: {
      start: 'Save the signed file',
      working: 'Signing your file…',
      done: 'Your signed file is ready.',
      options: {},
    },
    ar: {
      start: 'احفظ الملف الموقّع',
      working: 'جارٍ توقيع ملفك…',
      done: 'ملفك الموقّع جاهز.',
      options: {},
    },
  },
  variants: {},
};
