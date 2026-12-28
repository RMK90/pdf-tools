import { pictureKind } from './kind.ts';

/**
 * Photographs of phones hold more colours than an ordinary screen: "Display P3". Drawn on an ordinary
 * canvas, the strongest of them are cut off. A canvas for these colours keeps them, and the file then has
 * to say so. The profile written here is our own: the one of a source can name a device.
 */
export type Space = 'srgb' | 'display-p3';

/** Red, green and blue of Display P3, as a profile gives them. */
const P3 = [
  [0.51512, 0.2412, -0.00105],
  [0.29198, 0.69225, 0.04189],
  [0.1571, 0.06657, 0.78407],
] as const;
const NEAR = 0.004;
/** Profiles stand near the beginning. */
const HEAD = 200_000;

export async function spaceOf(file: Uint8Array): Promise<Space> {
  const head = file.subarray(0, HEAD);
  const text = latin(head);
  const kind = pictureKind(file);
  if (kind === 'heic' || kind === 'avif') {
    // The colours can also be given as a number: 12 stands for Display P3.
    const at = text.indexOf('colrnclx');
    if (at >= 0 && head[at + 8] === 0 && head[at + 9] === 12) return 'display-p3';
  }
  if (kind === 'png') {
    const at = text.indexOf('iCCP');
    return at < 0 || at > text.indexOf('IDAT') ? 'srgb' : inPng(head, at);
  }
  return isP3(head) ? 'display-p3' : 'srgb';
}

async function inPng(head: Uint8Array, at: number): Promise<Space> {
  const length = new DataView(head.buffer, head.byteOffset).getUint32(at - 4);
  const body = head.subarray(at + 4, at + 4 + length);
  const packed = body.slice(body.indexOf(0) + 2);
  try {
    const plain = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
    return isP3(new Uint8Array(await new Response(plain).arrayBuffer())) ? 'display-p3' : 'srgb';
  } catch {
    return 'srgb';
  }
}

/** Looks for the list of a profile, and in it for the three colours. */
function isP3(bytes: Uint8Array): boolean {
  const text = latin(bytes);
  const sign = text.indexOf('acsp');
  if (sign < 36) return false;
  const start = sign - 36;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  try {
    const count = Math.min(100, view.getUint32(start + 128));
    return ['rXYZ', 'gXYZ', 'bXYZ'].every((name, colour) => {
      for (let entry = start + 132; entry < start + 132 + count * 12; entry += 12) {
        if (text.slice(entry, entry + 4) !== name) continue;
        const at = start + view.getUint32(entry + 4) + 8;
        return [0, 1, 2].every(
          (axis) =>
            Math.abs(view.getInt32(at + axis * 4) / 65536 - (P3[colour]?.[axis] ?? 0)) < NEAR,
        );
      }
      return false;
    });
  } catch {
    // It is cut off.
    return false;
  }
}

/** The smallest profile of Display P3 (ICC.1:2022, a matrix and one curve). */
export function p3Profile(): Uint8Array<ArrayBuffer> {
  const fixed = (value: number) => {
    const whole = Math.round(value * 65536);
    return [(whole >> 24) & 255, (whole >> 16) & 255, (whole >> 8) & 255, whole & 255];
  };
  const word = (value: number) => [0, 0, (value >> 8) & 255, value & 255];
  const said = (text: string) => [
    ...[...letters('mluc'), ...word(0), ...word(1), ...word(12), ...letters('enUS')],
    ...[...word(text.length * 2), ...word(28)],
    ...letters(text).flatMap((code) => [0, code]),
  ];
  const colour = (values: readonly number[]) => [
    ...letters('XYZ '),
    ...word(0),
    ...values.flatMap(fixed),
  ];
  // The curve of sRGB, which Display P3 shares.
  const curve = [
    ...[...letters('para'), ...word(0), 0, 3, 0, 0],
    ...[2.4, 1 / 1.055, 0.055 / 1.055, 1 / 12.92, 0.04045].flatMap(fixed),
  ];
  const parts: [string[], number[]][] = [
    [['desc'], said('Display P3')],
    [['cprt'], said('CC0')],
    [['wtpt'], colour([0.9642, 1, 0.82491])],
    ...P3.map((values, at): [string[], number[]] => [[`${'rgb'[at] ?? ''}XYZ`], colour(values)]),
    [['rTRC', 'gTRC', 'bTRC'], curve],
  ];
  const count = parts.reduce((sum, [names]) => sum + names.length, 0);
  let at = 132 + count * 12;
  const list: number[] = [];
  const data: number[] = [];
  for (const [names, body] of parts) {
    for (const name of names) list.push(...letters(name), ...word(at), ...word(body.length));
    const filled = [...body, ...new Array<number>((4 - (body.length % 4)) % 4).fill(0)];
    data.push(...filled);
    at += filled.length;
  }
  const head = new Array<number>(128).fill(0);
  const put = (where: number, values: readonly number[]) => {
    for (const [index, value] of values.entries()) head[where + index] = value;
  };
  put(0, word(at));
  put(8, [4, 0x40]);
  put(12, letters('mntrRGB XYZ '));
  put(24, [7, 230, 0, 1, 0, 1]);
  put(36, letters('acsp'));
  put(68, [0.9642, 1, 0.82491].flatMap(fixed));
  return Uint8Array.from([...head, ...word(count), ...list, ...data]);
}

const letters = (text: string) => Array.from(text, (letter) => letter.charCodeAt(0));
const latin = (bytes: Uint8Array) => {
  let text = '';
  for (let at = 0; at < bytes.length; at += 4096)
    text += String.fromCharCode(...bytes.subarray(at, at + 4096));
  return text;
};
