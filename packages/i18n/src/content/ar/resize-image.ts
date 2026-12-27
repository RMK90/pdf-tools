import { pictureSizes } from './picture-sizes.ts';
import { pictureSizeList, sizeId, type SizeUnit } from '../sizes.ts';
import { sizeTexts } from './size-texts.ts';
import type { PageContent, LocalContent } from '../types.ts';

function ownText(id: string) {
  const own = pictureSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return own;
}

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const { ar, typed } = sizeTexts(amount, unit);
  const own = ownText(id);
  return {
    title: `تصغير حجم الصورة إلى ${typed} مجانًا - ضغط الصورة`,
    h1: `تصغير حجم الصورة إلى ${ar}`,
    intro: `صغّر صورتك إلى ${typed} أو أقل بأفضل جودة ممكنة. لا تُرفع صورتك.`,
    howTo: [
      `اترك الحد ${ar}. وإذا طلب النموذج مقاسًا بالبكسل، فاكتبه أيضًا.`,
      'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
    ],
    ...own,
  };
};

/** An exact size in pixels. The page says nothing about what any authority asks for. */
const inPixels = (width: number, height: number): PageContent => {
  const own = ownText(`${String(width)}x${String(height)}`);
  const ar = `${String(width)} × ${String(height)}`;
  return {
    title: `تغيير حجم الصورة إلى ${ar} بكسل مجانًا`,
    h1: `تغيير حجم الصورة إلى ${ar} بكسل`,
    intro: `احصل على صورة عرضها ${String(width)} بكسل وارتفاعها ${String(height)} بكسل بالضبط. أظهرها كاملة مع مساحة حولها، أو املأ المقاس مع قص الأطراف. لا تُرفع صورتك.`,
    howTo: [
      'اختر ما يحدث إذا اختلف الشكل: إظهار الصورة كاملة أو ملء المقاس.',
      'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
    ],
    ...own,
  };
};

export const resizeImage: LocalContent = {
  page: {
    title: 'تغيير حجم الصورة أونلاين مجانًا - بالبكسل أو بالكيلو بايت',
    description:
      'غيّر حجم الصورة بالبكسل، أو صغّرها إلى حد بالكيلو بايت ليقبلها نموذج أو طلب إلكتروني. مجانًا وبدون تسجيل، ولا تُرفع صورتك أبدًا.',
    h1: 'تغيير حجم الصورة',
    intro:
      'حدّد مقاس الصورة بالبكسل، أو اختر تصغير حجم الصورة إلى حد بالكيلو بايت، أو كليهما. عند ضغط الصورة تحصل على أفضل جودة تناسب الحد. لا تُرفع صورتك.',
    howTo: [
      'اكتب المقاس بالبكسل، أو الحد بالكيلوبايت، أو كليهما.',
      'اضغط «غيّر حجم الصورة»، قارن ثم نزّل.',
    ],
    faq: [
      {
        question: 'كيف أجعل الصورة أقل من عدد معين من الكيلوبايت؟',
        answer:
          'اكتبه في «الحجم الأقصى (كيلوبايت)». تنخفض جودة JPG بقدر الحاجة فقط، وإن لم يكفِ ذلك يقل عدد البكسلات أيضًا.',
      },
      {
        question: 'يطلب النموذج مقاسًا محددًا بالبكسل. ماذا أكتب؟',
        answer:
          'افتح القفل واكتب العرض والارتفاع معًا. وإذا اختلف الشكل، يضيف «إظهار الصورة كاملة» مساحة بيضاء حولها، ويقص «ملء المقاس» الأطراف.',
      },
      {
        question: 'هل تصل كل صورة إلى حجم صغير جدًا؟',
        answer:
          'تقريبًا كلها، لكن على حساب التفاصيل. وإن تعذّر ذلك، تحصل على أصغر نسخة مع حجمها. اختر JPG، لأن جودة PNG لا تُخفَّض.',
      },
      { question: 'هل تُرفع صورتي؟', answer: 'لا. يتغير حجمها على جهازك.' },
    ],
    goodToKnow: [
      'تُقبل صيغ JPG وPNG وWebP وGIF وBMP، وHEIC في المتصفحات التي تعرضها مثل Safari. والنتيجة JPG أو PNG.',
      'يُحذف من الصورة مكان التقاطها وتاريخها وبيانات الكاميرا.',
      'إذا طلبت مقاسًا محددًا مع حد صغير، فقد تقل البكسلات عما طلبت. يظهر المقاس مع النتيجة.',
      'الكيلوبايت هنا 1000 بايت، فتناسب النتيجة أيضًا من يحسبه 1024.',
    ],
  },
  name: 'تغيير حجم الصورة',
  summary: 'حدّد مقاس الصورة بالبكسل، أو حدًا مثل 100 كيلوبايت.',
  keywords: [
    'صورة',
    'تصغير',
    'تغيير حجم',
    'مقاس',
    'أبعاد',
    'بكسل',
    'jpg',
    'png',
    'ضغط صورة',
    'تصغير حجم الصورة',
    'ضغط الصورة',
  ],
  labels: {
    start: 'غيّر حجم الصورة',
    working: 'جارٍ تغيير الحجم…',
    done: 'صورتك جاهزة',
    options: {
      width: { label: 'العرض (بكسل)' },
      height: { label: 'الارتفاع (بكسل)' },
      kilobytes: { label: 'الحجم الأقصى (كيلوبايت)' },
      fit: {
        label: 'إذا اختلف الشكل',
        choices: { fit: 'إظهار الصورة كاملة', crop: 'ملء المقاس' },
        hints: { fit: 'تُضاف مساحة حول الصورة.', crop: 'تُقص الأطراف.' },
      },
      format: {
        label: 'الصيغة',
        choices: { jpg: 'JPG', png: 'PNG' },
        hints: {
          jpg: 'ملفات صغيرة. تصبح الأجزاء الشفافة بيضاء.',
          png: 'مطابقة للأصل لكنها أكبر. تبقى الشفافية.',
        },
      },
    },
  },
  variants: {
    ...Object.fromEntries(
      pictureSizeList.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
    ),
    '480x640': inPixels(480, 640),
  },
};
