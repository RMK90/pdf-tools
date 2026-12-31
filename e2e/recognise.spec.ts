import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type {} from '../apps/tool-frame/src/recognise/lab-api.ts';
import type { RecogniserLanguage } from '../apps/tool-frame/src/recognise/languages.ts';
import { scanPdf, scans } from '../fixtures/scans.ts';
import { recognisedProblems, type RecognisedText } from '../packages/reading/src/index.ts';
import { poolSize } from '../apps/tool-frame/src/recognise/pool.ts';
import { goldenOrigin } from '../playwright.config.ts';
import { expectNoNetwork } from './no-network.ts';

/**
 * Text recognition on a page of its own, without the tool that uses it (docs/tools/recognition.md, and
 * "ocr.spec.ts" for the tool). It is built with the golden suite and has the headers of the tool origin,
 * so also its policy.
 */
const origin = process.env.RECOGNISE_ORIGIN ?? goldenOrigin;

async function open(page: Page): Promise<void> {
  await page.goto(`${origin}/recognise.html`);
  await page.waitForFunction(() => 'recogniseLab' in globalThis);
}
const load = (page: Page, languages: readonly RecogniserLanguage[]) =>
  page.evaluate((wanted) => globalThis.recogniseLab.load(wanted), languages);

async function choose(page: Page, name: string): Promise<void> {
  const scan = scans.find((one) => one.name === name);
  if (scan === undefined) throw new Error(`There is no scan "${name}"`);
  const buffer = Buffer.from(await scanPdf(scan).arrayBuffer());
  await page.setInputFiles('input', { name: 'scan.pdf', mimeType: 'application/pdf', buffer });
}
const read = (page: Page, times = 1): Promise<RecognisedText> =>
  page.evaluate((count) => globalThis.recogniseLab.read({ times: count }), times);
/** The PDF engine has a worker too, and is there from the start. */
const readers = (page: Page) => page.workers().length - 1;
const readSoFar = (page: Page) => page.evaluate(() => globalThis.recogniseLab.progress.length);

/** What Node read of the same page, see fixtures/recognised/make.ts. */
const recorded = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`../fixtures/recognised/${name}.json`, import.meta.url), 'utf8'),
  ) as RecognisedText;
/** Without the lines that are drawn on a page: only a build that makes tables of scans looks for them. */
const rounded = (text: RecognisedText) =>
  JSON.parse(
    JSON.stringify(text, (key, value: unknown) => {
      if (key === 'drawnLines') return undefined;
      return typeof value === 'number' ? Math.round(value * 100) / 100 : value;
    }),
  ) as unknown;

test('reads a page without a network, and starts again after a cancel @cross', async ({ page }) => {
  test.setTimeout(120_000);
  const asked: string[] = [];
  page.on('request', (request) => asked.push(new URL(request.url()).pathname));
  await expectNoNetwork(page, {
    site: {
      // There is no page around it.
      shell: 'http://localhost:1',
      tool: origin,
      manifest: JSON.parse(
        readFileSync(
          new URL('../apps/tool-frame/dist-golden/asset-manifest.json', import.meta.url),
          'utf8',
        ),
      ) as string[],
    },
    load: async () => {
      await open(page);
      await load(page, ['ar']);
      // The language of the page, and the small one that reads numbers.
      const languages = asked.flatMap((path) => /\/(\w+)\.traineddata/.exec(path)?.[1] ?? []);
      expect(languages.sort()).toEqual(['ara', 'fra']);
    },
    operate: async () => {
      await choose(page, 'arabic-slanted');
      const cancelled = expect(read(page, 40)).rejects.toThrow(/abort/i);
      // In the middle of the work. Before it, the reader that was loaded stays for the next try.
      await expect.poll(() => readSoFar(page), { timeout: 60_000 }).toBeGreaterThan(0);
      await page.evaluate(() => {
        globalThis.recogniseLab.cancel();
      });
      await cancelled;
      await expect.poll(() => readers(page)).toBe(0);

      const text = await read(page);
      expect(recognisedProblems(text)).toEqual([]);
      expect(rounded(text)).toEqual(recorded('arabic-slanted'));

      // The reader of ٠ to ٩ is part of the worker, so it is there too.
      await choose(page, 'arabic-digits');
      const digits = rounded(await read(page));
      expect(digits).toEqual(recorded('arabic-digits'));
      expect(JSON.stringify(digits)).toContain('١٥/٠١/٢٠١٤');
    },
  });
});

test('two languages, and a page that the file turns', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await load(page, ['ar', 'en']);
  await choose(page, 'mixed');
  expect(rounded(await read(page))).toEqual(recorded('mixed'));
  await load(page, ['ar']);
  await choose(page, 'arabic-turned');
  expect(rounded(await read(page))).toEqual(recorded('arabic-turned'));
});

test('a longer file: page after page, in order, with as many readers as the device carries', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await open(page);
  await load(page, ['en']);
  await choose(page, 'english');
  const device = await page.evaluate(() => ({
    processors: navigator.hardwareConcurrency,
    memory: (navigator as { deviceMemory?: number }).deviceMemory,
    isPhone: matchMedia('(hover: none) and (pointer: coarse)').matches,
  }));
  const count = 20;
  let most = 0;
  const reading = read(page, count);
  while ((await readSoFar(page)) < count - 1) {
    most = Math.max(most, readers(page));
    await page.waitForTimeout(50);
  }
  const text = await reading;
  expect(most).toBe(poolSize(device));
  expect(text.pages.map((one) => one.page)).toEqual(Array.from({ length: count }, (_, at) => at));
  expect(recognisedProblems(text)).toEqual([]);
  expect(await page.evaluate(() => globalThis.recogniseLab.progress)).toEqual(
    text.pages.map((_, at) => [at + 1, count]),
  );
  // Every worker is gone, and so is its memory.
  await expect.poll(() => readers(page)).toBe(0);
});

test('a reader that dies is an error code, and the next try works', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    const made: Worker[] = [];
    Object.assign(globalThis, { made });
    globalThis.Worker = class extends Worker {
      constructor(...given: ConstructorParameters<typeof Worker>) {
        super(...given);
        made.push(this);
      }
    };
  });
  await open(page);
  await load(page, ['en']);
  await choose(page, 'english');
  const failed = expect(read(page, 60)).rejects.toThrow('engine-failure');
  await expect.poll(() => readSoFar(page), { timeout: 60_000 }).toBeGreaterThan(0);
  if (browserName === 'firefox')
    // Playwright cannot enter a worker in the middle of WebAssembly there: even "1 + 1" ends the page.
    await page.evaluate(() => {
      const { made } = globalThis as unknown as { made: Worker[] };
      made.at(-1)?.dispatchEvent(new ErrorEvent('error', { message: 'The words of a page' }));
    });
  else
    await page
      .workers()
      .at(-1)
      ?.evaluate(() => {
        setTimeout(() => {
          throw new Error('The words of a page');
        });
      });
  await failed;
  await expect.poll(() => readers(page)).toBe(0);
  expect(rounded(await read(page))).toEqual(recorded('english'));
});
