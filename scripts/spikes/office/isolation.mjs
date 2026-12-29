import { chromium, firefox, webkit } from '@playwright/test';
import path from 'node:path';
import { ISOLATION, serve, toolHeaders } from './server.mjs';

/**
 * Is a frame like ours isolated, and does a thread really run in it? For each browser, each way to
 * ask, and each sandbox. Takes under a minute. Usage: node scripts/spikes/office/isolation.mjs
 */
const here = import.meta.dirname;
const OURS = 'allow-scripts allow-same-origin allow-downloads';
const SANDBOXES = {
  ours: ` sandbox="${OURS}"`,
  opaque: ' sandbox="allow-scripts allow-downloads"',
  none: '',
};
const body = '<!doctype html><p id="result"></p>';
const script = '<script defer src="/pages/isolation.js"></script>';

const only = process.argv[2]?.split(',');
const rows = [];
for (const type of [chromium, firefox, webkit]) {
  if (only && !only.includes(type.name())) continue;
  const browser = await type.launch(
    // The full browser and not its headless shell: the shell has fewer processes per site.
    type === chromium ? { channel: 'chromium' } : {},
  );
  console.log(`# ${type.name()} ${browser.version()}`);
  for (const isolation of Object.keys(ISOLATION)) {
    // An ad stands for anything on the page that does not opt in to isolation.
    const ad = await serve({
      mounts: {},
      pages: { '/ad': '<!doctype html><script>parent.postMessage("ad", "*")</script>' },
      headers: () => ({}),
    });
    let shell;
    const tool = await serve({
      mounts: { '/pages/': path.join(here, 'pages') },
      pages: { '/': body + script },
      headers: () => toolHeaders(shell?.origin ?? "'none'", isolation),
    });
    for (const embedder of isolation === 'classic' ? ['none', 'classic'] : ['none']) {
      for (const [sandbox, attribute] of Object.entries(SANDBOXES)) {
        shell = await serve({
          mounts: {},
          pages: {
            '/': `<!doctype html><script>said = []; onmessage = (e) => said.push(e.data)</script>
              <iframe src="${ad.origin.replace('localhost', '127.0.0.1')}/ad"></iframe>
              <iframe src="${tool.origin}/"${attribute}></iframe>`,
          },
          headers: () => ISOLATION[embedder],
        });
        const page = await browser.newPage();
        await page.goto(shell.origin);
        await page
          .waitForFunction(() => globalThis.said.some((each) => each !== 'ad'), null, {
            timeout: 15e3,
          })
          .catch(() => undefined);
        const said = await page.evaluate(() => globalThis.said);
        const text = said.find((each) => each !== 'ad');
        const row = {
          browser: type.name(),
          toolHeader: isolation,
          shellHeader: embedder,
          sandbox,
          ad: said.includes('ad'),
          ...(text ? JSON.parse(text) : { crossOriginIsolated: 'the frame did not load' }),
        };
        rows.push(row);
        console.log(JSON.stringify(row));
        await page.close();
        shell.close();
      }
    }
    // The tool as a page of its own, without the shell and without ads.
    const page = await browser.newPage();
    await page.goto(tool.origin);
    await page.waitForFunction(() => document.querySelector('#result').textContent, null, {
      timeout: 15e3,
    });
    const row = {
      browser: type.name(),
      toolHeader: isolation,
      shellHeader: 'own page',
      ...JSON.parse(await page.textContent('#result')),
    };
    rows.push(row);
    console.log(JSON.stringify(row));
    await page.close();
    tool.close();
    ad.close();
  }
  await browser.close();
}
