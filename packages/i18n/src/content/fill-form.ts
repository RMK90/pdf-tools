import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const fillForm: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Fill PDF form online free - no sign-up PDF filler',
      description:
        'Fill PDF form fields in English or Arabic with a free PDF filler that runs in your browser. No sign-up, and what you enter never leaves your device.',
      h1: 'Fill in a PDF form',
      intro:
        'Use this PDF filler to fill in a PDF form online, right on the page: text, checkboxes and choices. Save it so that it can still be changed, or make your answers part of the page.',
      howTo: [
        'Choose your PDF form, or drop it on the tool.',
        'Fill in the fields. The Tab key goes from one to the next.',
        'Choose whether the form should still be fillable afterwards.',
        'Select “Save the form”, then download it.',
      ],
      faq: [
        {
          question: 'Why does it say that my file has no fields?',
          answer:
            'The file only looks like a form: its lines and boxes are drawn, and nothing in it can be filled in. You can write on such a page with the signing tool, by typing text and dragging it to its place.',
        },
        {
          question: 'Why can some official forms not be filled in here?',
          answer:
            'They are made in the XFA format, which only few programs can show. The page often says “Please wait”. The tool tells you when a file is of this kind. Ask the sender for an ordinary PDF form.',
        },
        {
          question: 'Are totals and other calculated fields worked out?',
          answer:
            'No. Scripts inside documents never run here, for your safety. Fields that a script would work out keep the value they have, and you can fill them in yourself. Checks that the form would make are not made either.',
        },
        {
          question: 'Can I write Arabic?',
          answer:
            'Yes. Arabic is written with joined letters and from right to left. If you open the form in another program and change such a field there, that program uses its own font, which may not have Arabic letters.',
        },
        {
          question: 'What does “part of the page” mean?',
          answer:
            'Your answers become ordinary text on the page and the fields are gone. Everyone sees the same thing, and nobody can change an answer by clicking on it.',
        },
        {
          question: 'Can I sign the form?',
          answer:
            'Fields for a certificate-based signature are left empty. To put a drawing of your signature on the page, use the signing tool afterwards.',
        },
        {
          question: 'Is what I enter uploaded?',
          answer:
            'No. The form is filled in and saved in your browser, on your device. Neither the file nor your answers are ever sent to a server or stored.',
        },
      ],
    },
    ar: {
      title: 'تعبئة نموذج PDF بالعربي مجانًا - تعبئة ملف PDF أونلاين',
      description:
        'أداة مجانية تتيح لك تعبئة نموذج PDF بالعربي أو بالإنجليزية ثم حفظه. تتم تعبئة الملف داخل متصفحك ومن دون حساب، ولا يغادر ما تكتبه جهازك أبدًا.',
      h1: 'تعبئة نموذج PDF',
      intro:
        'تتيح لك الأداة تعبئة PDF (بي دي اف) على الصفحة مباشرة، على الكمبيوتر أو بالجوال: النصوص ومربعات الاختيار والقوائم. ويمكنك بعد تعبئة استمارة PDF أن تحفظها قابلة للتعديل، أو تجعل إجاباتك جزءًا من الصفحة.',
      howTo: [
        'اختر نموذج PDF، أو أفلِته فوق الأداة.',
        'عبّئ الحقول. ينقلك مفتاح Tab من حقل إلى آخر.',
        'اختر هل يبقى النموذج قابلًا للتعبئة بعد ذلك.',
        'اضغط «احفظ النموذج»، ثم نزّله.',
      ],
      faq: [
        {
          question: 'لماذا تقول الأداة إن ملفي بلا حقول؟',
          answer:
            'لأن الملف يشبه النموذج في شكله فقط: خطوطه ومربعاته مرسومة، ولا شيء فيه قابل للتعبئة. يمكنك الكتابة على صفحة كهذه بأداة التوقيع، بأن تكتب نصًا وتسحبه إلى مكانه.',
        },
        {
          question: 'لماذا لا يمكن تعبئة بعض النماذج الرسمية هنا؟',
          answer:
            'لأنها بصيغة XFA التي لا تعرضها إلا برامج قليلة، وغالبًا ما تظهر في صفحتها عبارة «يُرجى الانتظار». تخبرك الأداة عندما يكون الملف من هذا النوع. اطلب من المرسل نموذج PDF عاديًا.',
        },
        {
          question: 'هل تُحسب المجاميع والحقول المحسوبة الأخرى؟',
          answer:
            'لا. لا تُشغَّل هنا البرامج النصية الموجودة داخل المستندات، حرصًا على سلامتك. تبقى الحقول التي كانت ستُحسب بقيمتها الحالية، ويمكنك تعبئتها بنفسك. ولا يُجرى كذلك التحقق الذي كان النموذج سيجريه.',
        },
        {
          question: 'هل يمكنني الكتابة بالعربية؟',
          answer:
            'نعم. تُكتب العربية بحروف متصلة ومن اليمين إلى اليسار. وإذا فتحت النموذج في برنامج آخر وعدّلت حقلًا كهذا، فسيستخدم ذلك البرنامج خطه الخاص، وقد لا تكون فيه حروف عربية.',
        },
        {
          question: 'ما معنى «جزء من الصفحة»؟',
          answer:
            'تصبح إجاباتك نصًا عاديًا على الصفحة وتختفي الحقول. يرى الجميع الشيء نفسه، ولا يستطيع أحد تغيير إجابة بالنقر عليها.',
        },
        {
          question: 'هل يمكنني توقيع النموذج؟',
          answer:
            'تبقى حقول التوقيع المعتمد على شهادة فارغة. ولوضع رسم لتوقيعك على الصفحة، استخدم أداة التوقيع بعد ذلك.',
        },
        {
          question: 'هل يُرفع ما أكتبه؟',
          answer:
            'لا. يُعبّأ النموذج ويُحفظ داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا إجاباتك إلى أي خادم أبدًا، ولا تُخزَّن.',
        },
      ],
    },
  },
  summary: {
    en: 'Fill in the fields of a PDF form, in English or Arabic.',
    ar: 'عبّئ حقول نموذج PDF بالعربية أو الإنجليزية.',
  },
  keywords: {
    en: [
      'form',
      'fields',
      'application',
      'type',
      'complete',
      'fill out',
      'pdf filler',
      'fill pdf form online',
    ],
    ar: [
      'استمارة',
      'نموذج',
      'حقول',
      'ملء',
      'طلب',
      'كتابة',
      'تعبئة pdf',
      'تعبئة استمارة pdf',
      'بالجوال',
    ],
  },
  labels: {
    en: {
      start: 'Save the form',
      working: 'Saving your form…',
      done: 'Your form is ready.',
      options: {
        flatten: { label: 'Make my answers part of the page, so that they are no longer fields' },
      },
    },
    ar: {
      start: 'احفظ النموذج',
      working: 'جارٍ حفظ النموذج…',
      done: 'نموذجك جاهز.',
      options: {
        flatten: { label: 'اجعل إجاباتي جزءًا من الصفحة، فلا تبقى حقولًا' },
      },
    },
  },
  variants: {},
};
