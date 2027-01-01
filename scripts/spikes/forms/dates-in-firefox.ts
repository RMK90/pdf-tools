import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { firefox } from '@playwright/test';
import { typedDates } from './forms.ts';

/**
 * What a date field of our form is in Firefox, with the browser in two languages:
 * node scripts/spikes/forms/dates-in-firefox.ts <folder with made/>
 */
const file = pathToFileURL(path.join(process.argv[2] ?? '', 'made', 'dates.pdf')).href;
for (const locale of ['en-US', 'en-GB']) {
  const browser = await firefox.launch({ firefoxUserPrefs: { 'pdfjs.disabled': false } });
  const page = await browser.newPage({ locale, viewport: { width: 1000, height: 1500 } });
  await page.goto(file);
  await page.waitForTimeout(2500);
  for (const [name, text] of Object.entries(typedDates)) {
    const field = page.locator(`input[name="${name}"]`);
    const before = await field.getAttribute('type');
    await field.click({ position: { x: 12, y: 12 } });
    await page.waitForTimeout(300);
    const open = await field.getAttribute('type');
    await page.keyboard.type(text, { delay: 90 });
    await page.keyboard.press('Tab');
    await page.mouse.click(60, 1000);
    await page.waitForTimeout(700);
    console.log(
      `${locale} ${name}: typed ${text}, input of type ${String(before)}, when open ${String(open)}, shows ${await field.inputValue()}`,
    );
  }
  await browser.close();
}
