import type { LegalLocale } from '../locales.ts';
import type { LegalContent } from './types.ts';

/**
 * Approved by the owner on 2026-12-24 (D-094). By the owner's report, a lawyer they know found them
 * fine. That is no written legal opinion.
 */
export const terms: LegalContent<LegalLocale> = {
  en: {
    title: 'Terms of use',
    description:
      'The rules for using these free PDF tools. They say which files you may process and what we do not guarantee, and name the open-source licence.',
    h1: 'Terms of use',
    intro:
      'By using this site, you agree to these terms. If you do not agree, please do not use it.',
    sections: [
      {
        id: 'service',
        heading: 'What this site offers',
        body: [
          '{operator} runs this site. We offer free tools for PDF files and pictures. The tools run in your browser and need no account.',
          'We may change a tool, remove it, or close the site at any time.',
        ],
      },
      {
        id: 'your-files',
        heading: 'Your files and your rights to them',
        body: [
          'Only process files that you have the right to use and to change in this way.',
          'The author of a PDF can mark it as not to be printed, copied or changed. If a file opens without a password, the tools process it whatever its marks say. Whether you may do so is your responsibility.',
          'Your files and results remain yours. We never receive them, so we cannot restore them. Keep the original, and check the result before you rely on it.',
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
          'We provide the site and its tools as they are, without any warranty, express or implied. We do not promise that they are free of errors, always available, or suitable for your purpose.',
        ],
      },
      {
        id: 'liability',
        heading: 'Limited liability',
        body: [
          'As far as the law allows, {operator} is not liable for damage that comes from using the site or from not being able to use it. Examples are lost or damaged files, missed deadlines and lost income.',
          'Nothing in these terms excludes or limits liability where the law does not allow that.',
        ],
      },
      {
        id: 'open-source',
        heading: 'Open source',
        body: [
          'The software of this site is free software under the GNU Affero General Public License, version 3 or later. Under that licence, you may use, study, change and share it. The exact source of the running site is {source}.',
          'Parts made by others have their own licences. They are listed in the third-party notices at the bottom of every page. These terms are about using this site. They take away nothing that those licences give you.',
        ],
      },
      {
        id: 'changes',
        heading: 'Changes to these terms',
        body: [
          'We may change these terms. The date at the top says when we last did. The version shown here when you use the site is the one that applies. Earlier versions stay in the public history of the source code.',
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
        body: ['If you have a question about these terms, write to {email}.'],
      },
    ],
  },
  ar: {
    title: 'شروط الاستخدام',
    description:
      'قواعد استخدام أدوات PDF المجانية هذه: الملفات التي يجوز لك معالجتها، وما لا نضمنه، والترخيص مفتوح المصدر.',
    h1: 'شروط الاستخدام',
    intro:
      'باستخدامك هذا الموقع، أنت توافق على هذه الشروط. إذا كنت لا توافق عليها، فنرجو ألا تستخدمه.',
    sections: [
      {
        id: 'service',
        heading: 'ما الذي يقدمه الموقع',
        body: [
          'يدير هذا الموقع {operator}. نقدّم أدوات مجانية لملفات PDF والصور. تعمل الأدوات داخل متصفحك ولا تحتاج إلى حساب.',
          'يجوز لنا أن نغيّر أي أداة أو نزيلها، أو أن نغلق الموقع، في أي وقت.',
        ],
      },
      {
        id: 'your-files',
        heading: 'ملفاتك وحقك في استخدامها',
        body: [
          'لا تعالج إلا الملفات التي يحق لك استخدامها وتعديلها على هذا النحو.',
          'قد يحدد مؤلف ملف PDF أن طباعته أو نسخه أو تعديله غير مسموح. إذا كان الملف يُفتح من دون كلمة مرور، فستعالجه الأدوات أيًا كانت هذه القيود. أنت المسؤول عن التأكد من أن ذلك يحق لك.',
          'تبقى ملفاتك ونتائجها ملكًا لك. لا تصل إلينا أبدًا، لذلك لا نستطيع استعادتها. احتفظ بالملف الأصلي، وراجع النتيجة قبل أن تعتمد عليها.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'الاستخدام المقبول',
        body: [
          'لا تستخدم هذا الموقع في:',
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
          'تضع أداة التوقيع صورة توقيع على الصفحة. هذه الصورة ليست توقيعًا رقميًا مبنيًا على شهادة. يتوقف قبولها على المستند وعلى القانون الذي ينطبق عليه.',
        ],
      },
      {
        id: 'no-warranty',
        heading: 'إخلاء من الضمان',
        body: [
          'نقدّم الموقع وأدواته كما هي، من دون أي ضمان صريح أو ضمني. لا نتعهد بخلوها من الأخطاء، ولا بتوفرها دائمًا، ولا بملاءمتها لغرضك.',
        ],
      },
      {
        id: 'liability',
        heading: 'حدود المسؤولية',
        body: [
          'في حدود ما يسمح به القانون، لا يتحمل {operator} المسؤولية عن أي ضرر ينتج عن استخدام الموقع أو تعذّر استخدامه. من أمثلة هذا الضرر فقدان الملفات أو تلفها، وفوات المواعيد، وخسارة الدخل.',
          'لا يستبعد أي بند في هذه الشروط المسؤولية ولا يحدّ منها إذا كان القانون لا يجيز ذلك.',
        ],
      },
      {
        id: 'open-source',
        heading: 'مفتوح المصدر',
        body: [
          'برمجيات هذا الموقع حرة، برخصة أفيرو العمومية من غنو (AGPL)، الإصدار الثالث أو أي إصدار لاحق. تسمح لك هذه الرخصة باستخدامها ودراستها وتعديلها ومشاركتها. المصدر الدقيق للموقع الذي تستخدمه الآن هو {source}.',
          'للأجزاء التي طوّرها آخرون تراخيصها الخاصة. تجدها في صفحة تراخيص مكونات الجهات الخارجية أسفل كل صفحة. تخص هذه الشروط استخدام الموقع، ولا تنتقص من أي حق تمنحك إياه تلك التراخيص.',
        ],
      },
      {
        id: 'changes',
        heading: 'التغييرات على هذه الشروط',
        body: [
          'قد نغيّر هذه الشروط. يبيّن التاريخ في أعلى الصفحة موعد آخر تغيير. تسري عليك النسخة المعروضة هنا وقت استخدامك للموقع. تبقى الإصدارات السابقة في السجل العلني للشيفرة المصدرية.',
        ],
      },
      {
        id: 'law',
        heading: 'القانون الواجب التطبيق',
        body: [
          'القانون الذي تخضع له هذه الشروط هو {law}. إذا كنت مستهلكًا، فإنك تحتفظ بالحقوق التي يمنحك إياها قانون البلد الذي تقيم فيه ولا يستطيع أي اتفاق أن يسلبك إياها.',
        ],
      },
      {
        id: 'contact',
        heading: 'التواصل معنا',
        body: ['إذا كان لديك سؤال عن هذه الشروط، فراسلنا على {email}.'],
      },
    ],
  },
};
