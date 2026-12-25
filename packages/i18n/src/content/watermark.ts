import type { Locale } from '../locales.ts';
import type { ToolContent } from './types.ts';

export const watermark: ToolContent<Locale> = {
  page: {
    en: {
      title: 'Add watermark to PDF online free - text or image',
      description:
        'Add a watermark to a PDF, as text or an image, over or under the pages, and see it before you save. Free, without an account, and nothing is uploaded.',
      h1: 'Add a watermark to a PDF',
      intro:
        'Watermark a PDF with “Draft”, “Confidential” or your name across the pages, or use your logo. Choose the place, size, angle and strength, and see it on the page before you save.',
      howTo: [
        'Choose your PDF file, or drop it on the tool.',
        'Choose the pages, or leave them all unchosen for every page.',
        'Write the text or choose a picture, and set its place, size and strength.',
        'Look at the preview, then select “Add the watermark” and download the file.',
      ],
      faq: [
        {
          question: 'Can a watermark be removed again?',
          answer:
            'Someone with a PDF editor can remove it, so it is a notice, not a protection. Keep your original, because this site cannot take a watermark out again.',
        },
        {
          question: 'Can I write the watermark in Arabic?',
          answer:
            'Yes. Arabic letters are joined correctly and written from right to left, also together with Latin letters and numbers.',
        },
        {
          question: 'Why do I not see a watermark that is under the page?',
          answer:
            'Scanned pages and pages with a coloured background cover everything below them. Put the watermark over the page instead, with less strength.',
        },
        {
          question: 'Can the text of the watermark be found by searching?',
          answer:
            'Yes. It is real text, so a search finds it, and it may appear in text that is copied from the page.',
        },
        {
          question: 'Which pictures work best?',
          answer:
            'A PNG file with a see-through background. The tool can also take white paper out of a picture.',
        },
        {
          question: 'Is my file uploaded?',
          answer:
            'No. Everything happens in your browser, on your device. Neither the file nor what you write is ever sent to a server.',
        },
      ],
    },
    ar: {
      title: 'إضافة علامة مائية على ملف PDF مجانًا - نص أو صورة',
      description:
        'أضف علامة مائية على ملف PDF، نصًا أو صورة، فوق الصفحات أو تحتها، وشاهدها قبل الحفظ. مجانًا ومن دون حساب، ولا يُرفع أي شيء أبدًا.',
      h1: 'إضافة علامة مائية على ملف PDF',
      intro:
        'ضع علامة مائية على PDF، مثل «مسودة» أو «سري» أو اسمك، أو استخدم شعارك. اختر المكان والحجم والزاوية والوضوح، وشاهد النتيجة على الصفحة قبل الحفظ.',
      howTo: [
        'اختر ملف PDF، أو أفلِته فوق الأداة.',
        'اختر الصفحات، أو اتركها من دون اختيار لتشمل العلامة كل الصفحات.',
        'اكتب النص أو اختر صورة، وحدّد المكان والحجم والوضوح.',
        'راجع المعاينة، ثم اضغط «أضف العلامة المائية» ونزّل الملف.',
      ],
      faq: [
        {
          question: 'هل يمكن إزالة العلامة المائية لاحقًا؟',
          answer:
            'يستطيع من لديه محرّر PDF إزالتها، فهي تنبيه وليست حماية. احتفظ بملفك الأصلي، لأن هذا الموقع لا يستطيع إزالة العلامة بعد إضافتها.',
        },
        {
          question: 'هل يمكنني كتابة العلامة المائية بالعربية؟',
          answer:
            'نعم. تتصل الحروف العربية بشكل صحيح وتُكتب من اليمين إلى اليسار، حتى مع الحروف اللاتينية والأرقام.',
        },
        {
          question: 'لماذا لا أرى العلامة الموضوعة تحت الصفحة؟',
          answer:
            'تغطي الصفحات الممسوحة ضوئيًا والصفحات ذات الخلفية الملوّنة كل ما تحتها. ضع العلامة فوق الصفحة بدلًا من ذلك، وبوضوح أقل.',
        },
        {
          question: 'هل يمكن العثور على نص العلامة بالبحث؟',
          answer: 'نعم. إنه نص حقيقي، فيجده البحث، وقد يظهر ضمن النص المنسوخ من الصفحة.',
        },
        {
          question: 'ما أنسب الصور؟',
          answer: 'ملف PNG بخلفية شفافة. وتستطيع الأداة أيضًا إزالة الورقة البيضاء من الصورة.',
        },
        {
          question: 'هل يُرفع ملفي؟',
          answer:
            'لا. تُضاف العلامة المائية داخل متصفحك وعلى جهازك، ولا يُرسل الملف ولا ما تكتبه إلى أي خادم أبدًا.',
        },
      ],
    },
  },
  summary: {
    en: 'Put text or a logo across the pages of a PDF.',
    ar: 'ضع نصًا أو شعارًا على صفحات ملف PDF.',
  },
  keywords: {
    en: ['stamp', 'logo', 'draft', 'confidential', 'background', 'text over', 'watermark pdf'],
    ar: ['ختم', 'شعار', 'مسودة', 'سري', 'خلفية', 'علامة مائية pdf'],
  },
  labels: {
    en: {
      start: 'Add the watermark',
      working: 'Adding the watermark…',
      done: 'Your file with the watermark is ready.',
      options: {
        kind: {
          label: 'Watermark',
          choices: {
            text: 'Text',
            picture: 'Picture',
          },
        },
        text: {
          label: 'Text of the watermark',
        },
        bold: {
          label: 'Bold',
        },
        colour: {
          label: 'Colour',
        },
        position: {
          label: 'Place',
          choices: {
            diagonal: 'From corner to corner',
            'top-left': 'Top left',
            'top-center': 'Top centre',
            'top-right': 'Top right',
            'middle-left': 'Middle left',
            'middle-center': 'Middle',
            'middle-right': 'Middle right',
            'bottom-left': 'Bottom left',
            'bottom-center': 'Bottom centre',
            'bottom-right': 'Bottom right',
          },
        },
        rotation: {
          label: 'Turned clockwise, in degrees',
        },
        size: {
          label: 'Width, in percent of the page',
        },
        opacity: {
          label: 'Strength, in percent',
        },
        layer: {
          label: 'Layer',
          choices: {
            above: 'Over the page',
            below: 'Under the page',
          },
        },
      },
    },
    ar: {
      start: 'أضف العلامة المائية',
      working: 'جارٍ إضافة العلامة المائية…',
      done: 'ملفك مع العلامة المائية جاهز.',
      options: {
        kind: {
          label: 'العلامة المائية',
          choices: {
            text: 'نص',
            picture: 'صورة',
          },
        },
        text: {
          label: 'نص العلامة المائية',
        },
        bold: {
          label: 'خط عريض',
        },
        colour: {
          label: 'اللون',
        },
        position: {
          label: 'المكان',
          choices: {
            diagonal: 'من زاوية إلى زاوية',
            'top-left': 'أعلى اليسار',
            'top-center': 'أعلى الوسط',
            'top-right': 'أعلى اليمين',
            'middle-left': 'يسار الوسط',
            'middle-center': 'المنتصف',
            'middle-right': 'يمين الوسط',
            'bottom-left': 'أسفل اليسار',
            'bottom-center': 'أسفل الوسط',
            'bottom-right': 'أسفل اليمين',
          },
        },
        rotation: {
          label: 'الدوران مع عقارب الساعة، بالدرجات',
        },
        size: {
          label: 'العرض، كنسبة مئوية من الصفحة',
        },
        opacity: {
          label: 'الوضوح، كنسبة مئوية',
        },
        layer: {
          label: 'الطبقة',
          choices: {
            above: 'فوق الصفحة',
            below: 'تحت الصفحة',
          },
        },
      },
    },
  },
  variants: {},
};
