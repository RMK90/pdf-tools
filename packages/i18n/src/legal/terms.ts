import type { Locale } from '../locales.ts';
import type { LegalContent } from './types.ts';

/** A draft. It needs the approval of the owner and a legal review before the launch. */
export const terms: LegalContent<Locale> = {
  en: {
    title: 'Terms of use',
    description:
      'The rules for using these free PDF tools: which files you may process, what the site does not guarantee, and its open-source licence.',
    h1: 'Terms of use',
    intro:
      'By using this site you agree to these terms. If you do not agree, please do not use it.',
    sections: [
      {
        id: 'service',
        heading: 'What this site offers',
        body: [
          '{operator} runs this site. It offers free tools for PDF files and pictures. The tools run in your browser and need no account.',
          'We may change a tool, take it away, or close the site at any time.',
        ],
      },
      {
        id: 'your-files',
        heading: 'Your files and your rights to them',
        body: [
          'Only process files that you have the right to use and to change in this way.',
          'The author of a PDF can mark it as not to be printed, copied or changed. A file that opens without a password is processed here whatever its marks say. Whether you may do so is your responsibility.',
          'Your files and results remain yours. We never receive them, so we cannot restore them either. Keep the original, and check the result before you rely on it.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'Acceptable use',
        body: [
          'Do not use this site to:',
          [
            'break the law or violate the rights of others,',
            'remove the password of a file without permission from whoever protected it,',
            'forge documents or signatures, or deceive anyone,',
            'attack or overload the site, or get around its security.',
          ],
        ],
      },
      {
        id: 'signatures',
        heading: 'Signatures',
        body: [
          'The signing tool puts a picture of a signature on the page. It is not a digital signature based on a certificate. Whether it is enough depends on the document and on the law that applies to it.',
        ],
      },
      {
        id: 'no-warranty',
        heading: 'No warranty',
        body: [
          'The site and its tools are provided as they are, without any warranty, express or implied. We do not promise that they are free of errors, always available, or suitable for your purpose.',
        ],
      },
      {
        id: 'liability',
        heading: 'Limited liability',
        body: [
          'As far as the law allows, {operator} is not liable for damage that comes from using the site or from not being able to use it, such as lost or damaged files, missed deadlines or lost income.',
          'Nothing in these terms excludes or limits liability where the law does not allow that.',
        ],
      },
      {
        id: 'open-source',
        heading: 'Open source',
        body: [
          'The software of this site is free software under the GNU Affero General Public License, version 3 or later. You may use, study, change and share it under that licence. The exact source of the running site is {source}.',
          'Parts made by others have licences of their own, listed in the third-party notices at the bottom of every page. These terms are about using this site. They take away nothing that those licences give you.',
        ],
      },
      {
        id: 'changes',
        heading: 'Changes to these terms',
        body: [
          'We may change these terms. The date at the top says when that last happened, and the version shown here when you use the site is the one that applies. Earlier versions stay in the public history of the source code.',
        ],
      },
      {
        id: 'law',
        heading: 'Governing law',
        body: [
          'These terms are governed by {law}. If you are a consumer, you keep the rights that the law of the country you live in gives you and that no agreement can take away.',
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        body: ['Write to {email} with any question about these terms.'],
      },
    ],
  },
  ar: {
    title: 'شروط الاستخدام',
    description:
      'قواعد استخدام أدوات PDF المجانية هذه: الملفات التي يجوز لك معالجتها، وما لا يضمنه الموقع، وترخيصه مفتوح المصدر.',
    h1: 'شروط الاستخدام',
    intro: 'باستخدامك هذا الموقع فإنك توافق على هذه الشروط. وإن لم توافق عليها، فنرجو ألا تستخدمه.',
    sections: [
      {
        id: 'service',
        heading: 'ما الذي يقدمه الموقع',
        body: [
          'يدير هذا الموقع {operator}، ويقدّم أدوات مجانية لملفات PDF والصور. تعمل الأدوات داخل متصفحك ولا تحتاج إلى حساب.',
          'ويجوز لنا تعديل أي أداة أو إزالتها أو إغلاق الموقع في أي وقت.',
        ],
      },
      {
        id: 'your-files',
        heading: 'ملفاتك وحقك في استخدامها',
        body: [
          'لا تعالج إلا الملفات التي يحق لك استخدامها وتعديلها على هذا النحو.',
          'قد يضع مؤلف ملف PDF قيودًا تفيد بعدم السماح بطباعته أو نسخه أو تعديله. والملف الذي يُفتح من دون كلمة مرور تعالجه الأدوات أيًا كانت هذه القيود، وتقع عليك مسؤولية التأكد من أن ذلك يحق لك.',
          'تبقى ملفاتك ونتائجها ملكًا لك. وهي لا تصل إلينا أبدًا، ولذلك لا يمكننا استعادتها. فاحتفظ بالملف الأصلي، وراجع النتيجة قبل أن تعتمد عليها.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'الاستخدام المقبول',
        body: [
          'لا يجوز استخدام هذا الموقع من أجل:',
          [
            'مخالفة القانون أو التعدي على حقوق الآخرين،',
            'إزالة كلمة مرور ملف من دون إذن ممن وضعها،',
            'تزوير المستندات أو التوقيعات أو خداع أي شخص،',
            'مهاجمة الموقع أو إرهاقه أو تجاوز وسائل حمايته.',
          ],
        ],
      },
      {
        id: 'signatures',
        heading: 'التوقيعات',
        body: [
          'تضع أداة التوقيع صورة توقيع على الصفحة، وهي ليست توقيعًا رقميًا مبنيًا على شهادة. ويتوقف قبولها على نوع المستند والقانون الذي ينطبق عليه.',
        ],
      },
      {
        id: 'no-warranty',
        heading: 'إخلاء من الضمان',
        body: [
          'يُقدَّم الموقع وأدواته كما هي، من دون أي ضمان صريح أو ضمني. ولا نتعهد بخلوها من الأخطاء، ولا بتوفرها دائمًا، ولا بملاءمتها لغرضك.',
        ],
      },
      {
        id: 'liability',
        heading: 'حدود المسؤولية',
        body: [
          'في حدود ما يسمح به القانون، لا يتحمل {operator} المسؤولية عن أي ضرر ينتج عن استخدام الموقع أو تعذّر استخدامه، مثل فقدان الملفات أو تلفها، أو فوات المواعيد، أو خسارة الدخل.',
          'ولا يستبعد أي بند في هذه الشروط المسؤولية ولا يحدّ منها متى كان القانون لا يجيز ذلك.',
        ],
      },
      {
        id: 'open-source',
        heading: 'مفتوح المصدر',
        body: [
          'برمجيات هذا الموقع حرة، ومتاحة بموجب رخصة أفيرو العمومية من غنو (AGPL)، الإصدار الثالث أو أي إصدار لاحق. ويحق لك استخدامها ودراستها وتعديلها ومشاركتها وفق هذه الرخصة. والمصدر الدقيق للموقع الذي تستخدمه الآن هو {source}.',
          'وللأجزاء التي طوّرها آخرون تراخيصها الخاصة، وهي مذكورة في صفحة تراخيص مكونات الجهات الخارجية أسفل كل صفحة. وتخص هذه الشروط استخدام الموقع، ولا تنتقص من أي حق تمنحك إياه تلك التراخيص.',
        ],
      },
      {
        id: 'changes',
        heading: 'التغييرات على هذه الشروط',
        body: [
          'قد نغيّر هذه الشروط. ويبيّن التاريخ المذكور في أعلى الصفحة موعد آخر تغيير، وتسري عليك النسخة المعروضة هنا وقت استخدامك للموقع. وتبقى الإصدارات السابقة متاحة في السجل العلني للشيفرة المصدرية.',
        ],
      },
      {
        id: 'law',
        heading: 'القانون الواجب التطبيق',
        body: [
          'القانون الذي تخضع له هذه الشروط هو {law}. وإذا كنت مستهلكًا، فإنك تحتفظ بالحقوق التي يمنحك إياها قانون البلد الذي تقيم فيه والتي لا يجوز التنازل عنها بأي اتفاق.',
        ],
      },
      {
        id: 'contact',
        heading: 'التواصل معنا',
        body: ['راسلنا على {email} إذا كان لديك أي سؤال عن هذه الشروط.'],
      },
    ],
  },
};
