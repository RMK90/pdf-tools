import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit, type Frame, type Page } from '@playwright/test';
import { answers, forms, typedDates } from './forms.ts';

/**
 * Fills the made forms in our own tool "Fill in a PDF form" as it is built, in three browsers:
 * pnpm build, then node scripts/spikes/forms/our-tool.ts <folder>
 * Needs the files of make.ts in <folder>/made. SHELL_ORIGIN and TOOL_ORIGIN as for the browser tests.
 */
const folder = process.argv[2] ?? '';
const shell = process.env.SHELL_ORIGIN ?? 'http://localhost:4321';
const tool = process.env.TOOL_ORIGIN ?? 'http://localhost:4322';
const servers = (
  [
    ['web', shell],
    ['tool-frame', tool],
  ] as const
).map(([app, origin]) =>
  spawn(
    process.execPath,
    ['scripts/static-server/serve.ts', `apps/${app}/dist`, new URL(origin).port],
    { stdio: 'ignore' },
  ),
);
try {
  await new Promise((done) => setTimeout(done, 2500));
  for (const [name, kind] of Object.entries({ chromium, firefox, webkit })) {
    const out = path.join(folder, `ours-${name}`);
    mkdirSync(out, { recursive: true });
    const browser = await kind.launch();
    console.log(name, browser.version());
    try {
      for (const form of ['kinds-en', 'kinds-ar', 'sums', 'dates', 'order-none']) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
        const said = await fill(page, form, out).catch((error: unknown) =>
          String(error).slice(0, 400),
        );
        console.log(`  ${form}: ${said}`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  for (const server of servers) server.kill();
}

async function fill(page: Page, form: string, out: string): Promise<string> {
  await page.goto(`${shell}/en/fill-pdf-form/`).catch(() => undefined);
  await page
    .frameLocator('#tool-frame iframe')
    .locator('input[type=file]')
    .first()
    .waitFor({ state: 'attached' });
  const frame = page.frames().find((one) => one.url().startsWith(tool)) as Frame;
  await frame
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: `${form}.pdf`,
      mimeType: 'application/pdf',
      buffer: readFileSync(path.join(folder, 'made', `${form}.pdf`)),
    });
  await frame.locator('.stage[data-drawn=true]').waitFor();
  const fields = forms[form]?.pages[0]?.fields ?? [];
  const field = (id: string) =>
    frame.locator(`[data-field="${fields.find((one) => one.id === id)?.name ?? id}"]`);
  const shown = await frame.locator('.form-control').count();
  if (form.startsWith('kinds')) {
    await field('name').fill(form.endsWith('ar') ? answers.arabic : answers.latin);
    await field('own').fill(answers.arabic);
    await field('address').fill(answers.lines);
    await field('postcode').fill(answers.postcode);
    await field('birth').fill(answers.birth);
    await field('amount').fill(answers.amount);
    await field('pin').fill(answers.pin);
    await field('agree').click();
    await field('size').nth(1).click();
    await field('country').selectOption({ index: 2 });
    await field('languages').selectOption([{ index: 2 }]);
  } else if (form === 'sums') {
    const typed = {
      quantity1: '2',
      price1: '10.50',
      quantity2: '1',
      price2: '99.99',
      quantity3: '3',
      price3: '0.1',
    };
    for (const [id, text] of Object.entries(typed)) await field(id).fill(text);
  } else if (form === 'dates') {
    for (const [id, text] of Object.entries(typedDates)) await field(id).fill(text);
  } else {
    await frame.locator('.form-control').first().focus();
    for (let at = 1; at <= 6; at++) {
      await page.keyboard.type(String(at));
      await page.keyboard.press('Tab');
    }
  }
  await page.screenshot({ path: path.join(out, `${form}.png`) });
  await frame.locator('[data-action=start]').click();
  const link = frame.locator('.job a[download]').first();
  await link.waitFor();
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  const file = await download.path();
  writeFileSync(path.join(out, `${form}.pdf`), readFileSync(file));
  return `saved, offers ${String(shown)} controls`;
}
