import type { OwnText } from './compress-sizes.ts';
import { pdfToPicturesFacts } from './format-facts.ts';
import type { PageContent, LocalContent } from '../types.ts';

const howTo: readonly string[] = [
  'اختر الصفحات التي تريدها، أو اتركها كلها.',
  'اختر الدقة.',
  'اضغط «حوّل إلى صور» ثم نزّلها.',
];

const variant = (format: string, own: OwnText, en: string, ar: string): PageContent => ({
  title: `تحويل PDF إلى ${format} مجانًا أونلاين - بجودة عالية`,
  h1: `تحويل PDF إلى ${format}`,
  intro: `حوّل كل صفحة من ملف PDF إلى صورة ${format}. ${ar} لا يُرفع ملفك.`,
  howTo: howTo,
  ...own,
});

export const pdfToImages: LocalContent = {
  page: {
    title: 'تحويل PDF إلى صورة JPG أو PNG بجودة عالية مجانًا',
    description:
      'حوّل صفحات PDF إلى صور JPG أو PNG بجودة عالية تصل إلى 300 نقطة في البوصة، كلها أو بعضها. مجانًا وبدون تسجيل، ولا يُرفع ملفك.',
    h1: 'تحويل PDF إلى صور',
    intro:
      'حوّل كل صفحة من ملف PDF إلى صورة JPG أو PNG، أو الصفحات التي تختارها فقط. يجري تحويل PDF إلى صور على جهازك، ولا يُرفع ملفك.',
    howTo: [
      'اختر الصفحات، أو اتركها كلها.',
      'اختر JPG أو PNG والدقة.',
      'اضغط «حوّل إلى صور» ثم نزّلها.',
    ],
    faq: [
      {
        question: 'هل أختار JPG أم PNG؟',
        answer:
          'JPG للصور والصفحات الممسوحة ضوئيًا، وملفاتها صغيرة. وPNG للنصوص والرسوم، فحوافها أوضح لكن ملفاتها أكبر.',
      },
      {
        question: 'ما الدقة المناسبة؟',
        answer: '150 نقطة في البوصة واضحة على معظم الشاشات. اختر 300 للطباعة، و72 لنظرة سريعة.',
      },
      {
        question: 'هل أحصل بهذا على الصور الموجودة داخل الملف؟',
        answer: 'لا. تحصل على صورة لكل صفحة كاملة، لا على الصور المنفصلة التي فيها.',
      },
      { question: 'هل يُرفع ملفي؟', answer: 'لا. تُنشأ الصور على جهازك.' },
    ],
    goodToKnow: [
      'قد لا تتسع ذاكرة المتصفح للصفحات الكبيرة جدًا، كالملصقات، بدقة 300. اختر دقة أقل.',
      'لا يمكن تحديد النص في الصورة أو البحث فيه، ولا تعمل الروابط، فاحتفظ بملف PDF.',
      'خلفية الصفحات بيضاء دائمًا، حتى في PNG.',
      'تظهر في الصورة إجابات النموذج والتعليقات الموجودة على الصفحة.',
    ],
  },
  name: 'تحويل PDF إلى صور',
  summary: 'احفظ صفحات PDF صورًا بصيغة JPG أو PNG.',
  keywords: ['صورة', 'إلى صور', 'jpg', 'jpeg', 'png', 'تحويل', 'تصدير', 'تحويل pdf إلى صور'],
  labels: {
    start: 'حوّل إلى صور',
    working: 'جارٍ التحويل…',
    done: 'صورك جاهزة',
    options: {
      format: {
        label: 'الصيغة',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'ملفات صغيرة. مناسبة للصور والمستندات الممسوحة.',
          png: 'مطابقة تمامًا، وملفاتها أكبر.',
        },
      },
      dpi: {
        label: 'الدقة',
        choices: {
          '72': '72 نقطة في البوصة',
          '150': '150 نقطة في البوصة',
          '300': '300 نقطة في البوصة',
        },
        hints: {
          '72': 'لنظرة سريعة على الشاشة.',
          '150': 'واضحة على معظم الشاشات.',
          '300': 'للطباعة.',
        },
      },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      pdfToPicturesFacts.jpg,
      'JPG files are small and open everywhere.',
      'ملفات JPG صغيرة وتُفتح في كل مكان.',
    ),
    png: variant(
      'PNG',
      pdfToPicturesFacts.png,
      'PNG keeps text and drawings perfectly sharp.',
      'تحافظ صيغة PNG على وضوح النصوص والرسوم تمامًا.',
    ),
  },
};
