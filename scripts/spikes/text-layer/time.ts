import { deflateSync } from 'node:zlib';
import { PdfBuilder } from '../../../fixtures/builder.ts';
import { laidOut, recognisedAs, STUDY_LINE } from '../../../fixtures/text-layer.ts';
import { bytesSource, createMupdfEngine } from '../../../packages/pdf-core/src/node.ts';

/**
 * How long a text layer takes to write and check, and what it adds to a file. Run it alone, on a quiet
 * computer: node scripts/spikes/text-layer/time.ts. The pages are pictures as a scanner makes them with 200
 * dots to an inch, in grey, with 25 full lines each. The check draws every page twice.
 */
const [WIDTH, HEIGHT] = [1654, 2339];
const ENGLISH = 'The library holds 48,000 books and lends them to 2,130 readers from Monday';

function scans(count: number) {
  const pdf = new PdfBuilder();
  for (let page = 0; page < count; page++) {
    // Rows of dark and light with a little noise, or the picture would be too easy to pack.
    const pixels = new Uint8Array(WIDTH * HEIGHT);
    for (let at = 0, seed = page + 1; at < pixels.length; at++) {
      seed = (seed * 1_103_515_245 + 12_345) & 0x7fff_ffff;
      const isPrint = Math.floor(at / WIDTH) % 83 < 28 && at % 13 < 5;
      pixels[at] = (isPrint ? 40 : 235) + (seed >> 28);
    }
    const picture = pdf.add(
      `/Type /XObject /Subtype /Image /Width ${String(WIDTH)} /Height ${String(HEIGHT)} ` +
        '/ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode',
      deflateSync(pixels),
    );
    pdf.addPage({ content: 'q 595 0 0 842 0 0 cm /Im Do Q', images: `/Im ${picture}` });
  }
  return pdf.build();
}

const lines = Array.from({ length: 25 }, (_, at) => (at % 2 === 0 ? STUDY_LINE : ENGLISH));
const engine = createMupdfEngine();
console.log('| Pages | Best of 5, s | ms a page | File | Added, bytes a page |');
console.log('| --- | --- | --- | --- | --- |');
for (const count of [1, 5, 20]) {
  const file = scans(count);
  const pages = Array.from({ length: count }, (_, page) => laidOut(lines, { page, top: 40 }));
  const times: number[] = [];
  let size = 0;
  for (let run = 0; run < 5; run++) {
    const id = engine.open(bytesSource(file));
    const start = performance.now();
    const result = engine.addTextLayer(id, recognisedAs(...pages));
    times.push(performance.now() - start);
    engine.close(id);
    if (result.outcome !== 'done') throw new Error(JSON.stringify(result));
    size = result.file.size;
  }
  // Saved without a layer too, since saving alone may make a file smaller.
  const plain = engine.save(engine.open(bytesSource(file)), { pack: true }).size;
  const best = Math.min(...times);
  const row = [count, (best / 1000).toFixed(2), (best / count).toFixed(0)];
  const mb = `${(file.length / 1e6).toFixed(1)} MB`;
  console.log(`| ${[...row, mb, ((size - plain) / count).toFixed(0)].join(' | ')} |`);
}
