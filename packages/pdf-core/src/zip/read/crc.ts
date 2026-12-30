/** Four tables, so that four bytes go at once. The writer has a way of its own. */
const TABLES = Array.from({ length: 4 }, () => new Uint32Array(256));
const [FIRST, SECOND, THIRD, FOURTH] = TABLES as [
  Uint32Array,
  Uint32Array,
  Uint32Array,
  Uint32Array,
];
for (let byte = 0; byte < 256; byte++) {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (-(value & 1) & 0xedb88320);
  FIRST[byte] = value;
}
for (const [at, table] of TABLES.entries()) {
  const before = TABLES[at - 1];
  if (before === undefined) continue;
  for (let byte = 0; byte < 256; byte++) {
    const value = before[byte] ?? 0;
    table[byte] = (value >>> 8) ^ (FIRST[value & 255] ?? 0);
  }
}

export const step = (crc: number, byte: number) =>
  ((crc >>> 8) ^ (FIRST[(crc ^ byte) & 255] ?? 0)) >>> 0;

export class Checksum {
  #crc = 0xffff_ffff;

  add(bytes: Uint8Array): void {
    let crc = this.#crc;
    let at = 0;
    for (; at + 4 <= bytes.length; at += 4) {
      crc ^=
        (bytes[at] ?? 0) |
        ((bytes[at + 1] ?? 0) << 8) |
        ((bytes[at + 2] ?? 0) << 16) |
        ((bytes[at + 3] ?? 0) << 24);
      crc =
        (FOURTH[crc & 255] ?? 0) ^
        (THIRD[(crc >>> 8) & 255] ?? 0) ^
        (SECOND[(crc >>> 16) & 255] ?? 0) ^
        (FIRST[crc >>> 24] ?? 0);
    }
    for (; at < bytes.length; at++) crc = step(crc, bytes[at] ?? 0);
    this.#crc = crc;
  }

  get value(): number {
    return ~this.#crc >>> 0;
  }
}
