import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { madeFonts, spike } from './pages.mjs';

/**
 * Prints one Arabic text in four fonts of Windows with Chromium. All of it is made up. It has what goes
 * wrong most: numbers, a date, a share, Latin words. Usage: node scripts/spikes/ocr/made.mjs
 */
export const madeText = [
  'تقرير عن أعمال المكتبة العامة خلال عام 2025',
  'فتحت المكتبة أبوابها للزوار يوم 15/01/2025 بعد أن انتهت أعمال الصيانة التي استمرت أربعة أشهر. وقد بلغ عدد الزوار في الشهر الأول 3,482 زائرا، أي بزيادة نسبتها 12.5% على الشهر نفسه من العام الماضي.',
  'تضم المكتبة الآن أكثر من 48,000 كتاب، منها 6,150 كتابا للأطفال. ويستطيع القارئ أن يبحث عن أي كتاب من خلال البرنامج الجديد المسمى Koha، وهو برنامج حر يعمل على كل جهاز فيه متصفح مثل Firefox أو Chrome.',
  'لا تأخذ المكتبة أي رسوم من الطلاب، أما الآخرون فيدفعون 5 دنانير في السنة. ولأن الإقبال كبير، قررت الإدارة أن تفتح القاعة الكبرى حتى الساعة 21:30 في أيام الأحد والثلاثاء والخميس.',
  'نظمت المكتبة سبع ندوات حضرها 640 شخصا، وكانت أكثرها إقبالا ندوة عن تاريخ الخط العربي، شارك فيها ثلاثة من الأساتذة المعروفين، وعرضت فيها لوحات قديمة تعود إلى القرن التاسع عشر.',
  'وتأمل الإدارة أن تصل في عام 2026 إلى هدفها، وهو أن يكون في كل حي من أحياء المدينة ركن صغير للقراءة. للأسئلة يمكن الاتصال بالرقم 555-0142 أو الكتابة إلى library@example.org قبل نهاية شهر آذار.',
];

export function madePage(font) {
  const [title, ...paragraphs] = madeText;
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>
    body { font: 13pt '${font}'; line-height: 1.7; margin: 0 }
    h1 { font-size: 18pt }
  </style><h1>${title}</h1>${paragraphs.map((one) => `<p>${one}</p>`).join('')}</html>`;
}

if (process.argv[1] === import.meta.filename) {
  mkdirSync(`${spike}/made`, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium' });
  const page = await browser.newPage();
  for (const [at, font] of madeFonts.entries()) {
    await page.setContent(madePage(font));
    const used = await page.evaluate((name) => document.fonts.check(`12px '${name}'`), font);
    const margin = { top: '25mm', bottom: '25mm', left: '22mm', right: '22mm' };
    writeFileSync(`${spike}/made/made${at + 1}.pdf`, await page.pdf({ format: 'A4', margin }));
    console.log(font, used ? 'is installed' : 'IS NOT INSTALLED');
  }
  await browser.close();
}
