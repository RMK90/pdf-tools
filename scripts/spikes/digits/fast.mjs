/**
 * The two inner loops of learning, four numbers at a time: a small WebAssembly module, put together here so
 * that nothing has to be installed. In plain JavaScript a run takes five times as long.
 *
 *   sweep(out, from, left, middle, right, end)   out[i] += left * from[i] + middle * from[i+1] + right * from[i+2]
 *   gather(slopes, from, end, sums)              sums[j] += slopes[i] * from[i+j], for j from 0 to 2
 */
const [I32, F32, V128] = [0x7f, 0x7d, 0x7b];
const get = (local) => [0x20, local];
const load = (local, offset = 0) => [...get(local), 0xfd, 0x00, 0x02, offset];
const store = (offset = 0) => [0xfd, 0x0b, 0x02, offset];
const ADD = [0xfd, 0xe4, 0x01];
const MUL = [0xfd, 0xe6, 0x01];
const step = (local) => [...get(local), 0x41, 0x10, 0x6a, 0x21, local];
/** Once more while the first pointer is below the end. */
const loop = (body, pointer, end) => [
  0x03,
  0x40,
  ...body,
  ...get(pointer),
  ...get(end),
  0x49,
  0x0d,
  0x00,
  0x0b,
];

const sweep = [
  ...[2, 3, 4].flatMap((local, at) => [...get(local), 0xfd, 0x13, 0x21, 6 + at]),
  ...loop(
    [
      ...get(0),
      ...load(0),
      ...[0, 1, 2].flatMap((at) => [...load(1, 4 * at), ...get(6 + at), ...MUL, ...ADD]),
      ...store(),
      ...step(0),
      ...step(1),
    ],
    0,
    5,
  ),
  0x0b,
];
const gather = [
  ...loop(
    [
      ...[0, 1, 2].flatMap((at) => [
        ...get(4 + at),
        ...load(0),
        ...load(1, 4 * at),
        ...MUL,
        ...ADD,
        0x21,
        4 + at,
      ]),
      ...step(0),
      ...step(1),
    ],
    0,
    2,
  ),
  ...[0, 1, 2].flatMap((at) => [
    ...get(3),
    ...load(3, 16 * at),
    ...get(4 + at),
    ...ADD,
    ...store(16 * at),
  ]),
  0x0b,
];

const section = (id, content) => [id, ...size(content.length), ...content];
function size(value) {
  const bytes = [];
  for (let rest = value; ;) {
    const low = rest & 0x7f;
    rest >>>= 7;
    if (rest === 0) return [...bytes, low];
    bytes.push(low | 0x80);
  }
}
const text = (words) => [words.length, ...new TextEncoder().encode(words)];
const body = (code) => {
  const all = [1, 3, V128, ...code];
  return [...size(all.length), ...all];
};
const module = new WebAssembly.Module(
  Uint8Array.from([
    ...[0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00],
    ...section(1, [2, 0x60, 6, I32, I32, F32, F32, F32, I32, 0, 0x60, 4, I32, I32, I32, I32, 0]),
    ...section(2, [1, ...text('own'), ...text('memory'), 0x02, 0x00, 0x01]),
    ...section(3, [2, 0, 1]),
    ...section(7, [2, ...text('sweep'), 0x00, 0, ...text('gather'), 0x00, 1]),
    ...section(10, [2, ...body(sweep), ...body(gather)]),
  ]),
);

const memory = new WebAssembly.Memory({ initial: 2048 });
export const fast = new WebAssembly.Instance(module, { own: { memory } }).exports;

/** Room for the numbers of one lesson, all zero. Everything given out before is gone with "clear". */
let used = 64;
export function clear() {
  used = 64;
}
export function room(length) {
  const start = used;
  used += Math.ceil(length / 4 + 1) * 16;
  if (used > memory.buffer.byteLength) throw new Error('A strip is too long');
  return new Float32Array(memory.buffer, start, length).fill(0);
}
