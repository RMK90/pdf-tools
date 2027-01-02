import { existsSync } from 'node:fs';
import path from 'node:path';
import type { BrowserContext } from '@playwright/test';
import { productionOrigins } from '../playwright.config.ts';

/** Files of the production build, which has addresses that do not exist. */
export const production = {
  [productionOrigins.shell]: path.resolve('apps/web/dist-production'),
  [productionOrigins.tool]: path.resolve('apps/tool-frame/dist-production'),
};

/** Answers for both sites of the production build from its files. */
export async function answerForProduction(context: BrowserContext): Promise<void> {
  for (const [origin, folder] of Object.entries(production))
    await context.route(`${origin}/**`, async (route) => {
      const { pathname } = new URL(route.request().url());
      const file = path.join(folder, decodeURIComponent(pathname).replace(/\/$/, '/index.html'));
      if (existsSync(file)) await route.fulfill({ path: file });
      else await route.fulfill({ status: 404 });
    });
}
