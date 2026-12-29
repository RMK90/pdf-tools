import { readFileSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import * as ort from 'onnxruntime-web';
import { store } from './pages.mjs';

/** The Arabic recogniser of PP-OCRv5 on ONNX Runtime Web, one thread, for one word at a time. */
const folder = path.join(store, 'models/paddle');
ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';
const HIGH = 48;

export async function paddleReader() {
  const { character_dict: dictionary } = yaml.load(
    readFileSync(path.join(folder, 'inference.yml'), 'utf8'),
  ).PostProcess;
  const names = ['', ...dictionary, ' '];
  const session = await ort.InferenceSession.create(
    readFileSync(path.join(folder, 'inference.onnx')),
  );
  /** Signs as "digit-net.ts" gives them: { sign, sure, at }. */
  return async (whole) => {
    const cut = tight(whole);
    const scale = HIGH / cut.height;
    const width = Math.max(48, Math.round(cut.width * scale));
    const input = new Float32Array(3 * HIGH * width).fill(1);
    const dot = (x, y) =>
      x < 0 || y < 0 || x >= cut.width || y >= cut.height ? 255 : cut.dots[y * cut.width + x];
    for (let row = 0; row < HIGH; row++)
      for (let column = 0; column < width; column++) {
        const [x, y] = [(column + 0.5) / scale - 0.5, (row + 0.5) / scale - 0.5];
        const [left, top] = [Math.floor(x), Math.floor(y)];
        const [a, b] = [x - left, y - top];
        const value =
          (1 - b) * ((1 - a) * dot(left, top) + a * dot(left + 1, top)) +
          b * ((1 - a) * dot(left, top + 1) + a * dot(left + 1, top + 1));
        for (let colour = 0; colour < 3; colour++)
          input[(colour * HIGH + row) * width + column] = value / 127.5 - 1;
      }
    const output = await session.run({
      [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, HIGH, width]),
    });
    const { data, dims } = output[session.outputNames[0]];
    const seen = [];
    let last = 0;
    for (let step = 0; step < dims[1]; step++) {
      const row = data.subarray(step * dims[2], (step + 1) * dims[2]);
      let best = 0;
      for (let one = 1; one < row.length; one++) if (row[one] > row[best]) best = one;
      if (best > 0 && best !== last) {
        const sign = names[best] === ' ' ? ' ' : signOf(names[best]);
        if (sign !== 'x' || seen.at(-1)?.sign !== 'x')
          seen.push({
            sign,
            sure: row[best],
            at: (cut.left + ((step + 0.5) / dims[1]) * cut.width) / whole.width,
          });
      }
      last = best;
    }
    return seen;
  };
}

/** Lines that the model learnt from fill their picture, so the paper above and below goes. */
function tight({ width, height, dots }) {
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let at = 0; at < dots.length; at++) {
    if (dots[at] >= 140) continue;
    const [x, y] = [at % width, Math.floor(at / width)];
    [left, top] = [Math.min(left, x), Math.min(top, y)];
    [right, bottom] = [Math.max(right, x + 1), Math.max(bottom, y + 1)];
  }
  if (right === 0) return { width, height, dots, left: 0 };
  [left, top] = [Math.max(0, left - 4), Math.max(0, top - 3)];
  [right, bottom] = [Math.min(width, right + 4), Math.min(height, bottom + 3)];
  const own = new Uint8Array((right - left) * (bottom - top));
  for (let y = top; y < bottom; y++)
    own.set(dots.subarray(y * width + left, y * width + right), (y - top) * (right - left));
  return { width: right - left, height: bottom - top, dots: own, left };
}

function signOf(name) {
  if (/^[٠-٩0-9۴۵۶.,/:%()-]$/.test(name)) return name;
  if ('٫٬،'.includes(name)) return ',';
  if (name === '٪') return '%';
  const persian = '۰۱۲۳۷۸۹'.indexOf(name);
  return persian < 0 ? 'x' : '٠١٢٣٧٨٩'[persian];
}
