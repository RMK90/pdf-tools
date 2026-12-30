import { extraLabels } from './compress.ts';
import { compressSizes } from './compress-sizes.ts';
import { documentSizes, sizeId, type SizeUnit } from '../sizes.ts';
import { sizeTexts } from './size-texts.ts';
import type { LocalContent, PageContent } from '../types.ts';

const variant = (amount: number, unit: SizeUnit): PageContent => {
  const id = sizeId(amount, unit);
  const { ar, typed } = sizeTexts(amount, unit);
  const own = compressSizes[id];
  if (own === undefined) throw new Error(`Nothing is written about ${id}`);
  return {
    title: `ضغط PDF إلى ${typed} مجانًا - تصغير حجم ملف PDF`,
    h1: `ضغط ملف PDF إلى ${ar}`,
    intro: `احصل على ملف PDF لا يتجاوز ${typed} بأفضل جودة ممكنة. تبقى النصوص والروابط كما هي.`,
    howTo: [`اترك الحجم ${ar}، أو اكتب غيره.`, 'اضغط «اضغط الملف»، قارن ثم نزّل.'],
    ...own,
  };
};

export const compressToSize: LocalContent = {
  page: {
    title: 'ضغط PDF إلى حجم محدد مجانًا - 1 ميجا أو 500 كيلو بايت',
    description:
      'اضغط PDF إلى حجم محدد، مثل 1 ميجا أو 500 كيلو بايت، ليقبله نموذج يحدّ حجم الملفات. مجانًا وبدون تسجيل، ولا يُرفع ملفك إلى أي مكان.',
    h1: 'ضغط ملف PDF إلى حجم محدد',
    intro:
      'اكتب الحد بالكيلوبايت أو الميجابايت، وتحصل على أفضل جودة تناسبه. تبقى النصوص واضحة وقابلة للبحث.',
    howTo: ['اكتب الحجم الأقصى، بالكيلوبايت أو الميجابايت.', 'اضغط «اضغط الملف»، قارن ثم نزّل.'],
    faq: [
      {
        question: 'هل أحصل على الحجم المطلوب بالضبط؟',
        answer:
          'تحصل على ملف بالحجم الذي كتبته أو أصغر منه قليلًا في العادة. وإذا تعذّر ذلك، فستعرف قبل التنزيل.',
      },
      {
        question: 'ماذا لو لم يصل الملف إلى هذا الحجم؟',
        answer:
          'تحصل على أصغر نسخة ممكنة مع حجمها. جرّب الصور بتدرج الرمادي، أو قسّم الملف إلى ملفين. وآخر الحلول تحويل كل صفحة إلى صورة.',
      },
      {
        question: 'هل الميجابايت هنا 1000 كيلوبايت أم 1024؟',
        answer:
          'الكيلوبايت هنا 1000 بايت، والميجابايت 1000 كيلوبايت. والمواقع التي تحسب 1024 تسمح بأكثر قليلًا، فيناسبها ملفك أيضًا.',
      },
      { question: 'هل يُرفع ملفي؟', answer: 'لا. تُصنع كل النسخ وتُقاس على جهازك.' },
    ],
    goodToKnow: [
      'تُجرَّب خمس نسخ على الأكثر، وتحصل على أفضل نسخة ضمن الحد. وإذا كان ملفك ضمنه أصلًا، لا تُمس صوره.',
      'لا تقل دقة الصور عن 72 نقطة في البوصة، ولا تُصغَّر النصوص والخطوط والرسوم، فبعض الملفات لا يصغر كثيرًا.',
      'تحويل الصفحات إلى صور يزيل الروابط والتعليقات وحقول النماذج، ولا يعود النص قابلًا للتحديد أو البحث.',
      'الملف المحمي بكلمة مرور يحتفظ بها.',
    ],
  },
  name: 'الضغط إلى حجم محدد',
  summary: 'اضغط ملف PDF إلى حجم تحدده.',
  keywords: [
    'ضغط إلى',
    'تصغير',
    'حد',
    '100 كيلوبايت',
    '200 كيلوبايت',
    '300 كيلوبايت',
    '500 كيلوبايت',
    '1 ميجابايت',
    '2 ميجابايت',
    'ضغط pdf إلى 1 ميجا',
    '3 ميجابايت',
    '5 ميجابايت',
    '10 ميجابايت',
  ],
  labels: {
    start: 'اضغط الملف',
    working: 'جارٍ الضغط…',
    done: 'ملفك جاهز',
    options: {
      target: { label: 'الحجم الأقصى' },
      unit: { label: 'الوحدة', choices: { kb: 'كيلوبايت', mb: 'ميجابايت' } },
      ...extraLabels,
    },
  },
  variants: Object.fromEntries(
    documentSizes.map(([amount, unit]) => [sizeId(amount, unit), variant(amount, unit)]),
  ),
};
