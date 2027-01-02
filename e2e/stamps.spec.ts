import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { createTranslator, toolContent, type Locale } from '@pdf-tools/i18n';
import * as mupdf from 'mupdf';
import { fixture } from '../fixtures/index.ts';
import { writtenFonts, writtenLines } from '../fixtures/written-text.ts';
import { chooseFiles, openTool, pdfFile, resultLink, toolPages, unfold } from './frame.ts';
import { expectNoNetwork } from './no-network.ts';
import { download, openPdf, press, tick } from './pages-ui.ts';
import { toolLocales } from './site.ts';

/** Watermarks, page numbers, headers and footers, see docs/tools/stamps.md. */
const both = toolLocales;
const WORK = { timeout: 30_000 };
const ids = ['watermark', 'page-numbers', 'header-footer'] as const;

function controls(frame: Frame, locale: Locale, id: string) {
  const t = createTranslator(locale);
  const labels = toolContent[id]?.labels[locale];
  if (labels === undefined) throw new Error(`The tool "${id}" has no texts`);
  const text = (name: string) => labels.options[name]?.label ?? '';
  return {
    t,
    labels,
    start: frame.locator('[data-action=start]'),
    stage: frame.locator('.stage'),
    shown: frame.locator('[data-stamp]'),
    later: frame.locator('[data-page=later]'),
    field: (name: string) => frame.getByLabel(text(name), { exact: true }),
    choice: (name: string, choice: string) =>
      frame
        .getByRole('radiogroup', { name: text(name), exact: true })
        // Places on a page are no row of words.
        .or(frame.getByRole('group', { name: text(name), exact: true }))
        .getByRole('radio', { name: labels.options[name]?.choices?.[choice] ?? '', exact: true }),
  };
}
type Ui = ReturnType<typeof controls>;

async function open(
  page: Page,
  id: string,
  locale: Locale = 'en',
  file = pdfFile('report.pdf', 3),
) {
  const path = toolPages.find((item) => item.id === id && item.locale === locale)?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [file]);
  const ui = controls(frame, locale, id);
  await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
  await unfold(frame);
  return { frame, ui };
}

const textOf = (pdf: mupdf.PDFDocument, page: number) =>
  pdf.loadPage(page).toStructuredText('').asText();

async function save(page: Page, frame: Frame, ui: Ui) {
  await press(ui.start);
  await expect(resultLink(frame)).toBeVisible(WORK);
  const { name, bytes } = await download(page, resultLink(frame));
  return { name, pdf: openPdf(bytes), bytes };
}

/** Types into one of the six places on the page. */
async function writeAt(frame: Frame, place: string, text: string) {
  await press(frame.locator(`[data-slot=${place}]`));
  await expect(frame.locator('[data-slot-text]')).toBeFocused();
  await frame.locator('[data-slot-text]').fill(text);
}

/** Everything that was written on the page, in letters of one weight. */
function expectWeight(pdf: mupdf.PDFDocument, page: number, isBold: boolean) {
  const fonts = writtenFonts(pdf.loadPage(page));
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((font) => font.endsWith('-Bold') !== isBold)).toEqual([]);
}

/** For each tool: what is entered, and what the result has to say. */
const work: Record<
  (typeof ids)[number],
  (page: Page, frame: Frame, ui: Ui, locale: Locale, isBold: boolean) => Promise<void>
> = {
  watermark: async (page, frame, ui, locale, isBold) => {
    const word = locale === 'ar' ? 'سري' : 'Secret';
    await expect(ui.start).toBeDisabled();
    await ui.field('text').fill(word);
    await expect(ui.shown).toHaveCount(1);
    // Only the second page.
    await press(frame.getByRole('gridcell').nth(1));
    await expect(ui.shown).toHaveCount(0);
    await press(ui.later);
    await expect(ui.shown).toHaveCount(1);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-watermarked.pdf');
    expect([0, 1, 2].map((at) => textOf(pdf, at).includes(word))).toEqual([false, true, false]);
    expectWeight(pdf, 1, isBold);
  },
  'page-numbers': async (page, frame, ui, locale, isBold) => {
    await tick(ui.choice('format', locale === 'ar' ? 'words-ar' : 'of'));
    if (locale === 'ar') await tick(ui.choice('digits', 'arabic'));
    await ui.field('firstPage').fill('2');
    await ui.field('firstPage').blur();
    await expect(ui.shown).toHaveCount(0);
    await press(ui.later);
    await expect(ui.shown).toHaveCount(1);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-numbered.pdf');
    const expected = locale === 'ar' ? ['صفحة', '٢'] : ['2 / 2'];
    for (const part of expected) expect(textOf(pdf, 2)).toContain(part);
    expectWeight(pdf, 2, isBold);
    expect(textOf(pdf, 0)).toBe(textOf(openPdf(pdfFile('report.pdf', 3).buffer), 0));
  },
  'header-footer': async (page, frame, ui, locale, isBold) => {
    const title = locale === 'ar' ? 'تقرير' : 'Report';
    await expect(ui.start).toBeDisabled();
    await writeAt(frame, 'headerStart', title);
    await writeAt(frame, 'footerCenter', '{page} / {pages}');
    await expect(ui.shown).toHaveCount(2);
    const { name, pdf } = await save(page, frame, ui);
    expect(name).toBe('report-header-footer.pdf');
    for (const at of [0, 1, 2]) {
      expect(textOf(pdf, at)).toContain(title);
      expectWeight(pdf, at, isBold);
      // Read from the right in Arabic, and stored in the order it is read (D-085).
      expect(writtenLines(pdf.loadPage(at))).toContain(`${String(at + 1)} / 3`);
    }
    // The start of a line is on the right in Arabic.
    const [found] = pdf.loadPage(0).search(title, null);
    const [x = 0] = found?.[0] ?? [];
    expect(x > 300).toBe(locale === 'ar');
  },
};

for (const locale of both) {
  for (const id of ids) {
    for (const isBold of [false, true])
      test(`${id}, ${locale}, bold: ${String(isBold)}: the pages show it, without any network activity @cross`, async ({
        page,
      }) => {
        let frame = page.mainFrame();
        let ui = controls(frame, locale, id);
        await expectNoNetwork(page, {
          async load() {
            ({ frame, ui } = await open(page, id, locale));
          },
          async operate() {
            // Off until someone wants it. Its fonts are here already, or this would ask for them.
            await expect(ui.field('bold')).not.toBeChecked();
            if (isBold) await tick(ui.field('bold'));
            await work[id](page, frame, ui, locale, isBold);
          },
        });
      });

    test(`${id}, ${locale}: no accessibility problems, and fits the narrowest phone`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { frame } = await open(page, id, locale);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id: rule, nodes }) => [rule, nodes.map((node) => node.html)]),
      ).toEqual([]);
      // With wide letters too, as some systems have.
      await frame.evaluate(() => {
        const wide = new CSSStyleSheet();
        wide.replaceSync('* { font-family: Verdana, "DejaVu Sans" !important; }');
        document.adoptedStyleSheets = [wide];
      });
      const sticksOut = await frame
        .locator('fieldset[data-places] label')
        .evaluateAll((labels) => labels.filter((l) => l.scrollWidth > l.clientWidth).length);
      expect(sticksOut).toBe(0);
      const sideways = await frame.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sideways).toBe(0);
    });
  }
}

/** What is written for the comparison below, in both scripts, and where the tool has it by itself. */
const compared = {
  watermark: { text: 'سري Draft ١٢' },
  'page-numbers': { size: '36' },
  'header-footer': { headerCenter: 'تقرير Report ٢٠', size: '30' },
} as const;

/** The box around everything darker or more coloured than the paper, in shares of the page. */
type Box = readonly [left: number, top: number, right: number, bottom: number];

/** The ink of the preview, by itself, where it lies on the page. Only for text that is not turned. */
const previewInk = (frame: Frame) =>
  frame.locator('[data-stamp]').evaluate((shown): Box => {
    const canvas = shown.querySelector('canvas');
    const pixels = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
    const page = shown.closest('.stage')?.getBoundingClientRect();
    if (canvas === null || pixels === undefined || page === undefined) throw new Error('No ink');
    let [left, top, right, bottom] = [canvas.width, canvas.height, 0, 0];
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if ((pixels[(y * canvas.width + x) * 4 + 3] ?? 0) < 128) continue;
        [left, top] = [Math.min(left, x), Math.min(top, y)];
        [right, bottom] = [Math.max(right, x + 1), Math.max(bottom, y + 1)];
      }
    }
    const box = shown.getBoundingClientRect();
    const across = (x: number) => (box.x + (x / canvas.width) * box.width - page.x) / page.width;
    const down = (y: number) => (box.y + (y / canvas.height) * box.height - page.y) / page.height;
    return [across(left), down(top), across(right), down(bottom)];
  });

/** What the first page shows now and did not show before. */
function addedInk(before: mupdf.PDFDocument, after: mupdf.PDFDocument): Box {
  const SCALE = 2;
  const [old, now] = [before, after].map((pdf) =>
    pdf
      .loadPage(0)
      .toPixmap(mupdf.Matrix.scale(SCALE, SCALE), mupdf.ColorSpace.DeviceGray, false, true),
  );
  if (old === undefined || now === undefined) throw new Error('No pages');
  const [width, height] = [now.getWidth(), now.getHeight()];
  const [was, is] = [old.getPixels(), now.getPixels()];
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (Math.abs((was[at] ?? 0) - (is[at] ?? 0)) < 64) continue;
      [left, top] = [Math.min(left, x), Math.min(top, y)];
      [right, bottom] = [Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
  }
  return [left / width, top / height, right / width, bottom / height];
}

for (const id of ids) {
  test(`${id}: the preview shows what is saved, regular and bold @cross`, async ({ page }) => {
    const empty = new mupdf.PDFDocument();
    empty.insertPage(-1, empty.addPage([0, 0, 600, 800], 0, {}, ''));
    const buffer = Buffer.from(empty.saveToBuffer('').asUint8Array().slice());
    const file = { name: 'empty.pdf', mimeType: 'application/pdf', buffer };
    const { frame, ui } = await open(page, id, 'en', file);
    if (id === 'watermark') {
      await tick(ui.choice('position', 'middle-center'));
      await ui.field('opacity').fill('100');
    }
    for (const [name, value] of Object.entries(compared[id])) {
      if (name === 'headerCenter') await writeAt(frame, name, value);
      else await ui.field(name).fill(value);
    }
    await ui.field(id === 'watermark' ? 'opacity' : 'size').blur();
    await expect(ui.shown).toHaveCount(1);

    let regular: Box | undefined;
    for (const isBold of [false, true]) {
      // Folded again after a look at the result.
      if (isBold) {
        await unfold(frame);
        await tick(ui.field('bold'));
      }
      const { pdf, bytes } = await save(page, frame, ui);
      expectWeight(pdf, 0, isBold);
      const saved = addedInk(openPdf(buffer), pdf);
      await press(frame.getByRole('button', { name: ui.t('result.change'), exact: true }));
      // The preview follows the options after a short pause, so it is asked until it has caught up.
      await expect(async () => {
        const preview = await previewInk(frame);
        for (const [side, share] of saved.entries()) {
          // In shares of the page, which is 600 points wide: at most two and a half points.
          const apart = Math.abs(share - (preview[side] ?? 0)) * 600;
          expect(apart, `side ${String(side)}`).toBeLessThan(2.5);
        }
        expect(preview).not.toEqual(regular);
        regular ??= preview;
      }).toPass(WORK);
      if (!isBold) continue;
      // Opened again, the tool shows the saved page and takes it as any other.
      const again = await open(page, id, 'en', { ...file, buffer: Buffer.from(bytes) });
      await expect(again.ui.field('bold')).not.toBeChecked();
    }
  });
}

/** Everything a tool that writes text loads until a file is open. */
for (const { id, tool, path } of toolPages.filter(({ locale }) => locale === 'en')) {
  const run = tool?.run;
  if (run?.kind !== 'browser' || run.writesText !== true) continue;
  test(`${id}: loads the bold fonts only if it offers bold`, async ({ page }) => {
    const fonts: string[] = [];
    page.on('request', (request) => {
      const name = /(\w+)_(Regular|\d+[A-Za-z]+)-[^/]*\.ttf$/.exec(request.url())?.[0];
      if (name !== undefined) fonts.push(name);
    });
    const frame = await openTool(page, path);
    await chooseFiles(frame, [pdfFile('report.pdf', 1)]);
    await expect(frame.locator('[data-file]:not([data-file=opening])')).toHaveCount(1, WORK);
    expect(fonts.filter((name) => name.includes('Regular'))).toHaveLength(2);
    expect(fonts.filter((name) => name.includes('Bold'))).toHaveLength(
      run.offersBold === true ? 2 : 0,
    );
  });
}

test('a picture as watermark has no switch for bold', async ({ page }) => {
  const { ui } = await open(page, 'watermark');
  await expect(ui.field('bold')).toBeVisible();
  await tick(ui.choice('kind', 'picture'));
  await expect(ui.field('bold')).toHaveCount(0);
});

test('a picture under the pages is the watermark', async ({ page }) => {
  const { frame, ui } = await open(page, 'watermark');
  await tick(ui.choice('kind', 'picture'));
  await expect(ui.start).toBeDisabled();
  const bytes = await frame.evaluate(async () => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [200, 100];
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('No canvas');
    context.fillStyle = '#d02020';
    context.fillRect(20, 20, 160, 60);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    return [...new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer())];
  });
  await frame
    .getByLabel(ui.t('stamp.picture'))
    .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(bytes) });
  await tick(ui.choice('position', 'middle-center'));
  await tick(ui.choice('layer', 'below'));
  await expect(ui.shown).toHaveAttribute('data-stamp', 'below');
  const { pdf } = await save(page, frame, ui);
  const pixels = pdf
    .loadPage(0)
    .toPixmap(mupdf.Matrix.identity, mupdf.ColorSpace.DeviceRGB, false, true)
    .getPixels();
  let reddish = 0;
  for (let at = 0; at < pixels.length; at += 3) {
    if ((pixels[at] ?? 0) - (pixels[at + 1] ?? 0) > 30) reddish++;
  }
  expect(reddish).toBeGreaterThan(5000);
});

test('letters that no font has are refused while typing', async ({ page }) => {
  const { frame, ui } = await open(page, 'header-footer');
  await writeAt(frame, 'headerEnd', '漢字');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toBeVisible();
  await writeAt(frame, 'headerEnd', 'Kanji');
  await expect(frame.getByText(ui.t('sign.noLetters'))).toHaveCount(0);
  await writeAt(frame, 'headerEnd', '漢字');
  await press(ui.start);
  await expect(frame.getByText(ui.t('error.unsupported-text'))).toBeVisible(WORK);
});

for (const locale of both) {
  test(`header-footer, ${locale}: what is typed shows in its place, which mirrors @cross`, async ({
    page,
  }) => {
    const { frame, ui } = await open(page, 'header-footer', locale);
    const slots = frame.locator('[data-slot]');
    await expect(slots).toHaveCount(6);
    const middleOf = async (at: ReturnType<Frame['locator']>) => {
      const box = await at.boundingBox();
      if (box === null) throw new Error('Not in view');
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    };
    const names = [
      'headerStart',
      'headerCenter',
      'headerEnd',
      'footerStart',
      'footerCenter',
      'footerEnd',
    ];
    const at = new Map<string, readonly [number, number]>();
    for (const name of names) at.set(name, await middleOf(frame.locator(`[data-slot=${name}]`)));
    const x = (name: string) => at.get(name)?.[0] ?? 0;
    // The start of a line is on the right in Arabic.
    const sign = locale === 'ar' ? -1 : 1;
    expect((x('headerCenter') - x('headerStart')) * sign).toBeGreaterThan(50);
    expect((x('footerEnd') - x('footerCenter')) * sign).toBeGreaterThan(50);

    for (const [index, name] of names.entries()) {
      await writeAt(frame, name, `T${String(index)}`);
      await expect(ui.shown).toHaveCount(index + 1);
      const slot = await frame.locator(`[data-slot=${name}]`).boundingBox();
      const [left, top] = await middleOf(ui.shown.nth(index));
      if (slot === null) throw new Error('No place');
      expect(left > slot.x && left < slot.x + slot.width).toBe(true);
      expect(top > slot.y && top < slot.y + slot.height).toBe(true);
    }
  });
}

for (const [width, height] of [
  [1280, 900],
  [390, 844],
] as const) {
  test(`header-footer: places lie inside the page, and what they say can be read, at ${String(width)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const { frame, ui } = await open(page, 'header-footer');
    const sheet = await ui.stage.boundingBox();
    if (sheet === null) throw new Error('No page');
    const slots = frame.locator('[data-slot]');
    await expect(slots).toHaveCount(6);
    for (const slot of await slots.all()) {
      const box = await slot.boundingBox();
      if (box === null) throw new Error('No place');
      expect(box.x).toBeGreaterThan(sheet.x + 1);
      expect(box.y).toBeGreaterThan(sheet.y + 1);
      expect(box.x + box.width).toBeLessThan(sheet.x + sheet.width - 1);
      expect(box.y + box.height).toBeLessThan(sheet.y + sheet.height - 1);
    }
    await press(frame.getByRole('button', { name: ui.t('header.start.count') }));
    const said = frame.locator('[data-slot-says=footerCenter]');
    await expect(said).toHaveText('Page 1 of 3');
    const letters = await said.evaluate((tag) => parseFloat(getComputedStyle(tag).fontSize));
    expect(letters).toBeGreaterThanOrEqual(12);
    // Beside the place, so that the page itself stays as the result will be.
    const [tag, place] = [
      await said.boundingBox(),
      await frame.locator('[data-slot=footerCenter]').boundingBox(),
    ];
    expect((tag?.y ?? 0) + (tag?.height ?? 0)).toBeLessThanOrEqual((place?.y ?? 0) + 1);
    // For the page in view.
    await press(ui.later);
    await expect(said).toHaveText('Page 2 of 3');
  });
}

test('header-footer: buttons write page numbers and the date, and nobody types braces', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'header-footer');
  await writeAt(frame, 'headerStart', 'Report ');
  await press(frame.getByRole('button', { name: ui.t('header.insertPage'), exact: true }));
  await expect(frame.locator('[data-slot-text]')).toBeFocused();
  await press(frame.locator('[data-slot=headerEnd]'));
  await press(frame.getByRole('button', { name: ui.t('header.insertDate'), exact: true }));
  await press(frame.locator('[data-slot=footerEnd]'));
  await press(frame.getByRole('button', { name: ui.t('header.insertCount'), exact: true }));
  await expect(ui.shown).toHaveCount(3);
  const { pdf } = await save(page, frame, ui);
  expect(textOf(pdf, 1)).toContain('Report 2');
  expect(textOf(pdf, 1)).toContain('Page 2 of 3');
  expect(textOf(pdf, 1)).toContain(String(new Date().getFullYear()));
});

test('header-footer: a quick start is one press, and leaves other places alone', async ({
  page,
}) => {
  const { frame, ui } = await open(page, 'header-footer');
  await writeAt(frame, 'headerStart', 'Report');
  await press(frame.getByRole('button', { name: ui.t('header.start.page') }));
  await expect(ui.shown).toHaveCount(2);
  const { pdf } = await save(page, frame, ui);
  expect(textOf(pdf, 2)).toContain('Report');
  expect(writtenLines(pdf.loadPage(2))).toContain('3');
});

test('header-footer: works with the keyboard alone @cross', async ({ page }) => {
  const { frame, ui } = await open(page, 'header-footer');
  const slot = frame.locator('[data-slot=headerCenter]');
  await slot.focus();
  await page.keyboard.press('Enter');
  await expect(frame.locator('[data-slot-text]')).toBeFocused();
  await page.keyboard.type('Title');
  await page.keyboard.press('Escape');
  await expect(frame.locator('[data-slot-text]')).toHaveCount(0);
  await expect(slot).toBeFocused();
  await expect(slot).toHaveAccessibleName(/Title/);
  await ui.start.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
});

test('numbering that begins after the last page is explained', async ({ page }) => {
  const { frame, ui } = await open(page, 'page-numbers');
  await ui.field('firstPage').fill('9');
  await ui.field('firstPage').blur();
  await expect(frame.getByText(ui.t('stamp.pastEnd'))).toBeVisible();
  await expect(ui.start).toBeDisabled();
});

for (const [id, field] of [
  ['page-numbers', 'size'],
  ['header-footer', 'size'],
  ['watermark', 'text'],
] as const) {
  if (id !== 'header-footer')
    test(`${id}: works with the keyboard alone @cross`, async ({ page }) => {
      const { frame, ui } = await open(page, id);
      await ui.field(field).focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('12');
      await page.keyboard.press('Tab');
      await expect(ui.shown).toHaveCount(1);
      await ui.start.focus();
      await page.keyboard.press('Enter');
      await expect(frame.getByRole('heading', { name: ui.labels.done })).toBeFocused(WORK);
    });

  test(`${id}: the result of a file that needs a password needs the same one`, async ({ page }) => {
    const pdf = openPdf(fixture('plain').make());
    const locked = pdf
      .saveToBuffer('encrypt=aes-256,user-password=secret,owner-password=other')
      .asUint8Array()
      .slice();
    const path = toolPages.find((item) => item.id === id && item.locale === 'en')?.path;
    const frame = await openTool(page, path);
    const ui = controls(frame, 'en', id);
    await chooseFiles(frame, [
      { name: 'locked.pdf', mimeType: 'application/pdf', buffer: Buffer.from(locked) },
    ]);
    await frame.getByLabel(ui.t('password.label', { name: 'locked.pdf' })).fill('secret');
    await press(frame.getByRole('button', { name: ui.t('password.submit'), exact: true }));
    await expect(ui.stage).toHaveAttribute('data-drawn', 'true', WORK);
    await unfold(frame);
    if (id === 'header-footer') await writeAt(frame, 'headerCenter', 'Title');
    await ui.field(field).fill('12');
    const { bytes } = await save(page, frame, ui);
    expect(openPdf(bytes).needsPassword()).toBe(true);
    expect(openPdf(bytes).authenticatePassword('wrong')).toBe(0);
    expect(openPdf(bytes).authenticatePassword('secret')).not.toBe(0);
  });
}

for (const locale of toolLocales) {
  test(`the places are laid out like the page, in ${locale}`, async ({ page }) => {
    const { frame } = await open(page, 'page-numbers', locale);
    const places = frame.locator('.chips:has(.place-page)');
    const radios = places.locator('.place-page input');
    await expect(radios).toHaveCount(6);
    const at = await radios.evaluateAll((all) =>
      all.map((radio) => {
        const { x, y } = radio.closest('label')?.getBoundingClientRect() ?? { x: 0, y: 0 };
        return [Math.round(x), Math.round(y)];
      }),
    );
    // Three above and three below, each under its own.
    const [columns, rows] = [new Set(at.map(([x]) => x)), new Set(at.map(([, y]) => y))];
    expect([columns.size, rows.size]).toEqual([3, 2]);
  });
}

test('"Page 1 of 9" is offered in the language of the page and in English, the others are folded away', async ({
  page,
}) => {
  const path = toolPages.find((item) => item.id === 'page-numbers' && item.locale === 'ar')?.path;
  const frame = await openTool(page, path);
  await chooseFiles(frame, [pdfFile('report.pdf', 3)]);
  const ui = controls(frame, 'ar', 'page-numbers');
  await expect(ui.choice('format', 'words-ar')).toBeVisible();
  await expect(ui.choice('format', 'words-en')).toBeVisible();
  const fold = frame.locator('details[data-fold=languages]');
  await expect(fold.locator('input')).toHaveCount(0);
  await press(fold.locator('summary'));
  await tick(ui.choice('format', 'words-es'));
  // What was chosen stays in view when the others are folded away again.
  await expect(fold.locator('summary')).toHaveText(
    ui.t('options.current', { option: ui.t('options.otherLanguages'), choice: 'Página 1 de 9' }),
  );
  const { pdf } = await save(page, frame, ui);
  expect(textOf(pdf, 0)).toContain('Página 1 de 3');
});
