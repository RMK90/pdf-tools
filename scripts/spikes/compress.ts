import * as mupdf from 'mupdf';
import { chromium } from '@playwright/test';
import { fixture } from '../../fixtures/index.ts';
import { renderPdf } from '../../packages/golden/src/raster.ts';
import { similarity } from '../../packages/golden/src/ssim.ts';
import { bytesSource } from '../../packages/pdf-core/src/engine.ts';
import { createMupdfEngine } from '../../packages/pdf-core/src/mupdf-engine.ts';

/**
 * The measurements of docs/spikes/S08-compress.md: what each way of making a PDF smaller gives on
 * the fixtures. Takes about a minute.
 */
const names = [
  'photos',
  'scan-colour',
  'mixed',
  'optimised',
  'masks',
  'scanned',
  'plain',
  'structure',
  'forms',
] as const;
const KB = 1000;
const kb = (bytes: number) => (bytes / KB).toFixed(1);

const open = (bytes: Uint8Array) => {
  const pdf = mupdf.Document.openDocument(bytes, 'application/pdf').asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  return pdf;
};
const saved = (bytes: Uint8Array, options: string, change?: (pdf: mupdf.PDFDocument) => void) => {
  const pdf = open(bytes);
  change?.(pdf);
  return pdf.saveToBuffer(options).asUint8Array().length;
};

/** The lowest similarity over the pages, drawn at 100 dots per inch. */
const quality = (before: Uint8Array, after: Uint8Array) =>
  Math.min(
    ...Array.from({ length: open(before).countPages() }, (_, page) =>
      similarity(
        renderPdf(before as Uint8Array<ArrayBuffer>, { page, dpi: 100 }),
        renderPdf(after as Uint8Array<ArrayBuffer>, { page, dpi: 100 }),
      ),
    ),
  );

console.log('## (a) Save options alone, sizes in KB\n');
console.log(
  '| Fixture | Input | Saved as it is | garbage=compact,compress | + objstms | + deduplicate, compress-fonts | + subsetFonts |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const name of names) {
  const bytes = fixture(name).make();
  const cells = [
    saved(bytes, ''),
    saved(bytes, 'garbage=compact,compress'),
    saved(bytes, 'garbage=compact,compress,objstms'),
    saved(bytes, 'garbage=deduplicate,compress,compress-fonts,objstms'),
    saved(bytes, 'garbage=deduplicate,compress,compress-fonts,objstms', (pdf) => {
      pdf.subsetFonts();
    }),
  ];
  console.log(`| ${name} | ${kb(bytes.length)} | ${cells.map(kb).join(' | ')} |`);
}

console.log('\n## (b) The pipeline: pictures found, brought down by MuPDF and encoded as JPEG\n');
console.log(
  '| Fixture | Input (KB) | Preset | Output (KB) | Saved | Lowest similarity (SSIM) | Time (ms) |',
);
console.log('| --- | --- | --- | --- | --- | --- | --- |');
const engine = createMupdfEngine();
for (const name of names) {
  const bytes = fixture(name).make();
  for (const preset of ['light', 'balanced', 'strong'] as const) {
    const id = engine.open(bytesSource(bytes));
    const started = performance.now();
    const { file, unchanged } = engine.compress(id, { preset });
    const time = performance.now() - started;
    const output = new Uint8Array(await file.arrayBuffer());
    const saving = unchanged
      ? 'unchanged'
      : `${((1 - output.length / bytes.length) * 100).toFixed(0)}%`;
    console.log(
      `| ${name} | ${kb(bytes.length)} | ${preset} | ${kb(output.length)} | ${saving} | ${quality(bytes, output).toFixed(3)} | ${time.toFixed(0)} |`,
    );
    engine.closeAll();
  }
}

// (b') The same pixels, encoded by MuPDF in the worker and by the browser's canvas.
const photo = open(fixture('photos').make());
const xobject = photo.findPage(0).get('Resources').get('XObject');
let reference: mupdf.PDFObject | undefined;
xobject.forEach((value) => {
  reference = value;
});
if (reference === undefined) throw new Error('No picture');
const decoded = photo.loadImage(reference).toPixmap();
const [width, height] = [900, 600];
const small = new mupdf.Pixmap(mupdf.ColorSpace.DeviceRGB, [0, 0, width, height], false);
const device = new mupdf.DrawDevice(mupdf.Matrix.identity, small);
device.fillImage(new mupdf.Image(decoded), [width, 0, 0, height, 0, 0], 1);
device.close();
const rgba = (pixmap: mupdf.Pixmap) => {
  const rgb = pixmap.getPixels();
  const out = new Uint8Array(width * height * 4);
  for (let index = 0; index < width * height; index++) {
    out.set(
      [rgb[index * 3] ?? 0, rgb[index * 3 + 1] ?? 0, rgb[index * 3 + 2] ?? 0, 255],
      index * 4,
    );
  }
  return { width, height, pixels: out };
};
const original = rgba(small);
const browser = await chromium.launch();
const page = await browser.newPage();
console.log("\n## (b') JPEG encoders on the same 900 by 600 photograph\n");
console.log('| Quality | MuPDF (KB) | MuPDF SSIM | Chromium canvas (KB) | Canvas SSIM |');
console.log('| --- | --- | --- | --- | --- |');
for (const q of [85, 75, 60, 40]) {
  const ours = small.asJPEG(q);
  const back = rgba(new mupdf.Image(ours).toPixmap());
  const theirs = await page.evaluate(
    async ({ pixels, width, height, q }) => {
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext('2d');
      if (context === null) throw new Error('No canvas');
      context.putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
      const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: q / 100 });
      const bitmap = await createImageBitmap(blob);
      context.drawImage(bitmap, 0, 0);
      return { size: blob.size, pixels: [...context.getImageData(0, 0, width, height).data] };
    },
    { pixels: [...original.pixels], width, height, q },
  );
  const canvasBack = { width, height, pixels: Uint8Array.from(theirs.pixels) };
  console.log(
    `| ${String(q)} | ${kb(ours.length)} | ${similarity(original, back).toFixed(3)} | ${kb(theirs.size)} | ${similarity(original, canvasBack).toFixed(3)} |`,
  );
}
await browser.close();
