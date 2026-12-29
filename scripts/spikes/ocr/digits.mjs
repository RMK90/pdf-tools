import { readFileSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import * as mupdf from 'mupdf';
import * as ort from 'onnxruntime-web';
import { openPage, pages, spike } from './pages.mjs';

/**
 * Does the Arabic recogniser of PP-OCRv5 itself lose Western digits, or does the SDK lose them? Asks the
 * model without the SDK: lines of a made page, drawn 48 dots high as it wants them, whole and in parts.
 * Usage: node scripts/spikes/ocr/digits.mjs
 */
const folder = path.join(spike, 'models/arabic_PP-OCRv5_mobile_rec_onnx');
const { character_dict: dictionary } = yaml.load(
  readFileSync(path.join(folder, 'inference.yml'), 'utf8'),
).PostProcess;
ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';
const session = await ort.InferenceSession.create(
  readFileSync(path.join(folder, 'inference.onnx')),
);
const page = openPage(pages.find(({ key }) => key === 'made2'));

/** Signs as they stand in the picture from the left. A line is cut out as a box in points. */
async function read([x0, y0, x1, y1]) {
  const scale = 48 / (y1 - y0);
  const width = Math.round((x1 - x0) * scale);
  const pixmap = new mupdf.Pixmap(mupdf.ColorSpace.DeviceGray, [0, 0, width, 48], false);
  pixmap.clear(255);
  const device = new mupdf.DrawDevice(mupdf.Matrix.identity, pixmap);
  page.run(device, [scale, 0, 0, scale, -x0 * scale, -y0 * scale]);
  device.close();
  const pixels = pixmap.getPixels();
  const input = new Float32Array(3 * 48 * width);
  for (let at = 0; at < 48 * width; at++) {
    const value = pixels[Math.floor(at / width) * pixmap.getStride() + (at % width)] / 127.5 - 1;
    input[at] = input[at + 48 * width] = input[at + 96 * width] = value;
  }
  const output = await session.run({
    [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, 48, width]),
  });
  const { data, dims } = output[session.outputNames[0]];
  let [text, last] = ['', 0];
  for (let step = 0; step < dims[1]; step++) {
    const row = data.subarray(step * dims[2], (step + 1) * dims[2]);
    const best = row.indexOf(Math.max(...row));
    if (best > 0 && best !== last) text += [...dictionary, ' '][best - 1];
    last = best;
  }
  return text;
}

const lines = [];
page.toStructuredText().walk({
  beginLine: (box) => lines.push({ box, text: '', digits: [] }),
  onChar(letter, _origin, _font, _size, quad) {
    const line = lines.at(-1);
    line.text += letter;
    if (/[\dA-Za-z./:%@-]/.test(letter)) line.digits.push(quad);
  },
});
for (const { box, digits } of lines.filter(({ text }) => /[\dA-Za-z]/.test(text))) {
  const [x0, y0, x1, y1] = box;
  const middle = (x0 + x1) / 2;
  const left = Math.min(...digits.map((quad) => quad[0])) - 3;
  const right = Math.max(...digits.map((quad) => quad[2])) + 3;
  console.log('whole :', await read(box));
  console.log('halves:', await read([x0, y0, middle, y1]), '|', await read([middle, y0, x1, y1]));
  if (right - left < 120) console.log('alone :', await read([left, y0, right, y1]));
}
