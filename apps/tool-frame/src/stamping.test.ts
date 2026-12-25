import type { RemoteEngine } from '@pdf-tools/pdf-core';
import { nodeEngine, nodeFonts } from '@pdf-tools/golden/node';
import { tools } from '@pdf-tools/tools';
import { initialPages, type OptionValues } from '@pdf-tools/ui';
import * as mupdf from 'mupdf';
import { expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { writtenFonts, writtenLines } from '../../../fixtures/written-text.ts';
import { stampPlanners } from './stamping.ts';

type Id = keyof typeof stampPlanners;

/** From the options of a tool to its plan and the first page of the file, with the real engine. */
async function stamped(id: Id, changed: OptionValues) {
  const tool = tools.find((one) => one.id === id);
  if (tool === undefined) throw new Error(`There is no tool "${id}"`);
  const engine = nodeEngine() as unknown as RemoteEngine;
  await engine.useFonts(await nodeFonts());
  const document = await engine.open(new Blob([fixture('plain').make()]));
  const sizes = await engine.pageSizes(document);
  const plan = await stampPlanners[id](engine, {
    options: tool.options.parse(changed) as OptionValues,
    input: {},
    pages: initialPages(sizes.map(([width, height]) => ({ width, height }))),
  });
  const copy = await engine.stamp(document, plan.contents, plan.places);
  const bytes = new Uint8Array(await (await engine.save(copy)).arrayBuffer());
  const pdf: mupdf.PDFDocument | null = mupdf.Document.openDocument(
    bytes,
    'application/pdf',
  ).asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const page = pdf.loadPage(0);
  return { engine, plan, fonts: writtenFonts(page), lines: writtenLines(page) };
}

const written = [
  ['watermark', { text: 'سري - Draft ١٢' }, 'سري - Draft ١٢'],
  ['page-numbers', { format: 'words-ar', digits: 'arabic', start: 123 }, 'صفحة ١٢٣ من'],
  ['page-numbers', { format: 'words-en', start: 456 }, 'Page 456 of'],
  ['header-footer', { headerStart: 'تقرير {page}', direction: 'rtl', digits: 'arabic' }, 'تقرير ١'],
  ['header-footer', { footerEnd: 'Report {page}' }, 'Report 1'],
  ['bates', { prefix: 'ABC-', start: 41 }, 'ABC-000041'],
  ['bates', { prefix: 'وثيقة ', length: 4, digits: 'arabic' }, 'وثيقة ٠٠٠١'],
] as const;

for (const [id, options, text] of written) {
  test(`${id}: "${text}" is written with the letters of the bold fonts, or of the regular`, async () => {
    for (const [bold, weight] of [
      [true, '-Bold'],
      [false, '-Regular'],
    ] as const) {
      const { fonts, lines } = await stamped(id, { ...options, bold });
      expect(fonts.length).toBeGreaterThan(0);
      expect(fonts.filter((font) => !font.endsWith(weight))).toEqual([]);
      expect(lines.some((line) => line.startsWith(text))).toBe(true);
    }
  });
}

test('the size of a bold watermark follows the width of its bold letters', async () => {
  const options = { text: 'Confidential', position: 'middle-center', size: 50 };
  const shape = async (bold: boolean) => {
    const { engine, plan } = await stamped('watermark', { ...options, bold });
    const style = { size: 48, direction: 'ltr', align: 'start', bold } as const;
    const [width, height] = await engine.measureText('Confidential', style);
    const [shownWidth = 0, shownHeight = 0] = plan.places[0]?.size ?? [];
    // Not stretched: as wide for its height as the letters are.
    expect(shownWidth / shownHeight).toBeCloseTo(width / height, 5);
    return shownWidth / shownHeight;
  };
  expect(await shape(true)).toBeGreaterThan(await shape(false));
});
