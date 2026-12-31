import { createServer, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page, type Route } from '@playwright/test';
import { createTranslator, type Locale } from '@pdf-tools/i18n';
import { QUIET_LIMIT } from '../packages/pdf-core/src/load-file.ts';
import { READ } from './scan-ui.ts';
import { filesFor } from './tool-files.ts';
import { chooseFiles, mergePages, openTool, pdfFile, toolPages } from './frame.ts';

/** What a visitor with a poor line sees when the page is there and a file that the tool needs is not. */

const ENGINE = /\/assets\/mupdf-wasm[^/]*\.wasm$/;
const WORKER = /\/assets\/worker[^/]*\.js$/;
const FONT = /\/assets\/[^/]*\.ttf$/;
/** Everything that a tool asks for by itself, once its page is there. */
const ANY = /\/assets\/(worker[^/]*\.js|[^/]*\.wasm|[^/]*\.ttf)$/;

const partsOf = (frame: Frame, locale: Locale) => {
  const t = createTranslator(locale);
  return {
    message: frame.getByRole('alert').getByText(t('tool.notStarted'), { exact: true }),
    retry: frame.getByRole('button', { name: t('tool.retry'), exact: true }),
    loading: frame.getByText(t('files.loading'), { exact: true }),
    files: frame.locator('[data-file]'),
    open: frame.locator('[data-file=ready]'),
    start: frame.locator('[data-action=start]'),
  };
};

/** Something is wrong with every file of a kind until the line is back. Says how often each was asked for. */
async function spoil(page: Page, files: RegExp, how: (route: Route) => Promise<unknown>) {
  let isSpoilt = true;
  const asked: string[] = [];
  await page.route(files, async (route) => {
    asked.push(new URL(route.request().url()).pathname);
    if (isSpoilt) await how(route);
    else await route.fallback();
  });
  return {
    asked,
    mend: () => {
      isSpoilt = false;
    },
  };
}
/** Neither an answer nor an error. */
const hold = () => Promise.resolve();
const breakOff = (route: Route) => route.abort('connectionreset');
const cutOff = async (route: Route) => {
  const response = await route.fetch();
  const body = await response.body();
  await route.fulfill({ response, body: body.subarray(0, Math.floor(body.length / 2)) });
};
const fail = (route: Route) =>
  route.fulfill({ status: 503, contentType: 'text/html', body: 'Busy' });

/** Lets the time pass that the tool waits for a file, both times. */
async function wait(page: Page, frame: Frame, locale: Locale = 'en'): Promise<void> {
  const { retry } = partsOf(frame, locale);
  await expect(async () => {
    await page.clock.fastForward(QUIET_LIMIT / 3);
    await expect(retry).toBeVisible({ timeout: 200 });
  }).toPass({ timeout: 30_000 });
}

for (const { path, locale } of mergePages) {
  test(`${path} says that the engine did not arrive, and opens the files that wait with the next try @cross`, async ({
    page,
  }) => {
    await page.clock.install();
    const { mend, asked } = await spoil(page, ENGINE, hold);
    const frame = await openTool(page, path);
    const { message, retry, loading, files, open, start } = partsOf(frame, locale);
    await expect(loading).toBeVisible();
    await expect(retry).toBeHidden();
    await wait(page, frame, locale);
    // The frame makes room for both, on every screen.
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(message).toBeInViewport({ ratio: 1 });
      await expect(retry).toBeInViewport({ ratio: 1 });
    }
    await expect(loading).toBeHidden();
    // Once more by itself, and no more.
    expect(asked).toHaveLength(2);

    // Choosing files asks again as well. They are told in the same words, once for all of them.
    await frame
      .locator('input[type=file]')
      .setInputFiles([pdfFile('first.pdf', 2), pdfFile('second.pdf', 3)]);
    await expect(message).toBeHidden();
    await expect(files).toHaveCount(2);
    await wait(page, frame, locale);
    await expect(message).toHaveCount(1);
    await expect(start).toBeDisabled();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    mend();
    await retry.focus();
    await page.keyboard.press('Enter');
    await expect(retry).toBeHidden();
    await expect(open).toHaveCount(2, { timeout: 30_000 });
    await start.click();
    await expect(frame.locator('#tool a[download]').first()).toBeVisible();
  });
}

for (const [what, how] of [
  ['breaks off', breakOff],
  ['is cut off', cutOff],
  ['comes with an error', fail],
] as const) {
  for (const [name, file] of [
    ['engine', ENGINE],
    ['script of the worker', WORKER],
    ['font', FONT],
  ] as const) {
    test(`a ${name} that ${what} is asked for once more, then said, then loaded @cross`, async ({
      page,
    }) => {
      const { mend, asked } = await spoil(page, file, how);
      const path = toolPages.find(({ id, locale }) => id === 'sign' && locale === 'en')?.path;
      const frame = await openTool(page, path);
      const { message, retry, open } = partsOf(frame, 'en');
      await expect(message).toBeVisible({ timeout: 20_000 });
      const times = asked.filter((url) => url === asked[0]).length;
      expect(times).toBe(2);
      mend();
      await retry.click();
      await expect(message).toBeHidden();
      await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
      await expect(open).toHaveCount(1);
    });
  }
}

test('one failure of a file is not even noticed @cross', async ({ page }) => {
  let failed = 0;
  await page.route(ENGINE, async (route) => {
    if (failed++ === 0) await route.abort('connectionreset');
    else await route.fallback();
  });
  const frame = await openTool(page);
  const { retry, open } = partsOf(frame, 'en');
  await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
  await expect(open).toHaveCount(1, { timeout: 20_000 });
  await expect(retry).toBeHidden();
  expect(failed).toBe(2);
});

/** Hands out the engine piece by piece, when the test says so. */
async function slowly(page: Page) {
  const responses: ServerResponse[] = [];
  let bytes = Buffer.alloc(0);
  let sent = 0;
  const server = createServer((_request, response) => {
    responses.push(response);
    response.writeHead(200, {
      'content-type': 'application/wasm',
      'content-length': bytes.length,
      'access-control-allow-origin': '*',
      'cross-origin-resource-policy': 'cross-origin',
    });
    response.flushHeaders();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  await page.route(ENGINE, async (route) => {
    if (bytes.length === 0) bytes = Buffer.from(await (await route.fetch()).body());
    await route.continue({ url: `http://127.0.0.1:${String(port)}/` });
  });
  return {
    times: () => responses.length,
    send(share: number) {
      const to = Math.floor(bytes.length * share);
      responses.at(-1)?.write(bytes.subarray(sent, to));
      sent = to;
      if (share === 1) responses.at(-1)?.end();
    },
    end: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

// Only Chromium lets a test answer from another address, which the policy of the page forbids.
test('a slow line that still brings bytes is not a failed one', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the policy of the page forbids the other address there');
  await page.clock.install();
  const line = await slowly(page);
  try {
    const frame = await openTool(page);
    const { retry, open } = partsOf(frame, 'en');
    await expect.poll(line.times).toBe(1);
    await frame.locator('input[type=file]').setInputFiles([pdfFile('report.pdf', 2)]);
    for (let part = 1; part <= 6; part++) {
      line.send(part / 6);
      // The page hears of the bytes from its worker.
      await page.waitForTimeout(700);
      if (part < 6) await page.clock.fastForward(QUIET_LIMIT - 2000);
    }
    await expect(open).toHaveCount(1, { timeout: 30_000 });
    await expect(retry).toBeHidden();
    expect(line.times()).toBe(1);
  } finally {
    line.end();
  }
});

for (const { path, id, locale } of toolPages.filter((page) => page.locale === 'en')) {
  test(`${path} says so, and then takes the files that were chosen`, async ({ page }) => {
    const { mend } = await spoil(page, ANY, breakOff);
    const frame = await openTool(page, path);
    const { message, retry, open } = partsOf(frame, locale);
    await expect(message).toBeVisible({ timeout: 20_000 });
    const files = filesFor(id);
    await frame.locator('input[type=file]').first().setInputFiles(files);
    await expect(message).toBeVisible({ timeout: 20_000 });
    mend();
    await retry.click();
    await expect(message).toBeHidden();
    // The tool that reads scans goes on by itself, and says that these pages have text.
    if (id === 'ocr') await expect(frame.locator('[data-answer=scan]')).toBeVisible(READ);
    else await expect(open).toHaveCount(files.length, { timeout: 30_000 });
  });
}
