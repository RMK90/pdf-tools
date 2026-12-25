/**
 * The smallest JPEG 2000 picture: grey, with one tile whose only packet is empty. Every pixel then
 * has the value in the middle. Written by hand, since nothing here can encode the format.
 */
export function greyJpeg2000(size: number): Uint8Array<ArrayBuffer> {
  const short = (value: number) => [(value >> 8) & 255, value & 255];
  const long = (value: number) => [...short(value >>> 16), ...short(value)];
  const packet = [0x00];
  const parts = [
    [0xff, 0x4f],
    // Size: no special abilities, one tile as large as the picture, one part with 8 bits.
    [0xff, 0x51, ...short(41), ...short(0), ...long(size), ...long(size), ...long(0), ...long(0)],
    [...long(size), ...long(size), ...long(0), ...long(0), ...short(1), 7, 1, 1],
    // Coding: one layer, no levels, blocks of 64 by 64, reversible.
    [0xff, 0x52, ...short(12), 0, 0, ...short(1), 0, 0, 4, 4, 0, 1],
    // No quantisation, two guard bits.
    [0xff, 0x5c, ...short(4), 0x40, 8 << 3],
    // The tile: its header is 12 bytes long, then the mark of its data.
    [0xff, 0x90, ...short(10), ...short(0), ...long(14 + packet.length), 0, 1],
    [0xff, 0x93, ...packet],
    [0xff, 0xd9],
  ];
  return new Uint8Array(parts.flat());
}
