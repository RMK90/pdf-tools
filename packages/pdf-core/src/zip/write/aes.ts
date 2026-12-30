/**
 * AES in counter mode as WinZip uses it: the counter begins at 1 and grows from its first byte. The
 * browser's own AES counts from the last byte, so it cannot do this. Checked against FIPS 197, and by
 * the reader beside this folder, which has another one.
 */

/** The substitution of a byte, and that byte times 2, 1, 1 and 3 in one word: a round is four look-ups. */
const [SUBSTITUTE, ROUND] = tables();

function tables(): readonly [Uint8Array, Uint32Array] {
  const powers = new Uint8Array(256);
  const logs = new Uint8Array(256);
  for (let at = 0, value = 1; at < 255; at++) {
    powers[at] = value;
    logs[value] = at;
    // Times 3, which reaches every number but 0.
    value ^= (value << 1) ^ (value & 0x80 ? 0x11b : 0);
  }
  const substitute = new Uint8Array(256);
  const round = new Uint32Array(256);
  for (let at = 0; at < 256; at++) {
    const inverse = at === 0 ? 0 : (powers[(255 - (logs[at] ?? 0)) % 255] ?? 0);
    let mixed = inverse;
    for (let turn = 1; turn <= 4; turn++) mixed ^= (inverse << turn) | (inverse >>> (8 - turn));
    const one = (mixed ^ 0x63) & 0xff;
    const two = (one << 1) ^ (one & 0x80 ? 0x11b : 0);
    substitute[at] = one;
    round[at] = ((two << 24) | (one << 16) | (one << 8) | (two ^ one)) >>> 0;
  }
  return [substitute, round];
}

const substituted = (word: number) =>
  (((SUBSTITUTE[word >>> 24] ?? 0) << 24) |
    ((SUBSTITUTE[(word >>> 16) & 255] ?? 0) << 16) |
    ((SUBSTITUTE[(word >>> 8) & 255] ?? 0) << 8) |
    (SUBSTITUTE[word & 255] ?? 0)) >>>
  0;

function keysOf(key: Uint8Array): Uint32Array {
  const words = key.length / 4;
  const view = new DataView(key.buffer, key.byteOffset, key.length);
  const keys = new Uint32Array(4 * (words + 7));
  for (let at = 0; at < words; at++) keys[at] = view.getUint32(at * 4);
  for (let at = words, constant = 1; at < keys.length; at++) {
    let word = keys[at - 1] ?? 0;
    if (at % words === 0) {
      word = substituted(((word << 8) | (word >>> 24)) >>> 0) ^ (constant << 24);
      constant = (constant << 1) ^ (constant & 0x80 ? 0x11b : 0);
    } else if (words > 6 && at % words === 4) word = substituted(word);
    keys[at] = (keys[at - words] ?? 0) ^ word;
  }
  return keys;
}

const turned = (word: number, by: 8 | 16 | 24) => (word >>> by) | (word << (32 - by));

/** One block, in words of which the first byte is the highest. */
function encryptBlock(keys: Uint32Array, block: Uint32Array): void {
  const key = (at: number) => keys[at] ?? 0;
  let a = (block[0] ?? 0) ^ key(0);
  let b = (block[1] ?? 0) ^ key(1);
  let c = (block[2] ?? 0) ^ key(2);
  let d = (block[3] ?? 0) ^ key(3);
  const mix = (one: number, two: number, three: number, four: number) =>
    (ROUND[one >>> 24] ?? 0) ^
    turned(ROUND[(two >>> 16) & 255] ?? 0, 8) ^
    turned(ROUND[(three >>> 8) & 255] ?? 0, 16) ^
    turned(ROUND[four & 255] ?? 0, 24);
  const last = keys.length - 4;
  for (let at = 4; at < last; at += 4) {
    const [e, f, g] = [
      mix(a, b, c, d) ^ key(at),
      mix(b, c, d, a) ^ key(at + 1),
      mix(c, d, a, b) ^ key(at + 2),
    ];
    d = mix(d, a, b, c) ^ key(at + 3);
    a = e;
    b = f;
    c = g;
  }
  const end = (one: number, two: number, three: number, four: number) =>
    ((SUBSTITUTE[one >>> 24] ?? 0) << 24) |
    ((SUBSTITUTE[(two >>> 16) & 255] ?? 0) << 16) |
    ((SUBSTITUTE[(three >>> 8) & 255] ?? 0) << 8) |
    (SUBSTITUTE[four & 255] ?? 0);
  block[0] = end(a, b, c, d) ^ key(last);
  block[1] = end(b, c, d, a) ^ key(last + 1);
  block[2] = end(c, d, a, b) ^ key(last + 2);
  block[3] = end(d, a, b, c) ^ key(last + 3);
}

/** For the test: one block by itself. */
export function encryptOne(key: Uint8Array, plain: Uint8Array): Uint8Array {
  const view = new DataView(plain.buffer, plain.byteOffset, plain.length);
  const block = Uint32Array.from({ length: 4 }, (_, at) => view.getUint32(at * 4));
  encryptBlock(keysOf(key), block);
  const out = new DataView(new ArrayBuffer(16));
  block.forEach((word, at) => {
    out.setUint32(at * 4, word);
  });
  return new Uint8Array(out.buffer);
}

const lowFirst = (word: number) =>
  ((word << 24) | ((word & 0xff00) << 8) | ((word >>> 8) & 0xff00) | (word >>> 24)) >>> 0;

/** Encrypts in place, so that a large file is in memory once. */
export function encryptInPlace(key: Uint8Array, bytes: Uint8Array): void {
  const keys = keysOf(key);
  const block = new Uint32Array(4);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const whole = bytes.length - (bytes.length % 16);
  for (let at = 0, counter = 1; at < bytes.length; at += 16, counter++) {
    block[0] = lowFirst(counter);
    block[1] = block[2] = block[3] = 0;
    encryptBlock(keys, block);
    if (at < whole) {
      for (let word = 0; word < 4; word++) {
        const place = at + word * 4;
        view.setUint32(place, view.getUint32(place) ^ (block[word] ?? 0));
      }
    } else {
      for (let rest = at; rest < bytes.length; rest++) {
        const word = block[(rest - at) >> 2] ?? 0;
        bytes[rest] = (bytes[rest] ?? 0) ^ ((word >>> (24 - ((rest - at) % 4) * 8)) & 255);
      }
    }
  }
}
