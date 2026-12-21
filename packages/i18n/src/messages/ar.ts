import type { Message } from '../format.ts';
import type { en } from './en.ts';

export const ar = {
  'nav.skip': 'انتقل إلى المحتوى الرئيسي',
  'nav.language': 'اللغة',
  'home.title': 'أدوات PDF مجانية تحفظ خصوصيتك',
  'home.description':
    'أدوات PDF مجانية بالعربية والإنجليزية، من دون حساب، ولا تُشارَك مستنداتك مع أي طرف ثالث أبدًا.',
  'home.intro':
    'تعامل مع ملفات PDF مجانًا ومن دون إنشاء حساب. لا تُشارَك مستنداتك مع أي طرف ثالث أبدًا.',
  'home.tools': 'الأدوات',
  'home.empty': 'الأدوات الأولى في الطريق إليك.',
  'tool.workspace': 'مساحة العمل: {tool}',
  'tool.howTo': {
    zero: 'طريقة الاستخدام من دون خطوات',
    one: 'طريقة الاستخدام في خطوة واحدة',
    two: 'طريقة الاستخدام في خطوتين',
    few: 'طريقة الاستخدام في {count} خطوات',
    many: 'طريقة الاستخدام في {count} خطوة',
    other: 'طريقة الاستخدام في {count} خطوة',
  },
  'tool.faq': 'الأسئلة الشائعة',
  'footer.source': 'الشيفرة المصدرية (الإصدار {revision})',
} as const satisfies Record<keyof typeof en, Message>;
