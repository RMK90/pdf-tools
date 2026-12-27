import type { OwnText } from './compress-sizes.ts';
import { picturesToPdfFacts } from './format-facts.ts';
import type { PageContent, LocalContent } from '../types.ts';

const howTo: readonly string[] = [
  'اسحب الصور لترتيبها.',
  'اختر مقاس الصفحة والهامش.',
  'اضغط «أنشئ ملف PDF» ثم نزّله.',
];

const variant = (format: string, own: OwnText, en: string, ar: string): PageContent => ({
  title: `تحويل ${format} إلى PDF مجانًا أونلاين - في ملف واحد وبجودة عالية`,
  h1: `تحويل صور ${format} إلى PDF`,
  intro: `اجمع صور ${format} في ملف PDF واحد، صورة في كل صفحة. ${ar} لا تُرفع صورك.`,
  howTo: howTo,
  ...own,
});

export const imagesToPdf: LocalContent = {
  page: {
    title: 'تحويل الصور إلى PDF مجانًا - دمج الصور في ملف PDF واحد',
    description:
      'حوّل الصور إلى PDF بصيغ JPG وPNG وWebP وغيرها، كل صورة في صفحة وبالترتيب الذي تريده. مجانًا وبدون تسجيل، ولا تُرفع صورك أبدًا.',
    h1: 'تحويل الصور إلى PDF',
    intro:
      'اجمع صورك في ملف PDF واحد بجودة عالية، صورة في كل صفحة وبالاتجاه الصحيح. ويمكن أيضًا تحويل صورة واحدة إلى PDF. لا تُرفع صورك.',
    howTo: ['اسحب الصور لترتيبها.', 'اختر مقاس الصفحة والهامش.', 'اضغط «أنشئ ملف PDF» ثم نزّله.'],
    faq: [
      {
        question: 'ما صيغ الصور المدعومة؟',
        answer:
          'JPG وPNG وWebP وGIF وBMP. وتعمل صور HEIC من الآيفون في المتصفحات التي تعرضها مثل Safari، وفي غيرها احفظها بصيغة JPG أولًا.',
      },
      {
        question: 'هل تفقد الصور جودتها؟',
        answer:
          'لا في JPG وPNG، إذ تبقى كل البكسلات. أما WebP وHEIC فتُحفظ من جديد بجودة عالية لا يُفترض أن تلاحظ معها فرقًا.',
      },
      {
        question: 'هل يمكن وضع عدة صور في صفحة واحدة؟',
        answer: 'لا. لكل صورة صفحة، حسب ترتيب القائمة.',
      },
      { question: 'هل تُرفع صوري؟', answer: 'لا. يُنشأ ملف PDF على جهازك.' },
    ],
    goodToKnow: [
      'لا ينتقل إلى الملف مكان التقاط الصورة ولا تاريخها ولا بيانات الكاميرا.',
      'تبقى الأجزاء الشفافة شفافة، ولا تُستخدم من صورة GIF المتحركة إلا اللقطة الأولى.',
      'قد تفقد صور WebP وHEIC الكبيرة جدًا شيئًا من دقتها على الهاتف.',
      'حجم ملف PDF قريب من مجموع أحجام الصور. اضغطه بعد ذلك إذا كان النموذج يحدّ الحجم.',
    ],
  },
  name: 'تحويل الصور إلى PDF',
  summary: 'اجمع الصور في ملف PDF واحد.',
  keywords: [
    'صورة',
    'صور إلى',
    'jpg',
    'jpeg',
    'png',
    'سكان',
    'مسح ضوئي',
    'تحويل',
    'تحويل صورة إلى pdf',
    'بجودة عالية',
  ],
  labels: {
    start: 'أنشئ ملف PDF',
    working: 'جارٍ إنشاء ملف PDF…',
    done: 'ملفك جاهز',
    options: {
      page: {
        label: 'مقاس الصفحة',
        choices: { image: 'بمقاس الصورة', a4: 'A4', letter: 'Letter' },
      },
      orientation: {
        label: 'اتجاه الصفحة',
        choices: { auto: 'حسب كل صورة', portrait: 'طولي', landscape: 'عرضي' },
      },
      margin: { label: 'الهامش', choices: { none: 'بلا هامش', small: 'صغير', large: 'كبير' } },
    },
  },
  variants: {
    jpg: variant(
      'JPG',
      picturesToPdfFacts.jpg,
      'Photos go in unchanged, with no loss of quality.',
      'تدخل الصور كما هي من دون أي فقد في الجودة.',
    ),
    png: variant(
      'PNG',
      picturesToPdfFacts.png,
      'Every pixel is kept, and so is transparency.',
      'يبقى كل بكسل كما هو، وكذلك الأجزاء الشفافة.',
    ),
    webp: variant(
      'WebP',
      picturesToPdfFacts.webp,
      "Handy for images saved from websites, which many programs can't open.",
      'مفيد لصور المواقع التي لا تفتحها برامج كثيرة.',
    ),
  },
};
