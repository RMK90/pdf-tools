import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { readSettings } from '../deploy/targets.ts';
import { digest, pictures, PICTURES, type Recorded } from './picture-pages.ts';

/**
 * Makes the icons and the pictures for sharing, for the name in scripts/deploy/production.env. They are
 * committed: a build needs no browser, and is the same on every computer.
 */
const { SITE_NAME: name } = readSettings();
if (name === undefined) throw new Error('SITE_NAME is not set in production.env');

mkdirSync(PICTURES, { recursive: true });
const browser = await chromium.launch();
try {
  const made = await Promise.all(
    pictures(name).map(async ({ id, width, height, html, transparent = false }) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.setContent(html);
      await page.evaluate('document.fonts.ready.then(() => undefined)');
      const file = await page.screenshot({ omitBackground: transparent });
      writeFileSync(new URL(`${id}.png`, PICTURES), file);
      return [id, { source: digest(html), file: digest(file) }] as const;
    }),
  );
  const recorded: Recorded = { name, pictures: Object.fromEntries(made) };
  writeFileSync(new URL('pictures.json', PICTURES), `${JSON.stringify(recorded, null, 2)}\n`);
} finally {
  await browser.close();
}
