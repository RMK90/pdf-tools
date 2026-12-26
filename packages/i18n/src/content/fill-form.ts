import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const fillForm: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Fill PDF form online free - no sign-up PDF filler',
      description:
        'Fill in PDF form fields in English or Arabic with a free PDF filler. No sign-up, and nothing you enter leaves your device.',
      h1: 'Fill in a PDF form',
      intro:
        'Fill a PDF form online, right on the page, with this free PDF filler. Keep the fields editable, or make your answers permanent. Nothing is uploaded.',
      howTo: [
        'Fill in the fields. Tab jumps to the next one.',
        'Choose whether the answers can still be changed.',
        'Click Save changes and download.',
      ],
      faq: [
        {
          question: 'Why does my form have no fields?',
          answer:
            'It only looks like a form: its lines and boxes are just drawn. Use “Add text to a PDF” to type on it.',
        },
        {
          question: "Why can't some official forms be filled in here?",
          answer:
            'They use the XFA format, and often say “Please wait”. Few programs can show it. Ask the sender for a standard PDF form.',
        },
        {
          question: 'Are totals calculated?',
          answer:
            "No. Scripts inside documents never run here, for your safety. Enter totals yourself, and check your answers, since the form can't.",
        },
        {
          question: 'Is what I type uploaded?',
          answer:
            "No. The form is filled in and saved on your device, and your answers aren't stored.",
        },
      ],
      goodToKnow: [
        'Making answers permanent turns them into normal text. Nobody can change them by clicking.',
        'Arabic is written with joined letters, right to left. Another program may use a font without Arabic if you edit the field there.',
        'Signature fields stay empty. To add a drawn signature, use “Sign a PDF” afterwards.',
        'Fields that a script would calculate keep the value they had.',
        'Print or read through the finished form once before you send it.',
      ],
    },
    ar: {
      title: 'تعبئة نموذج PDF بالعربي مجانًا - تعبئة ملف PDF أونلاين',
      description:
        'عبّئ نموذج PDF بالعربي أو الإنجليزي على الصفحة مباشرة، واحفظه قابلًا للتعديل أو نهائيًا. مجانًا وبدون تسجيل، ولا يُرفع ما تكتبه.',
      h1: 'تعبئة نموذج PDF',
      intro:
        'يمكنك تعبئة PDF (بي دي اف) على الصفحة مباشرة، على الكمبيوتر أو بالجوال. وبعد تعبئة استمارة PDF، احفظها قابلة للتعديل أو اجعل إجاباتك نهائية. لا يُرفع شيء.',
      howTo: [
        'عبّئ الحقول. ينقلك مفتاح Tab إلى الحقل التالي.',
        'اختر هل تبقى الإجابات قابلة للتعديل.',
        'اضغط «احفظ التغييرات» ثم نزّل الملف.',
      ],
      faq: [
        {
          question: 'لماذا لا توجد حقول في نموذجي؟',
          answer:
            'لأنه يشبه النموذج فقط: خطوطه ومربعاته مرسومة. استخدم «الكتابة على ملف PDF» لتكتب عليه.',
        },
        {
          question: 'لماذا لا تعمل بعض النماذج الرسمية هنا؟',
          answer:
            'لأنها بصيغة XFA، وكثيرًا ما تظهر فيها عبارة «Please wait». لا تعرضها إلا برامج قليلة، فاطلب من المرسل نموذج PDF عاديًا.',
        },
        {
          question: 'هل تُحسب المجاميع تلقائيًا؟',
          answer:
            'لا. لا تعمل هنا البرامج النصية داخل المستندات، حفاظًا على سلامتك. اكتب المجاميع بنفسك وراجع إجاباتك، فالنموذج لن يفحصها.',
        },
        {
          question: 'هل يُرفع ما أكتبه؟',
          answer: 'لا. تجري التعبئة والحفظ على جهازك، ولا تُخزَّن إجاباتك.',
        },
      ],
      goodToKnow: [
        'جعل الإجابات نهائية يحوّلها إلى نص عادي لا يتغير بنقرة.',
        'تُكتب العربية بحروف متصلة من اليمين إلى اليسار. وإذا عدّلت الحقل في برنامج آخر، فقد يستخدم خطًا بلا حروف عربية.',
        'تبقى حقول التوقيع فارغة. لإضافة توقيع مرسوم، استخدم «توقيع ملف PDF» بعد التعبئة.',
        'الحقول التي يحسبها النموذج آليًا تبقى بقيمتها السابقة.',
        'راجع النموذج كاملًا مرة واحدة قبل إرساله.',
      ],
    },
  },
  summary: {
    en: 'Fill in PDF form fields, in English or Arabic.',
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
      start: 'Save changes',
      working: 'Saving…',
      done: 'Your PDF is ready',
      options: { flatten: { label: "Make answers permanent, so they can't be edited" } },
    },
    ar: {
      start: 'احفظ التغييرات',
      working: 'جارٍ الحفظ…',
      done: 'ملفك جاهز',
      options: { flatten: { label: 'اجعل الإجابات نهائية، فلا يمكن تعديلها' } },
    },
  },
  variants: {},
};
