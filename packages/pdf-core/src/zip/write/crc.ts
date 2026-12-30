const TABLE = Uint32Array.from({ length: 256 }, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});

/** One byte more, without the turning over at the beginning and the end. */
export const addByte = (crc: number, byte: number) =>
  ((crc >>> 8) ^ (TABLE[(crc ^ byte) & 255] ?? 0)) >>> 0;

/** The checksum of a ZIP. Goes on from an earlier piece of the same file. */
export function addToCrc(bytes: Uint8Array, before = 0): number {
  let crc = ~before >>> 0;
  for (const byte of bytes) crc = (crc >>> 8) ^ (TABLE[(crc ^ byte) & 255] ?? 0);
  return ~crc >>> 0;
}
