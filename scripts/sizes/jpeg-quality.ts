/** The table for brightness that the JPEG standard suggests, in the order files store it. */
const STANDARD = [
  16, 11, 12, 14, 12, 10, 16, 14, 13, 14, 18, 17, 16, 19, 24, 40, 26, 24, 22, 22, 24, 49, 35, 37,
  29, 40, 58, 51, 61, 60, 57, 51, 56, 55, 64, 72, 92, 78, 64, 68, 87, 69, 55, 56, 80, 109, 81, 87,
  95, 98, 103, 104, 103, 62, 77, 113, 121, 112, 100, 120, 92, 101, 103, 99,
];

/** The scaling of libjpeg, which browsers and MuPDF use. */
function tableOf(quality: number): number[] {
  const scale = quality < 50 ? Math.floor(5000 / quality) : 200 - quality * 2;
  return STANDARD.map((value) =>
    Math.min(255, Math.max(1, Math.floor((value * scale + 50) / 100))),
  );
}

/** The quality a JPEG was saved with, from 1 to 100: the one whose table is nearest to its own. */
export function jpegQuality(bytes: Uint8Array): number {
  let at = 2;
  while (at + 4 < bytes.length && bytes[at] === 0xff) {
    const length = ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0);
    if (bytes[at + 1] === 0xdb && bytes[at + 4] === 0) {
      const table = [...bytes.subarray(at + 5, at + 69)];
      const distance = (quality: number) =>
        tableOf(quality).reduce((sum, value, i) => sum + Math.abs(value - (table[i] ?? 0)), 0);
      const all = Array.from({ length: 100 }, (_, index) => index + 1);
      return all.reduce((best, quality) => (distance(quality) < distance(best) ? quality : best));
    }
    at += 2 + length;
  }
  throw new Error('The JPEG has no table');
}
