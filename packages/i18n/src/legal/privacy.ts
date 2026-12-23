import type { Locale } from '../locales.ts';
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

/** A draft. It needs the approval of the owner and a legal review before the launch. */
export const privacy: LegalContent<Locale> = {
  en: {
    title: 'Privacy',
    description:
      'Your files stay on your device: every tool runs in your browser. What the hosting company sees, and what this site does not collect.',
    h1: 'Privacy',
    intro:
      'Your files stay on your device. This page explains what happens when you use this site, and what does not.',
    sections: [
      {
        id: 'files',
        heading: 'Your files never leave your device',
        body: [
          'Every tool on this site runs inside your browser, on your own device. Your files, their names, what is in them, the passwords you type and the signatures you make are never sent anywhere: not to us, and not to anyone else.',
          'The page keeps them in memory while you work, and they are gone when you close it. Nothing about them is stored on your device, except the files you choose to download.',
          'Your browser does keep copies of the site’s own files, such as the program that works on PDFs, so that the site opens faster next time. These are the same for every visitor and hold nothing about you.',
        ],
      },
      {
        id: 'hosting',
        heading: 'What the hosting company sees',
        body: [
          '{hosting} delivers the files that make up this site. As with any website, your browser has to send it some data to get them: your IP address, the address of the page or file, the time, and details such as the type and language of your browser. {hosting} handles this data under its own privacy policy.',
          'If your browser cannot reach the site, {hosting} may have it send a short report about the failed connection, with the address of the page and the kind of error.',
          'None of this includes your files or anything about them. {hosting} shows us totals only, such as the number of requests.',
        ],
      },
      {
        id: 'not-collected',
        heading: 'What this site does not do',
        body: [
          'The site itself:',
          [
            'keeps no logs of visits,',
            'sets no cookies,',
            'runs no analytics at present,',
            'has no accounts and never asks for your name or email address.',
          ],
        ],
      },
      {
        id: 'third-parties',
        heading: 'Other companies and ads',
        body: [
          'At present there are no ads, and the pages load no scripts from other companies.',
          'We plan to pay for the site with ads. Before that starts, this page will name the company that provides them and say what it receives. The tools will keep running in a sealed part of the page, on an address of their own: ads cannot read your file.',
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
          'This site is open source. The page you are reading was made from {source}, and anyone can read there what it does.',
          'You can also try it: open a tool, choose a file, then disconnect from the internet. The tool goes on working.',
        ],
      },
      {
        id: 'contact',
        heading: 'Questions and your rights',
        body: [
          '{operator} runs this site. Write to {email} with any question about privacy. We then receive your email address and what you write, and use them only to answer you. Please do not send us your documents.',
          'We hold no data about visitors, so there is normally nothing that we could show you, correct or delete. If you think that your data is not handled properly, you may also complain to the data protection authority where you live.',
        ],
      },
      {
        id: 'changes',
        heading: 'Changes to this page',
        body: [
          'When the site changes what it does with data, this page changes at the same time, and so does the date at the top. Earlier versions stay in the public history of the source code.',
        ],
      },
    ],
  },
  ar: {
    title: 'الخصوصية',
    description:
      'ملفاتك تبقى على جهازك، فكل الأدوات تعمل داخل متصفحك. تعرّف على ما تراه شركة الاستضافة وما لا يجمعه هذا الموقع.',
    h1: 'الخصوصية',
    intro: 'ملفاتك تبقى على جهازك. توضح هذه الصفحة ما يحدث عند استخدامك للموقع، وما لا يحدث.',
    sections: [
      {
        id: 'files',
        heading: 'ملفاتك لا تغادر جهازك',
        body: [
          'تعمل كل أدوات الموقع داخل متصفحك وعلى جهازك أنت. فلا تُرسل ملفاتك ولا أسماؤها ولا محتواها، ولا كلمات المرور التي تكتبها، ولا التوقيعات التي تنشئها، إلينا ولا إلى أي جهة أخرى.',
          'تحتفظ الصفحة بها في الذاكرة أثناء عملك فقط، وتزول بمجرد إغلاقها. ولا يُحفظ على جهازك شيء عنها سوى الملفات التي تختار تنزيلها.',
          'ويحتفظ متصفحك بنسخ من ملفات الموقع نفسه، مثل البرنامج الذي يعالج ملفات PDF، كي يفتح الموقع أسرع في المرة القادمة. وهي واحدة لدى جميع الزوار، ولا تتضمن أي شيء عنك.',
        ],
      },
      {
        id: 'hosting',
        heading: 'ما الذي تراه شركة الاستضافة',
        body: [
          'تتولى شركة {hosting} إيصال ملفات هذا الموقع إلى متصفحك. وكما هو الحال في أي موقع، لا بد أن يرسل إليها متصفحك بعض البيانات للحصول على هذه الملفات: عنوان IP الخاص بك، وعنوان الصفحة أو الملف المطلوب، ووقت الطلب، وتفاصيل مثل نوع متصفحك ولغته. وتعالج {hosting} هذه البيانات وفق سياسة الخصوصية الخاصة بها.',
          'وإذا تعذّر على متصفحك الوصول إلى الموقع، فقد تطلب منه {hosting} إرسال تقرير قصير عن فشل الاتصال، يتضمن عنوان الصفحة ونوع الخطأ.',
          'ولا يشمل أي من ذلك ملفاتك ولا أي معلومة عنها. ولا تعرض لنا {hosting} سوى أرقام إجمالية، مثل عدد الطلبات.',
        ],
      },
      {
        id: 'not-collected',
        heading: 'ما لا يفعله هذا الموقع',
        body: [
          'الموقع نفسه:',
          [
            'لا يسجّل الزيارات،',
            'ولا يستخدم ملفات تعريف الارتباط (الكوكيز)،',
            'ولا يستخدم حاليًا أي أدوات لتحليل الزيارات،',
            'وليست فيه حسابات، ولا يطلب منك اسمك ولا بريدك الإلكتروني.',
          ],
        ],
      },
      {
        id: 'third-parties',
        heading: 'الشركات الأخرى والإعلانات',
        body: [
          'لا توجد في الموقع إعلانات حاليًا، ولا تحمّل صفحاته أي برامج نصية من شركات أخرى.',
          'ونعتزم تمويل الموقع بالإعلانات. وقبل أن يبدأ ذلك، ستذكر هذه الصفحة اسم الشركة التي تقدمها وما الذي يصل إليها. وستظل الأدوات تعمل في جزء معزول من الصفحة له عنوانه الخاص: لا يمكن للإعلانات قراءة ملفك.',
        ],
      },
      {
        id: 'your-device',
        heading: 'البرامج الأخرى على جهازك',
        body: [
          'يمكن لإضافات المتصفح وبرامج الحماية وغيرها من البرامج المثبتة على جهازك أن تقرأ أي صفحة تفتحها أو تغيّرها، ومنها هذه الصفحة، ولا يستطيع أي موقع منع ذلك. فإذا كان المستند سريًا، فاستخدم جهازًا تثق به ومتصفحًا بلا إضافات.',
        ],
      },
      {
        id: 'check',
        heading: 'تحقق بنفسك',
        body: [
          'هذا الموقع مفتوح المصدر. والصفحة التي تقرؤها الآن مبنية من {source}، ويمكن لأي شخص أن يطّلع هناك على ما يفعله الموقع.',
          'ويمكنك أن تجرّب ذلك أيضًا: افتح إحدى الأدوات واختر ملفًا، ثم اقطع الاتصال بالإنترنت. ستواصل الأداة عملها.',
        ],
      },
      {
        id: 'contact',
        heading: 'أسئلتك وحقوقك',
        body: [
          'يدير هذا الموقع {operator}. راسلنا على {email} إذا كان لديك أي سؤال عن الخصوصية. وعندئذ يصل إلينا عنوان بريدك الإلكتروني وما تكتبه، ولا نستخدمهما إلا للرد عليك. ونرجو ألا ترسل إلينا مستنداتك.',
          'لا نحتفظ بأي بيانات عن الزوار، ولذلك لا يوجد لدينا عادةً ما نطلعك عليه أو نصححه أو نحذفه. وإذا رأيت أن بياناتك لا تُعالج كما ينبغي، فيمكنك أيضًا تقديم شكوى إلى الجهة المعنية بحماية البيانات في بلدك.',
        ],
      },
      {
        id: 'changes',
        heading: 'التغييرات على هذه الصفحة',
        body: [
          'إذا تغيّر ما يفعله الموقع بالبيانات، تغيّرت هذه الصفحة في الوقت نفسه، وتغيّر معها التاريخ المذكور في أعلاها. وتبقى الإصدارات السابقة متاحة في السجل العلني للشيفرة المصدرية.',
        ],
      },
    ],
  },
};
