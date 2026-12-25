import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, devices, firefox, webkit } from '@playwright/test';
import { generatePdf, writeFile } from '../../../fixtures/pdf.ts';
import { rendererPeak } from '../../bench/memory.ts';

/**
 * Times the prototypes of S21 in real browsers.
 *   node scripts/spikes/phase2/measure.ts <folder> build
 *   node scripts/spikes/phase2/measure.ts <folder> <chromium|firefox|webkit|mobile> <port> <sizes>
 */
const [folder = '', what = '', port = '4501', sizes = '1,10,100'] = process.argv.slice(2);
const here = fileURLToPath(new URL('.', import.meta.url));
const repo = path.join(here, '../../..');
const MB = 1_000_000;
const PAGES: Readonly<Record<string, number>> = { 1: 10, 10: 50, 60: 120, 100: 200, text: 2000 };
const file = (size: string, kind: string) => path.join(folder, `${size}-${kind}.pdf`);

if (what === 'build') {
  const require = createRequire(path.join(repo, 'apps/tool-frame/package.json'));
  const vite = (await import(pathToFileURL(require.resolve('vite')).href)) as {
    build: (options: object) => Promise<unknown>;
  };
  const fonts = createRequire(path.join(repo, 'packages/pdf-core/package.json'));
  const resolver = {
    name: 'fonts-of-the-engine',
    enforce: 'pre',
    resolveId: (id: string) =>
      id.startsWith('@expo-google-fonts/')
        ? `${fonts.resolve(id.replace('?url', ''))}?url`
        : undefined,
  };
  await vite.build({
    root: here,
    configFile: false,
    logLevel: 'error',
    worker: { format: 'es', plugins: () => [resolver] },
    plugins: [resolver],
    build: {
      target: 'esnext',
      outDir: path.join(folder, 'site'),
      emptyOutDir: true,
      assetsInlineLimit: 0,
      rolldownOptions: { input: path.join(here, 'measure.html') },
    },
  });
  for (const [size, pages] of Object.entries(PAGES)) {
    writeFile(
      file(size, 'a'),
      generatePdf(
        size === 'text'
          ? { kind: 'text', pages }
          : { kind: 'mixed', pages, bytes: Number(size) * MB },
      ),
    );
    const bytes = readFileSync(file(size, 'a'));
    const cut = bytes.lastIndexOf('xref\n0 ');
    writeFileSync(file(size, 'damaged'), bytes.subarray(0, cut));
    // One digit on one page.
    bytes.write('X', bytes.indexOf('page 5 line 2:') + 12);
    writeFileSync(file(size, 'b'), bytes);
  }
} else {
  const isMobile = what === 'mobile';
  const type = { chromium, firefox, webkit, mobile: chromium }[what];
  if (type === undefined) throw new Error(`No browser "${what}"`);
  const server = spawn(
    process.execPath,
    [path.join(repo, 'scripts/static-server/serve.ts'), path.join(folder, 'site'), port],
    { stdio: 'ignore' },
  );
  try {
    for (const size of sizes.split(','))
      for (const job of ['bates', 'redact', 'redact-all', 'repair', 'compare', 'text']) {
        const browser = await type.launch();
        try {
          const page = await browser.newPage(isMobile ? devices['Pixel 7'] : {});
          for (let tries = 0; ; tries++) {
            try {
              await page.goto(`http://localhost:${port}/measure.html`);
              break;
            } catch (error) {
              if (tries > 40) throw error;
              await new Promise((resolve) => setTimeout(resolve, 100));
            }
          }
          await page.setInputFiles(
            'input',
            job === 'compare'
              ? [file(size, 'a'), file(size, 'b')]
              : [file(size, job === 'repair' ? 'damaged' : 'a')],
          );
          if (isMobile)
            await (
              await page.context().newCDPSession(page)
            ).send('Emulation.setCPUThrottlingRate', { rate: 4 });
          const answer = await Promise.race([
            page.evaluate<{
              result?: { times: Record<string, number>; memory: number; result: string };
              error?: string;
              stall?: number;
            }>(
              `runSpike('${job}', '${isMobile ? 'page' : 'worker'}').catch((error) => ({ error: String(error).slice(0, 200) }))`,
            ),
            new Promise<{ error: string; result?: undefined; stall?: undefined }>((resolve) =>
              setTimeout(() => {
                resolve({ error: 'more than 45 s' });
              }, 45_000),
            ),
          ]);
          const peak = type === chromium ? ((await rendererPeak(browser)) ?? 0) / MB : undefined;
          const { times = {}, memory = 0, result = answer.error ?? '' } = answer.result ?? {};
          const total = Object.values(times).reduce((sum, own) => sum + own, 0);
          console.log(
            `| ${[
              what,
              size,
              job,
              (total / 1000).toFixed(2),
              Object.entries(times)
                .map(([name, own]) => `${name} ${own.toFixed(0)}`)
                .join(', '),
              (memory / MB).toFixed(0),
              peak?.toFixed(0) ?? '-',
              answer.stall?.toFixed(0) ?? '-',
              result,
            ].join(' | ')} |`,
          );
        } finally {
          await browser.close();
        }
      }
  } finally {
    server.kill();
  }
}
