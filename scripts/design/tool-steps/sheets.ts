import { chromium } from '@playwright/test';
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

/**
 * Puts the steps of each tool beside one another in one picture, from the folder that "scripts/design/tool-steps/steps.ts" filled:
 *
 *   node scripts/design/tool-steps/sheets.ts --from=<folder> [--out=<folder>/sheets] [--width=390] [--tool=crop,split]
 */
const { values } = parseArgs({
  options: {
    from: { type: 'string', default: 'tool-steps' },
    out: { type: 'string' },
    width: { type: 'string', default: '390' },
    tool: { type: 'string' },
  },
});
const out = values.out ?? path.join(values.from, 'sheets');
mkdirSync(out, { recursive: true });
const tools = values.tool?.split(',') ?? readdirSync(values.from);
const isPhone = values.width === '390';
const across = isPhone ? { one: 390, columns: 5 } : { one: 800, columns: 3 };
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: across.columns * (across.one + 10) + 10, height: 900 },
});
// A page of the disk may show pictures of the disk.
await page.goto(pathToFileURL(path.resolve('scripts/design/tool-steps/sheets.html')).href);
for (const tool of tools) {
  if (tool === 'sheets' || tool.endsWith('.json')) continue;
  const folder = path.resolve(values.from, tool);
  const pictures = readdirSync(folder).filter(
    (file) => file.startsWith(`${values.width}-`) && file.endsWith('.png'),
  );
  const figures = pictures
    .sort()
    .map(
      (file) =>
        `<figure><figcaption>${file}</figcaption><img width="${String(across.one)}" src="${pathToFileURL(path.join(folder, file)).href}"></figure>`,
    );
  await page.evaluate(`document.body.innerHTML = ${JSON.stringify(figures.join(''))}`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(out, `${tool}-${values.width}.png`), fullPage: true });
}
await browser.close();
