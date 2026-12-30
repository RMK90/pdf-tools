import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

/**
 * Takes the picture of all icons for "docs/design/icons.png", from the page that staging has, in the
 * order of the registry. Run it after a change of "packages/tools/src/icons.ts".
 *
 *   pnpm build && node scripts/design/icons.ts [file]
 */
const file =
  process.argv[2] ?? fileURLToPath(new URL('../../docs/design/icons.png', import.meta.url));
const PORT = '4503';
const server = spawn(process.execPath, ['scripts/static-server/serve.ts', 'apps/web/dist', PORT], {
  stdio: ['ignore', 'inherit', 'inherit'],
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    colorScheme: 'light',
    viewport: { width: 1280, height: 900 },
  });
  const address = `http://localhost:${PORT}/en/tool-icons/`;
  // The server needs a moment to start.
  for (let tries = 0; ; tries++) {
    try {
      await page.goto(address, { waitUntil: 'networkidle' });
      break;
    } catch (error) {
      if (tries === 20) throw error;
      await page.waitForTimeout(250);
    }
  }
  await page.locator('[data-icons]').screenshot({ path: file });
  console.log(file);
} finally {
  await browser.close();
  server.kill();
}
