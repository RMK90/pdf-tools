import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { RECORD_STALLS, saveStallTrace, type TraceFile } from '../scripts/bench/trace.ts';

test('a benchmark that stalls for too long leaves a trace of what ran meanwhile', async ({
  page,
}, info) => {
  await page.addInitScript(RECORD_STALLS);
  // Not a page of the site: its policy, rightly, allows no worker made up on the spot.
  const address = 'http://localhost:4321/blank-for-a-test';
  await page.route(address, (route) => route.fulfill({ contentType: 'text/html', body: '<p>' }));
  await page.goto(address);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const worker = new Worker(
          URL.createObjectURL(new Blob(['onmessage = () => postMessage({ name: "answer" })'])),
        );
        worker.addEventListener('message', () => {
          const end = performance.now() + 250;
          while (performance.now() < end);
          // Long enough for the clock of the recorder to notice.
          setTimeout(resolve, 60);
        });
        setTimeout(() => {
          worker.postMessage({ name: 'ask' });
        }, 60);
      }),
  );
  const folder = info.outputPath('traces');
  const at = { folder, name: 'WebKit, a grid', budget: 100 };

  expect(await saveStallTrace(page.mainFrame(), { ...at, stall: 100 })).toBeUndefined();
  expect(existsSync(folder)).toBe(false);

  const file = await saveStallTrace(page.mainFrame(), { ...at, stall: 240 });
  expect(file).toMatch(/webkit-a-grid-240ms.*\.json$/);
  const { traceEvents } = JSON.parse(readFileSync(file ?? '', 'utf8')) as TraceFile;
  const longest = (name: string) =>
    Math.max(...traceEvents.filter((event) => event.name === name).map(({ dur }) => dur / 1000));
  expect(longest('no reaction')).toBeGreaterThan(150);
  expect(longest('on message: answer')).toBeGreaterThan(200);
  expect(longest('send: ask')).toBeGreaterThanOrEqual(0);
});
