import type { Locale } from '../locales.ts';
import type { LegalContent } from './types.ts';

/** What the page says about ads, which is another thing once they are shown. */
const money: Record<Locale, { readonly without: string; readonly withAds: string }> = {
  en: {
    without:
      'Ads will pay for this site. None are shown yet. When they are, Google will learn which page you opened, but ads can’t read your file.',
    withAds:
      'Ads pay for this site. Google learns which page you opened, but ads can’t read your file.',
  },
  ar: {
    without:
      'ستموَّل تكاليف الموقع من الإعلانات، ولا يُعرض أي منها حتى الآن. وعندما تظهر، ستعرف Google أي صفحة فتحتها، لكن الإعلانات لن تستطيع قراءة ملفك.',
    withAds:
      'الإعلانات تموّل هذا الموقع. تعرف Google أي صفحة فتحتها، لكن الإعلانات لا تستطيع قراءة ملفك.',
  },
};

const text = (ads: 'without' | 'withAds'): LegalContent<Locale> => ({
  en: {
    title: 'About this site',
    description:
      'Free PDF and image tools that run in your browser. Read who pays for them, where the code is, and how to check that your files stay on your device.',
    h1: 'About this site',
    intro:
      '{operator} is a set of free tools for PDFs and images. They run in your browser, so your files stay on your device.',
    sections: [
      {
        id: 'tools',
        heading: 'What you can do here',
        body: [
          'Merge, split, compress, convert, sign and edit PDFs, or resize and convert images. Every tool is free, in English and Arabic, and you don’t need to sign up.',
        ],
      },
      { id: 'money', heading: 'Who pays for it', body: [money.en[ads]] },
      {
        id: 'code',
        heading: 'The code is open',
        body: [
          'Anyone can read how the tools work. This page was built from {source}, under the AGPL-3.0-or-later licence.',
        ],
      },
      {
        id: 'check',
        heading: 'Check the privacy claim yourself',
        body: [
          [
            'Open a tool and add a file.',
            'Go offline: turn off Wi-Fi, or unplug the cable.',
            'Run the tool and save the result.',
          ],
          'It still works, because your own device does the work. To look closer, watch the network tab in your browser’s developer tools: your file isn’t in any request.',
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        body: [
          'Something not working, or a tool you miss? Write to {email}. Please don’t attach private files.',
        ],
      },
    ],
  },
  ar: {
    title: 'عن الموقع',
    description:
      'أدوات مجانية لملفات PDF والصور تعمل داخل متصفحك. اعرف من يموّل الموقع، وأين تجد شيفرته، وكيف تتأكد بنفسك من أن ملفاتك تبقى على جهازك.',
    h1: 'عن الموقع',
    intro:
      'موقع {operator} مجموعة أدوات مجانية لملفات PDF والصور. تعمل داخل متصفحك، فتبقى ملفاتك على جهازك.',
    sections: [
      {
        id: 'tools',
        heading: 'ماذا يمكنك أن تفعل هنا',
        body: [
          'ادمج ملفات PDF وقسّمها واضغطها وحوّلها ووقّعها وعدّلها، أو غيّر حجم الصور وصيغتها. كل الأدوات مجانية، بالعربية والإنجليزية، وبدون تسجيل.',
        ],
      },
      { id: 'money', heading: 'من يموّل الموقع', body: [money.ar[ads]] },
      {
        id: 'code',
        heading: 'الشيفرة مفتوحة',
        body: [
          'يستطيع أي شخص أن يقرأ كيف تعمل الأدوات. بُنيت هذه الصفحة من {source}، برخصة AGPL-3.0-or-later.',
        ],
      },
      {
        id: 'check',
        heading: 'تأكد من الخصوصية بنفسك',
        body: [
          [
            'افتح أداة وأضف ملفًا.',
            'اقطع الإنترنت: أوقف الواي فاي أو افصل الكابل.',
            'شغّل الأداة واحفظ النتيجة.',
          ],
          'ستعمل كالمعتاد، لأن العمل كله يجري على جهازك. وإن أردت التدقيق أكثر، فراقب تبويب الشبكة في أدوات المطوّر في متصفحك: لن تجد ملفك في أي طلب.',
        ],
      },
      {
        id: 'contact',
        heading: 'راسلنا',
        body: ['هل واجهت مشكلة، أو تنقصك أداة؟ اكتب إلى {email}. نرجو ألا ترفق ملفات خاصة.'],
      },
    ],
  },
});

/**
 * Not a legal text. It stands with them because it is built, checked and linked alike.
 */
export const about: LegalContent<Locale> = text('without');
export const aboutWithAds: LegalContent<Locale> = text('withAds');
