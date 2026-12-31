import { expect, test, type Frame } from '@playwright/test';
import { countLine, createTranslator, longDate, toolContent } from '@pdf-tools/i18n';
import { chooseFiles, download, openTool, pdfFile, press, resultLink, toolFrame } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { openPdf, pageNumbers, rotations } from './pages-ui.ts';
import { otherLocales, pages } from './site.ts';
import { READ, scan, scanFile } from './scan-ui.ts';
import { filesFor } from './tool-files.ts';

/**
 * What a language has besides the checks of every page, when its tools are not tested in full: see
 * docs/TESTING.md, "A language more".
 */
const WORK = { timeout: 60_000 };
/** One tool with a list of files, one with the grid of pages, and one with a page to work on. */
const visits = ['merge', 'rotate', 'add-text'] as const;

const pageOf = (id: string, locale: string) => {
  const found = pages.find((page) => page.id === id && page.locale === locale && !page.variant);
  if (found === undefined) throw new Error(`No page "${id}" in "${locale}"`);
  return found;
};

for (const locale of otherLocales) {
  const t = createTranslator(locale);
  for (const id of visits) {
    test(`${id}, ${locale}: a first visit, from the home page to the file, sends nothing @cross`, async ({
      page,
    }) => {
      const { path } = pageOf(id, locale);
      const texts = toolContent[id];
      const labels = texts?.labels[locale];
      let frame = page.mainFrame();
      await expectNoNetwork(page, {
        async load() {
          await page.goto(`/${locale}/`);
          const link = page.locator('main [data-tool-card]').getByRole('link', {
            name: texts?.name[locale] ?? '-',
            exact: true,
          });
          await expect(link).toHaveAttribute('href', encodeURI(path));
          await link.click();
          await expect(page.locator('h1')).toHaveText(texts?.page[locale].h1 ?? '-');
          // Not opened anew: the page loads the engine by itself when it is idle, so a second
          // copy of it would sometimes ask for the engine twice (S30, S31).
          frame = await toolFrame(page);
          await chooseFiles(frame, filesFor(id));
        },
        async operate() {
          const start = frame.getByRole('button', { name: labels?.start ?? '-', exact: true });
          if (id === 'rotate') {
            await press(
              frame.getByRole('button', {
                name: t('pages.rotatePage', { number: 1 }),
                exact: true,
              }),
            );
          }
          if (id === 'add-text') {
            await press(frame.locator('.placed-layer'));
            await page.keyboard.type('Año 2027, ¡señal!');
          }
          await press(start);
          await expect(resultLink(frame)).toBeVisible(WORK);
          await expect(frame.getByText(labels?.done ?? '-').first()).toBeVisible();
          const pdf = openPdf(await download(page, frame));
          if (id === 'merge') expect(pageNumbers(pdf)).toEqual([1, 2, 3, 1, 2, 3, 4]);
          if (id === 'rotate') expect(rotations(pdf)).toEqual([90, 0, 0, 0, 0, 0, 0, 0]);
          if (id === 'add-text') {
            expect(pdf.loadPage(0).toStructuredText('').asText()).toContain('Año 2027, ¡señal!');
          }
        },
      });
    });
  }

  // The names of the tabs are the longest in these languages.
  test(`edit-pdf, ${locale}: every tab is in view on a phone, in one line`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const frame = await openTool(page, pageOf('edit-pdf', locale).path);
    await chooseFiles(frame, [pdfFile('report.pdf', 2)]);
    await expect(frame.locator('.stage[data-drawn=true]')).toBeVisible(WORK);
    const tabs = await frame.getByRole('tab').all();
    expect(tabs).toHaveLength(5);
    for (const one of tabs) await expect(one).toBeInViewport({ ratio: 1 });
    const boxes = await Promise.all(tabs.map((one) => one.boundingBox()));
    expect(new Set(boxes.map((box) => Math.round(box?.y ?? -1))).size).toBe(1);
  });

  test(`header-footer, ${locale}: the words drawn into the file are of the language of the page`, async ({
    page,
  }) => {
    const frame = await openTool(page, pageOf('header-footer', locale).path);
    await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
    for (const name of ['header.start.date', 'header.start.count'] as const) {
      await press(frame.getByRole('button', { name: t(name), exact: true }));
    }
    await press(frame.locator('[data-action=start]'));
    await expect(resultLink(frame)).toBeVisible(WORK);
    const pdf = openPdf(await download(page, frame));
    const text = pdf.loadPage(1).toStructuredText('').asText();
    expect(text).toContain(longDate(locale, new Date()));
    expect(text).toContain(countLine(locale, 2, 3));
  });

  const tools = pages.filter((page) => page.locale === locale && page.tool && !page.variant);
  for (const { id, path } of tools) {
    test(`${path}: with a file, every label fits a window of 320 pixels @once`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const frame = await openTool(page, path);
      if (id === 'ocr') {
        await expect(frame.locator('.scan-languages')).toBeVisible();
        expect(await cutOff(frame)).toEqual([]);
        await frame.locator('input[type=file]').setInputFiles([await scanFile([scan('english')])]);
        await expect(frame.locator('.job[data-result]')).toBeVisible(READ);
        expect(await cutOff(frame)).toEqual([]);
        return;
      }
      await chooseFiles(frame, filesFor(id));
      const start = frame.locator('[data-action=start]');
      await expect(start).toBeVisible(WORK);
      await frame.locator('details').evaluateAll((folds) => {
        for (const fold of folds) (fold as HTMLDetailsElement).open = true;
      });
      expect(await cutOff(frame)).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
      if (await start.isDisabled()) return;
      await press(start);
      // Some tools first ask for more, such as a password. They say so in words that must fit too.
      const done = frame.getByText(
        id === 'repair' ? t('repair.title.sound') : (toolContent[id]?.labels[locale].done ?? '-'),
      );
      const answers = done.or(
        frame.locator('[role=alert]:not(:empty), .problem:not(:empty), .diff'),
      );
      await expect(answers.filter({ visible: true }).first()).toBeVisible();
      expect(await cutOff(frame)).toEqual([]);
    });
  }
}

/** The words that reach out of the window, of their control, or of a box that hides the rest. */
const cutOff = (frame: Frame) =>
  frame.evaluate(() => {
    const slack = 1.5;
    const found = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      const text = node.textContent?.trim() ?? '';
      // The name of a file is shortened on purpose.
      if (text === '' || !parent?.checkVisibility({ visibilityProperty: true })) continue;
      if (parent.closest('[data-name], bdi, .visually-hidden, script, style, option')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const { left, right, width } = range.getBoundingClientRect();
      if (width === 0) continue;
      // Left to screen readers.
      if (getComputedStyle(parent).clipPath === 'inset(50%)') continue;
      const isOutside = (box: { left: number; right: number }) =>
        left < box.left - slack || right > box.right + slack;
      let isCut = false;
      let canScroll = false;
      for (let box: Element | null = parent; box && !isCut; box = box.parentElement) {
        const { overflowX } = getComputedStyle(box);
        // What scrolls can be reached.
        canScroll = overflowX === 'auto' || overflowX === 'scroll';
        if (canScroll) break;
        if (overflowX !== 'visible' || box.matches('button, label, a')) {
          isCut = isOutside(box.getBoundingClientRect());
        }
      }
      const isBeside = !canScroll && isOutside({ left: 0, right: window.innerWidth });
      if (isCut || isBeside) found.add(text);
    }
    // A field that its neighbours leave no room is no use either.
    for (const field of document.querySelectorAll('input[type=text], input:not([type])')) {
      // Those of a form lie on its page, as small as it draws them.
      if (field.closest('.stage')) continue;
      const { width } = field.getBoundingClientRect();
      if (width > 1 && width < 80) found.add(`a field of ${String(Math.round(width))} pixels`);
    }
    return [...found];
  });

/** A line may break after any hyphen, and so left "PDF-" at the end of the first line (S31). */
for (const width of [320, 768, 1280]) {
  test(`no German heading breaks inside a word such as "PDF-Tools", ${String(width)} pixels wide`, async ({
    page,
  }) => {
    test.skip(!otherLocales.includes('de'), 'this build has no German');
    await page.setViewportSize({ width, height: 800 });
    for (const id of ['home', 'merge', 'fill-form', 'flatten']) {
      await page.goto(pageOf(id, 'de').path);
      const words = await page.locator('h1, h2, h3').evaluateAll((headings) =>
        headings.flatMap((heading) => {
          const text = heading.textContent;
          const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
          const nodes: Node[] = [];
          while (walker.nextNode()) nodes.push(walker.currentNode);
          return [...text.matchAll(/PDF-\p{L}+/gu)].map(([word]) => {
            const node = nodes.find((one) => one.textContent?.includes(word));
            if (node === undefined) return { word, lines: 0 };
            const range = document.createRange();
            const start = node.textContent?.indexOf(word) ?? 0;
            range.setStart(node, start);
            range.setEnd(node, start + word.length);
            const tops = [...range.getClientRects()].map(({ top }) => Math.round(top));
            return { word, lines: new Set(tops).size };
          });
        }),
      );
      expect(words.filter(({ lines }) => lines !== 1)).toEqual([]);
      if (id === 'home') expect(words.length).toBeGreaterThan(0);
    }
  });
}
