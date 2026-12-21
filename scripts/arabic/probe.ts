import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';
import * as mupdf from 'mupdf';
import { arabicLines, generateArabicPdf } from '../../fixtures/arabic.ts';
import { collect } from '../../fixtures/pdf.ts';
import { characterErrorRate } from './cer.ts';

/** Shows how MuPDF extracts Arabic text. Findings are in docs/spikes/S03-mupdf.md. */
const files = {
  'maps glyphs to letters': collect(generateArabicPdf(arabicLines, 'letters')),
  'maps glyphs to presentation forms': collect(generateArabicPdf(arabicLines, 'presentation')),
  'printed by Chromium': await printWithChromium(),
};

for (const [name, bytes] of Object.entries(files)) {
  for (const options of ['', 'preserve-ligatures']) {
    const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
    const lines = page
      .toStructuredText(options)
      .asText()
      .split('\n')
      .filter((text) => text !== '');
    console.log(`\n### ${name}, options "${options}"\n`);
    if (lines.length === arabicLines.length) {
      console.log(
        '| Source | Extracted | Error rate | Presentation forms |\n| --- | --- | --- | --- |',
      );
      for (const [index, { source }] of arabicLines.entries()) {
        const text = lines[index] ?? '';
        const forms = text.match(/[\uFB50-\uFDFF\uFE70-\uFEFF]/g)?.length ?? 0;
        console.log(
          `| ${source} | \`${text}\` | ${percent(characterErrorRate(source, text))} | ${String(forms)} |`,
        );
      }
    } else {
      // Some lines were split, so they cannot be compared one by one.
      for (const text of lines) console.log(`- \`${text}\``);
    }
    const all = arabicLines.map((line) => line.source).join('\n');
    console.log(`\nWhole page: ${percent(characterErrorRate(all, lines.join('\n')))}`);
  }
}

function percent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

async function printWithChromium(): Promise<Uint8Array<ArrayBuffer>> {
  const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
  const font = readFileSync(
    require.resolve('@fontsource-variable/noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2'),
  ).toString('base64');
  const lines = arabicLines.map(({ source, base }) => `<p dir="${base}">${source}</p>`).join('');

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<style>@font-face { font-family: Arabic; src: url(data:font/woff2;base64,${font}) }
       p { font: 18px Arabic, sans-serif }</style>${lines}`,
    );
    await page.evaluate('document.fonts.ready');
    return new Uint8Array(await page.pdf({ format: 'A4' }));
  } finally {
    await browser.close();
  }
}
