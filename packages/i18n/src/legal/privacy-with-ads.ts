import type { LegalLocale } from '../locales.ts';
import { privacy, statedPrivacyFacts } from './privacy.ts';
import type { LegalBlock, LegalContent, LegalSection } from './types.ts';

/** What the text below says about the site, see "statedPrivacyFacts". */
export const statedPrivacyFactsWithAds = {
  ...statedPrivacyFacts,
  thirdParties: ['Google AdSense'],
  ads: true,
} as const;

/** Written by the owner on 2026-12-25 (D-105). */
const cookies: Record<LegalLocale, { readonly from: string; readonly to: string }> = {
  en: {
    from: 'We set no cookies.',
    to: 'We set no cookies of our own. Google sets cookies for ads, as the next section explains.',
  },
  ar: {
    from: 'لا نستخدم ملفات تعريف الارتباط (الكوكيز).',
    to: 'لا نضع نحن أي ملفات تعريف ارتباط (كوكيز). تضع Google ملفاتها من أجل الإعلانات، كما يشرح القسم التالي.',
  },
};
const ads: Record<LegalLocale, LegalSection> = {
  en: {
    id: 'third-parties',
    heading: 'Ads, and what Google receives',
    body: [
      'Ads from Google AdSense pay for this site. The pages load no scripts from any other company.',
      'To show an ad, your browser contacts Google. Google receives your IP address, the address of the page you are on, and details of your browser and device. It may store cookies or similar identifiers in your browser, and use them to choose ads, to limit how often you see the same one, and to measure them. Google and its advertising partners handle this data under their own policies: {googlePartnerSites}.',
      'If you are in the European Economic Area, the United Kingdom or Switzerland, a message from Google asks for your choice before personalised ads are shown. You can change it at any time with “Privacy settings” at the bottom of every page.',
      'Anywhere else, you can turn off personalised ads in {googleAdSettings}.',
      'The tools run in a sealed part of the page, on an address of their own. Ads cannot read your file, its name, or anything you type into a tool. Google does learn which page you opened, for example the page for merging PDFs.',
      'This page and the terms of use carry no ads.',
    ],
  },
  ar: {
    id: 'third-parties',
    heading: 'الإعلانات وما يصل إلى Google',
    body: [
      'تموّل هذا الموقعَ إعلاناتٌ من Google AdSense. لا تحمّل الصفحات برامج من أي شركة أخرى.',
      'لعرض الإعلان يتصل متصفحك بشركة Google. يصل إليها عنوان IP الخاص بك، وعنوان الصفحة التي تتصفحها، وتفاصيل عن متصفحك وجهازك. وقد تحفظ في متصفحك ملفات تعريف الارتباط (الكوكيز) أو معرّفات مشابهة، وتستخدمها لاختيار الإعلانات، وللحد من تكرار الإعلان نفسه، ولقياس أدائها. تعالج Google وشركاؤها الإعلانيون هذه البيانات وفق سياساتهم: {googlePartnerSites}.',
      'إذا كنت في المنطقة الاقتصادية الأوروبية أو المملكة المتحدة أو سويسرا، تسألك رسالة من Google عن اختيارك قبل عرض الإعلانات المخصصة. تستطيع تغييره في أي وقت من «إعدادات الخصوصية» أسفل كل صفحة.',
      'وفي أي مكان آخر، تستطيع إيقاف الإعلانات المخصصة من {googleAdSettings}.',
      'تعمل الأدوات في جزء مغلق من الصفحة، على عنوان خاص بها. لا تستطيع الإعلانات قراءة ملفك ولا اسمه ولا ما تكتبه في الأداة. لكن Google تعرف الصفحة التي فتحتها، مثل صفحة دمج ملفات PDF.',
      'لا إعلانات في هذه الصفحة ولا في صفحة شروط الاستخدام.',
    ],
  },
};

const withAds = (locale: LegalLocale) => {
  const { from, to } = cookies[locale];
  const line = (block: LegalBlock): LegalBlock =>
    typeof block === 'string' ? block : block.map((item) => (item === from ? to : item));
  return {
    ...privacy[locale],
    sections: privacy[locale].sections.map((section) =>
      section.id === 'third-parties' ? ads[locale] : { ...section, body: section.body.map(line) },
    ),
  };
};

/** The privacy page of a site with ads: the other one, with what ads change in it. */
export const privacyWithAds: LegalContent<LegalLocale> = { en: withAds('en'), ar: withAds('ar') };
