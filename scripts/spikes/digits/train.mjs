import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import {
  LAYERS,
  seenIn,
  SIGNS,
  unpackedNet,
  weightsOf,
} from '../../../apps/tool-frame/src/recognise/digit-net.ts';
import { bankOf, fontsOf } from './bank.mjs';
import { lesson } from './learn.mjs';
import { dice, sampleOf } from './sample.mjs';

/**
 * Makes the reader of digits of the tool frame, "digit-weights.ts", out of nothing but pictures that it
 * draws itself with free fonts. Same fonts, same Node: same numbers.
 *
 *   npm ci --ignore-scripts          (once, in this folder: the fonts)
 *   node scripts/spikes/digits/train.mjs [--steps=12000] [--out=<file>]
 */
const WORKERS = 4;
/** Lessons of each worker before the weights change. */
const EACH = 10;
const asked = (name, otherwise) =>
  process.argv.find((one) => one.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise;
const target = path.join(
  import.meta.dirname,
  '../../../apps/tool-frame/src/recognise/digit-weights.ts',
);

const COUNT = LAYERS.reduce((sum, layer) => sum + weightsOf(layer) + layer.to, 0);
/** All weights in one row of numbers, seen as layers. */
function layersIn(all) {
  let start = 0;
  const next = (length) => all.subarray(start, (start += length));
  return LAYERS.map((layer) => ({ weights: next(weightsOf(layer)), bias: next(layer.to) }));
}

if (isMainThread) await main();
else work();

function work() {
  const { bank, weights, slopes, seed } = workerData;
  const [net, sums] = [layersIn(new Float32Array(weights)), new Float32Array(slopes)];
  const parts = layersIn(sums);
  parentPort.on('message', (step) => {
    sums.fill(0);
    // Every step has dice of its own, so that a run can be made again.
    const random = dice(Math.imul(step + 1, 7919) + seed * 104729);
    let [loss, count] = [0, 0];
    while (count < EACH) {
      const one = lesson(net, parts, sampleOf(bank, random));
      if (one === undefined) continue;
      loss += one;
      count++;
    }
    parentPort.postMessage(loss / count);
  });
}

async function main() {
  const steps = Number(asked('steps', 12000));
  const bank = bankOf(fontsOf('seen'));
  const others = bankOf(fontsOf('unseen'));
  const shared = () => new SharedArrayBuffer(4 * COUNT);
  const buffer = shared();
  const all = new Float32Array(buffer);
  const net = layersIn(all);
  const random = dice(1);
  for (const [at, { from, high, wide }] of LAYERS.entries())
    for (let one = 0; one < net[at].weights.length; one++)
      net[at].weights[one] =
        (random() + random() + random() - 1.5) * 2 * Math.sqrt(2 / (from * high * wide));

  const workers = Array.from({ length: WORKERS }, (_, seed) => {
    const slopes = shared();
    const worker = new Worker(import.meta.filename, {
      workerData: { bank, weights: buffer, slopes, seed },
    });
    return { worker, slopes: new Float32Array(slopes) };
  });
  const [first, second] = [new Float64Array(COUNT), new Float64Array(COUNT)];
  /** Weights as they were lately, on average: they read better than those of the last step. */
  const mean = new Float32Array(COUNT);
  let lately = 0;
  for (let step = 0; step < steps; step++) {
    const losses = await Promise.all(
      workers.map(({ worker }) =>
        new Promise((resolve, reject) => {
          worker.once('message', resolve);
          worker.once('error', reject);
          worker.postMessage(step);
        }).finally(() => worker.removeAllListeners('error')),
      ),
    );
    lately += losses.reduce((a, b) => a + b) / WORKERS;
    // Adam (Kingma and Ba, 2015), with a rate that rises shortly and then falls to nothing.
    const rate =
      3e-3 * Math.min(1, (step + 1) / 200) * (0.5 + 0.5 * Math.cos((Math.PI * step) / steps));
    let length = 0;
    const slope = new Float32Array(COUNT);
    for (const { slopes } of workers)
      for (let one = 0; one < COUNT; one++) slope[one] += slopes[one] / (WORKERS * EACH);
    for (const one of slope) length += one * one;
    const most = Math.min(1, 5 / Math.sqrt(length));
    const [a, b] = [1 - 0.9 ** (step + 1), 1 - 0.999 ** (step + 1)];
    const memory = Math.min(0.998, step / (step + 10));
    for (let one = 0; one < COUNT; one++) {
      const own = slope[one] * most;
      first[one] = 0.9 * first[one] + 0.1 * own;
      second[one] = 0.999 * second[one] + 0.001 * own * own;
      all[one] -= (rate * first[one]) / a / (Math.sqrt(second[one] / b) + 1e-8);
      mean[one] = memory * mean[one] + (1 - memory) * all[one];
    }
    if ((step + 1) % 500 === 0) {
      const share = rightShare(unpackedNet(packed(layersIn(mean))), others, 600);
      console.log(
        `${step + 1} loss ${(lately / 500).toFixed(3)}, fonts never seen: ${share}% right`,
      );
      lately = 0;
    }
  }
  for (const { worker } of workers) await worker.terminate();
  const result = packed(layersIn(mean));
  const own = unpackedNet(result);
  console.log(
    `Seen fonts ${rightShare(own, bank, 4000)}% right, others ${rightShare(own, others, 4000)}%`,
  );
  writeFileSync(asked('out', target), fileOf(result));
}

/** Of made pictures, how many are read without a fault. */
function rightShare(net, bank, count) {
  const random = dice(4711);
  let right = 0;
  for (let at = 0; at < count; at++) {
    const { strip, signs } = sampleOf(bank, random);
    const seen = seenIn(net, strip).map(({ sign }) => sign);
    right += seen.join('') === signs.map((sign) => SIGNS[sign]).join('');
  }
  return ((100 * right) / count).toFixed(1);
}

function packed(layers) {
  const [scales, biases, bytes] = [[], [], []];
  for (const [at, { weights, bias }] of layers.entries()) {
    const each = weights.length / LAYERS[at].to;
    scales.push(
      Array.from(bias, (_, k) => {
        const own = weights.subarray(k * each, (k + 1) * each);
        const scale = Number(
          (own.reduce((most, one) => Math.max(most, Math.abs(one)), 1e-9) / 127).toPrecision(4),
        );
        for (const one of own)
          bytes.push(Math.max(-127, Math.min(127, Math.round(one / scale))) & 255);
        return scale;
      }),
    );
    biases.push(Array.from(bias, (one) => Number(one.toPrecision(4))));
  }
  return { scales, biases, weights: Buffer.from(bytes).toString('base64') };
}

function fileOf({ scales, biases, weights }) {
  return `import type { PackedNet } from './digit-net.ts';

/**
 * Made by "scripts/spikes/digits/train.mjs" from pictures that it draws itself, never by hand. What it is
 * and how good: docs/studies/arabic-digits.md.
 */
// prettier-ignore
export const digitWeights: PackedNet = {
  scales: [
${scales.map((row) => `    [${row.join(', ')}],`).join('\n')}
  ],
  biases: [
${biases.map((row) => `    [${row.join(', ')}],`).join('\n')}
  ],
  weights:
    '${weights}',
};
`;
}
