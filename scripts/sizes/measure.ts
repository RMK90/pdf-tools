import { execFileSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadSiteConfig } from '@pdf-tools/config';
import { chromium } from '@playwright/test';
import { measureDocuments } from './documents.ts';
import { measurePictures } from './pictures.ts';

/**
 * Measures what files come to at each size that has a page of its own, and writes it where the
 * texts of those pages read it. Needs "pnpm build" first. Takes about a minute. Read the pages
 * again after a change: their words were chosen for these numbers. See docs/tools/measured-sizes.md.
 */
const folder = new URL('../../packages/i18n/src/content/measured/', import.meta.url);
const { origins } = loadSiteConfig(process.env);
const servers = [
  ['apps/web/dist', origins.shell],
  ['apps/tool-frame/dist', origins.tool],
].map(([dist = '', origin = '']) =>
  spawn(process.execPath, ['scripts/static-server/serve.ts', dist, new URL(origin).port], {
    stdio: 'inherit',
  }),
);
const browser = await chromium.launch();
try {
  // Side by side: the documents take over a minute, and the pictures half of that.
  const [pictures, documents] = await Promise.all([
    measurePictures(browser, origins.shell),
    measureDocuments(),
  ]);
  write('pictures.json', pictures);
  write('documents.json', documents);
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}

function write(name: string, data: object): void {
  const file = fileURLToPath(new URL(name, folder));
  writeFileSync(file, JSON.stringify(data));
  execFileSync(process.execPath, ['node_modules/prettier/bin/prettier.cjs', '--write', file]);
  console.log(`Wrote ${name}`);
}
