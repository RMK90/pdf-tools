import {
  LAYERS,
  pooled,
  sharesOf,
  sheetOf,
} from '../../../apps/tool-frame/src/recognise/digit-net.ts';
import { clear, fast, room } from './fast.mjs';

/** One lesson: what the net says of a strip, how wrong it is, and which way each weight should go. */
export function lesson(net, slopes, { strip, signs }) {
  clear();
  const steps = [];
  let sheets = sheetOf(strip);
  for (const [at, layer] of LAYERS.entries()) {
    const { out, wide } = forwards(layer, net[at], sheets);
    const kept = at < LAYERS.length - 1 ? pooled(out, layer.pool) : undefined;
    steps.push({ layer, into: sheets, wide, out, kept });
    sheets = kept ?? out;
  }
  const { count, columns: places } = sheets;
  const shares = sharesOf(sheets);
  const result = blame(shares, count, places, signs);
  if (result === undefined) return undefined;

  // Backwards, from the sums of the last layer, whose slope is "said minus wanted".
  let slope = new Float32Array(count * places);
  for (let place = 0; place < places; place++)
    for (let sign = 0; sign < count; sign++)
      slope[sign * places + place] =
        shares[place * count + sign] - result.wanted[place * count + sign];
  for (let at = steps.length - 1; at >= 0; at--) {
    const { layer, into, wide, out, kept } = steps[at];
    if (kept) {
      const wider = new Float32Array(out.dots.length);
      for (let one = 0; one < slope.length; one++)
        if (kept.chosen[one] >= 0) wider[kept.chosen[one]] += slope[one];
      slope = wider;
    }
    slope = backwards(layer, net[at], slopes[at], { into, wide, out, slope, isWanted: at > 0 });
  }
  return result.loss;
}

/** Rows with an empty column at the left and two to five at the right, as many as four go into. */
function widened({ count, rows, columns, dots }) {
  const stride = Math.ceil((columns + 2) / 4) * 4 + 4;
  const wide = room(count * rows * stride);
  for (let row = 0; row < count * rows; row++)
    wide.set(dots.subarray(row * columns, (row + 1) * columns), row * stride + 1);
  return { stride, dots: wide };
}
const three = (weights, at, wide) =>
  wide === 3 ? [weights[at], weights[at + 1], weights[at + 2]] : [0, weights[at], 0];

/** As "convolved" of the tool frame, which reads the finished net, but faster. */
function forwards({ from, to, high, wide, pad }, { weights, bias }, sheets) {
  const { rows, columns } = sheets;
  const input = widened(sheets);
  const newRows = rows + 2 * pad - high + 1;
  const stride = Math.ceil(columns / 4) * 4;
  const sums = room(to * newRows * stride);
  let weight = 0;
  for (let k = 0; k < to; k++) {
    sums.fill(bias[k], k * newRows * stride, (k + 1) * newRows * stride);
    for (let c = 0; c < from; c++)
      for (let y = 0; y < high; y++, weight += wide) {
        const [left, middle, right] = three(weights, weight, wide);
        for (let row = Math.max(0, pad - y); row < newRows && row + y - pad < rows; row++) {
          const start = sums.byteOffset + 4 * (k * newRows + row) * stride;
          const read = input.dots.byteOffset + 4 * (c * rows + row + y - pad) * input.stride;
          fast.sweep(start, read, left, middle, right, start + 4 * stride);
        }
      }
  }
  const dots = new Float32Array(to * newRows * columns);
  for (let row = 0; row < to * newRows; row++)
    dots.set(sums.subarray(row * stride, row * stride + columns), row * columns);
  return { wide: input, out: { count: to, rows: newRows, columns, dots } };
}

function backwards(
  { from, to, high, wide, pad },
  { weights },
  sums,
  { into, wide: input, out, slope, isWanted },
) {
  const { rows, columns } = into;
  const slopes = widened({ ...out, dots: slope });
  const { stride } = slopes;
  const back = room(isWanted ? from * rows * stride : 0);
  const found = room(12);
  let weight = 0;
  for (let k = 0; k < to; k++) {
    let all = 0;
    for (let one = k * out.rows * columns; one < (k + 1) * out.rows * columns; one++)
      all += slope[one];
    sums.bias[k] += all;
    for (let c = 0; c < from; c++)
      for (let y = 0; y < high; y++, weight += wide) {
        const [left, middle, right] = three(weights, weight, wide);
        found.fill(0);
        for (let row = Math.max(0, pad - y); row < out.rows && row + y - pad < rows; row++) {
          const own = slopes.dots.byteOffset + 4 * (k * out.rows + row) * stride;
          const under = c * rows + row + y - pad;
          const read = input.dots.byteOffset + 4 * under * stride;
          fast.gather(own + 4, read, own + 4 * (columns + 1), found.byteOffset);
          if (!isWanted) continue;
          const start = back.byteOffset + 4 * under * stride;
          fast.sweep(start, own, right, middle, left, start + 4 * columns);
        }
        const [a, b, d] = [0, 4, 8].map(
          (at) => found[at] + found[at + 1] + found[at + 2] + found[at + 3],
        );
        if (wide === 3) {
          sums.weights[weight] += a;
          sums.weights[weight + 1] += b;
          sums.weights[weight + 2] += d;
        } else sums.weights[weight] += b;
      }
  }
  if (!isWanted) return back;
  const dots = new Float32Array(from * rows * columns);
  for (let row = 0; row < from * rows; row++)
    dots.set(back.subarray(row * stride, row * stride + columns), row * columns);
  return dots;
}

/**
 * Connectionist temporal classification (Graves and others, 2006): the signs are known, not where they
 * stand. "wanted" is how likely each sign is at each place, once the signs are known.
 */
export function blame(shares, count, places, signs) {
  const states = [0, ...signs.flatMap((sign) => [sign, 0])];
  const size = states.length;
  const forward = new Float64Array(places * size);
  const scale = new Float64Array(places);
  const share = (place, state) => Math.max(1e-12, shares[place * count + states[state]]);
  const canSkip = (state) =>
    state >= 2 && states[state] !== 0 && states[state] !== states[state - 2];
  for (let place = 0; place < places; place++) {
    for (let state = 0; state < size; state++) {
      let sum = 0;
      if (place === 0) sum = state < 2 ? 1 : 0;
      else {
        sum = forward[(place - 1) * size + state];
        if (state > 0) sum += forward[(place - 1) * size + state - 1];
        if (canSkip(state)) sum += forward[(place - 1) * size + state - 2];
      }
      forward[place * size + state] = sum * share(place, state);
      scale[place] += forward[place * size + state];
    }
    if (!(scale[place] > 0)) return undefined;
    for (let state = 0; state < size; state++) forward[place * size + state] /= scale[place];
  }
  let later = new Float64Array(size);
  later[size - 1] = 1;
  if (size > 1) later[size - 2] = 1;
  const wanted = new Float32Array(shares.length);
  let loss = 0;
  let end = 0;
  for (let state = Math.max(0, size - 2); state < size; state++)
    end += forward[(places - 1) * size + state];
  // Too short for its signs.
  if (!(end > 1e-30)) return undefined;
  for (const one of scale) loss -= Math.log(one);
  loss -= Math.log(end);
  for (let place = places - 1; place >= 0; place--) {
    let all = 0;
    for (let state = 0; state < size; state++) all += forward[place * size + state] * later[state];
    for (let state = 0; state < size; state++)
      wanted[place * count + states[state]] += (forward[place * size + state] * later[state]) / all;
    if (place === 0) break;
    const before = new Float64Array(size);
    let sum = 0;
    for (let state = 0; state < size; state++) {
      let value = later[state] * share(place, state);
      if (state + 1 < size) value += later[state + 1] * share(place, state + 1);
      if (state + 2 < size && canSkip(state + 2))
        value += later[state + 2] * share(place, state + 2);
      before[state] = value;
      sum += value;
    }
    for (let state = 0; state < size; state++) before[state] /= sum;
    later = before;
  }
  return { loss, wanted };
}
