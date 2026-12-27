import type { LegalLocale } from '../locales.ts';
import type { LegalContent } from './types.ts';

/**
 * What the text below says about the site, for the check in the build of the site. When one of
 * these changes in the config, change the text in every language first, then the value here, and
 * "legal.privacyUpdated" in the config.
 */
export const statedPrivacyFacts = {
  tiers: [1],
  thirdParties: [],
  analytics: false,
  ads: false,
  hosting: 'Cloudflare',
} as const;

/**
 * Approved by the owner on 2026-12-24 (D-094). By the owner's report, a lawyer they know found it
 * fine. That is no written legal opinion. The sentence on favourite and recent tools was added at the
 * owner's request on 2026-12-26 (S25).
 */
export const privacy: LegalContent<LegalLocale> = {
  en: {
    title: 'Privacy',
    description:
      'Your files stay on your device, because every tool runs in your browser. This page says what the hosting company sees and what this site does not collect.',
    h1: 'Privacy',
    intro:
      'Your files stay on your device. This page says what happens when you use this site, and what does not.',
    sections: [
      {
        id: 'files',
        heading: 'Your files never leave your device',
        body: [
          'Every tool on this site runs inside your browser, on your own device. Your files are never sent anywhere, not to us and not to anyone else. The same goes for their names, what is in them, the passwords you type and the signatures you make.',
          'The page keeps all of this in memory while you work. It is gone when you close the page. None of it is stored on your device, except the files you choose to download. Your favourite tools and the ones you used last are kept in your browser only, to show them on the home page.',
          'Your browser does keep copies of the site’s own files, such as the program that works on PDFs. This makes the site open faster next time. The copies are the same for every visitor and hold nothing about you.',
        ],
      },
      {
        id: 'hosting',
        heading: 'What the hosting company sees',
        body: [
          '{hosting} delivers the files that make up this site. To get them, your browser has to send {hosting} some data, as it does on any website. It sends your IP address, the address of the page or file, the time, and details such as the type and language of your browser. {hosting} handles this data under its own privacy policy.',
          'If your browser cannot reach the site, {hosting} may have it send a short report about the failed connection. The report gives the address of the page and the kind of error.',
          'None of this includes your files or anything about them. {hosting} shows us only totals, such as the number of requests.',
        ],
      },
      {
        id: 'not-collected',
        heading: 'What this site does not do',
        body: [
          'This is true of the site itself:',
          [
            'We keep no logs of visits.',
            'We set no cookies.',
            'We run no analytics now.',
            'We have no accounts and never ask for your name or email address.',
          ],
        ],
      },
      {
        id: 'third-parties',
        heading: 'Other companies and ads',
        body: [
          'Right now there are no ads, and the pages load no scripts from other companies.',
          'We plan to pay for the site with ads. Before that starts, we will name the company that provides them on this page and say what it receives. The tools will keep running in a sealed part of the page, on an address of their own: ads cannot read your file.',
        ],
      },
      {
        id: 'your-device',
        heading: 'Other software on your device',
        body: [
          'Browser extensions, security software and other programs on your device can read or change any page you open, including this one. No website can prevent that. For a confidential document, use a device you trust and a browser without extensions.',
        ],
      },
      {
        id: 'check',
        heading: 'You can check this yourself',
        body: [
          'This site is open source. The page you are reading was made from {source}. Anyone can read there what the site does.',
          'You can also try it. Open a tool, choose a file, then disconnect from the internet. The tool keeps working.',
        ],
      },
      {
        id: 'contact',
        heading: 'Questions and your rights',
        body: [
          '{operator} runs this site. If you have a question about privacy, write to {email}. {hosting} forwards mail for this address to our mailbox at another email provider, so your message passes through both. We then receive your email address and what you write. We use them only to answer you. Please do not send us your documents.',
          'We hold no data about visitors, so there is normally nothing we could show you, correct or delete. If you think your data is not handled properly, you may also complain to the data protection authority where you live.',
        ],
      },
      {
        id: 'changes',
        heading: 'Changes to this page',
        body: [
          'When the site changes what it does with data, we change this page and the date at the top at the same time. Earlier versions stay in the public history of the source code.',
        ],
      },
    ],
  },
  ar: {
    title: 'الخصوصية',
    description:
      'ملفاتك تبقى على جهازك، لأن كل الأدوات تعمل داخل متصفحك. اقرأ هنا ما تراه شركة الاستضافة وما لا يجمعه هذا الموقع.',
    h1: 'الخصوصية',
    intro: 'ملفاتك تبقى على جهازك. تشرح هذه الصفحة ما يحدث عندما تستخدم الموقع، وما لا يحدث.',
    sections: [
      {
        id: 'files',
        heading: 'ملفاتك لا تغادر جهازك',
        body: [
          'تعمل كل أدوات الموقع داخل متصفحك، على جهازك أنت. لا تُرسل ملفاتك إلى أي مكان، لا إلينا ولا إلى أي جهة أخرى. ينطبق ذلك أيضًا على أسماء الملفات ومحتواها، وكلمات المرور التي تكتبها، والتوقيعات التي تنشئها.',
          'تحتفظ الصفحة بكل هذا في الذاكرة أثناء عملك، ويختفي عندما تغلقها. لا يُحفظ منه شيء على جهازك سوى الملفات التي تختار تنزيلها. تبقى أدواتك المفضلة والأدوات التي استخدمتها مؤخرًا في متصفحك فقط، لتظهر في الصفحة الرئيسية.',
          'يحتفظ متصفحك بنسخ من ملفات الموقع نفسه، مثل البرنامج الذي يعالج ملفات PDF، ليفتح الموقع أسرع في المرة القادمة. هذه النسخ واحدة لدى كل الزوار، وليس فيها أي شيء عنك.',
        ],
      },
      {
        id: 'hosting',
        heading: 'ما الذي تراه شركة الاستضافة',
        body: [
          'توصل شركة {hosting} ملفات هذا الموقع إلى متصفحك. ليحصل متصفحك على هذه الملفات، لا بد أن يرسل إلى {hosting} بعض البيانات، كما يحدث في أي موقع. يرسل عنوان IP الخاص بك، وعنوان الصفحة أو الملف، ووقت الطلب، وتفاصيل مثل نوع متصفحك ولغته. تعالج {hosting} هذه البيانات وفق سياسة الخصوصية الخاصة بها.',
          'إذا لم يستطع متصفحك الوصول إلى الموقع، فقد تجعله {hosting} يرسل تقريرًا قصيرًا عن فشل الاتصال. يذكر التقرير عنوان الصفحة ونوع الخطأ.',
          'لا يشمل أي من هذا ملفاتك ولا أي شيء عنها. لا تعرض لنا {hosting} سوى أرقام إجمالية، مثل عدد الطلبات.',
        ],
      },
      {
        id: 'not-collected',
        heading: 'ما لا يفعله هذا الموقع',
        body: [
          'هذا ينطبق على الموقع نفسه:',
          [
            'لا نسجّل الزيارات.',
            'لا نستخدم ملفات تعريف الارتباط (الكوكيز).',
            'لا نستخدم الآن أي أدوات لتحليل الزيارات.',
            'ليس لدينا حسابات، ولا نطلب منك أبدًا اسمك ولا بريدك الإلكتروني.',
          ],
        ],
      },
      {
        id: 'third-parties',
        heading: 'الشركات الأخرى والإعلانات',
        body: [
          'الآن لا توجد إعلانات في الموقع، ولا تحمّل صفحاته أي برامج نصية من شركات أخرى.',
          'نخطط لتمويل الموقع بالإعلانات. قبل أن يبدأ ذلك، سنذكر في هذه الصفحة اسم الشركة التي تقدمها وما الذي يصل إليها. ستظل الأدوات تعمل في جزء معزول من الصفحة له عنوانه الخاص: لا يمكن للإعلانات قراءة ملفك.',
        ],
      },
      {
        id: 'your-device',
        heading: 'البرامج الأخرى على جهازك',
        body: [
          'تستطيع إضافات المتصفح وبرامج الحماية والبرامج الأخرى على جهازك أن تقرأ أي صفحة تفتحها أو تغيّرها، وهذه الصفحة منها. لا يستطيع أي موقع منع ذلك. إذا كان المستند سريًا، فاستخدم جهازًا تثق به ومتصفحًا بلا إضافات.',
        ],
      },
      {
        id: 'check',
        heading: 'تحقق بنفسك',
        body: [
          'هذا الموقع مفتوح المصدر. بُنيت الصفحة التي تقرؤها من {source}. يستطيع أي شخص أن يقرأ هناك ما يفعله الموقع.',
          'يمكنك أيضًا أن تجرّب. افتح أداة، واختر ملفًا، ثم اقطع الاتصال بالإنترنت. ستواصل الأداة عملها.',
        ],
      },
      {
        id: 'contact',
        heading: 'أسئلتك وحقوقك',
        body: [
          'يدير هذا الموقع {operator}. إذا كان لديك سؤال عن الخصوصية، فراسلنا على {email}. تحوّل {hosting} الرسائل المرسلة إلى هذا العنوان إلى صندوق بريدنا لدى مزوّد بريد آخر، فتمرّ رسالتك عبرهما. يصلنا عندها عنوان بريدك الإلكتروني وما تكتبه، ولا نستخدمهما إلا للرد عليك. نرجو ألا ترسل إلينا مستنداتك.',
          'لا نحتفظ بأي بيانات عن الزوار، لذلك لا يوجد لدينا عادةً ما نعرضه عليك أو نصححه أو نحذفه. إذا رأيت أن بياناتك لا تُعالج كما ينبغي، فيحق لك أيضًا أن تشتكي إلى الجهة المسؤولة عن حماية البيانات حيث تقيم.',
        ],
      },
      {
        id: 'changes',
        heading: 'التغييرات على هذه الصفحة',
        body: [
          'عندما يتغيّر ما يفعله الموقع بالبيانات، نغيّر هذه الصفحة والتاريخ في أعلاها في الوقت نفسه. تبقى الإصدارات السابقة في السجل العلني للشيفرة المصدرية.',
        ],
      },
    ],
  },
};
