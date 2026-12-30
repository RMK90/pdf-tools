/**
 * AES in the counter mode of WinZip, for reading. It shares nothing with the one that writes: the
 * substitution comes from its definition, and the columns are mixed four bytes at a time.
 */
const times = (one: number, two: number) => {
  let product = 0;
  for (let a = one, b = two; b > 0; b >>= 1) {
    if (b & 1) product ^= a;
    a = (a << 1) ^ (a & 0x80 ? 0x11b : 0);
  }
  return product;
};

const BOX = Uint8Array.from({ length: 256 }, (_, byte) => {
  // The inverse is the 254th power.
  let inverse = 1;
  for (let power = 0; power < 254; power++) inverse = times(inverse, byte);
  let out = 0x63;
  for (let bit = 0; bit < 5; bit++) out ^= (inverse << bit) | (inverse >> (8 - bit));
  return out & 255;
});

/** Words hold the first byte lowest, so that the counter is the first word as it stands. */
export class CounterMode {
  readonly #keys: Int32Array;

  constructor(key: Uint8Array) {
    const count = key.length / 4;
    const all = new Uint8Array(16 * (count + 7));
    all.set(key);
    let round = 1;
    for (let at = key.length; at < all.length; at += 4) {
      let word = Array.from(all.subarray(at - 4, at));
      const place = (at / 4) % count;
      if (place === 0) word = [...word.slice(1), word[0] ?? 0];
      if (place === 0 || (count > 6 && place === 4)) word = word.map((byte) => BOX[byte] ?? 0);
      if (place === 0) {
        word[0] = (word[0] ?? 0) ^ round;
        round = times(round, 2);
      }
      word.forEach((byte, index) => {
        all[at + index] = byte ^ (all[at + index - key.length] ?? 0);
      });
    }
    const view = new DataView(all.buffer);
    this.#keys = Int32Array.from({ length: all.length / 4 }, (_, at) =>
      view.getInt32(at * 4, true),
    );
  }

  /** The block of a counter, which begins at 1. "rest" is for the test, as a counter is short. */
  block(first: number, rest: readonly number[] = [0, 0, 0]): Int32Array {
    const keys = this.#keys;
    const state = Int32Array.of(first, ...rest);
    for (let at = 0; at < 4; at++) state[at] = (state[at] ?? 0) ^ (keys[at] ?? 0);
    const next = new Int32Array(4);
    for (let at = 4; at < keys.length; at += 4) {
      const isLast = at === keys.length - 4;
      for (let column = 0; column < 4; column++) {
        const word =
          (BOX[(state[column] ?? 0) & 255] ?? 0) |
          ((BOX[((state[(column + 1) & 3] ?? 0) >>> 8) & 255] ?? 0) << 8) |
          ((BOX[((state[(column + 2) & 3] ?? 0) >>> 16) & 255] ?? 0) << 16) |
          ((BOX[(state[(column + 3) & 3] ?? 0) >>> 24] ?? 0) << 24);
        next[column] = (isLast ? word : mixed(word)) ^ (keys[at + column] ?? 0);
      }
      state.set(next);
    }
    return state;
  }

  /** The bytes as they were, from the beginning of the file. */
  decrypt(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(bytes.length);
    for (let at = 0; at < bytes.length; at += 16) {
      const block = this.block(at / 16 + 1);
      const end = Math.min(16, bytes.length - at);
      for (let byte = 0; byte < end; byte++)
        out[at + byte] = (bytes[at + byte] ?? 0) ^ ((block[byte >> 2] ?? 0) >>> ((byte & 3) * 8));
    }
    return out;
  }
}

const turned = (word: number, by: number) => (word >>> by) | (word << (32 - by));
function mixed(word: number): number {
  const next = turned(word, 8);
  const both = word ^ next;
  const doubled = ((both & 0x7f7f7f7f) << 1) ^ (((both >>> 7) & 0x01010101) * 0x1b);
  return doubled ^ next ^ turned(word, 16) ^ turned(word, 24);
}
