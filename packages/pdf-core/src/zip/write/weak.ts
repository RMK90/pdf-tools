import { addByte } from './crc.ts';

/** Bytes before the file: random ones, and one of the checksum to tell a wrong password. */
const HEADER = 12;

/**
 * The encryption of ZIP files from 1990, which programs call ZipCrypto. Whoever knows twelve bytes of a
 * file can open it without the password, and every PDF begins alike. It is here because Windows opens
 * it by itself, and no text calls it protection (docs/studies/zip-passwords.md).
 */
export function encryptWeakly(password: string, bytes: Uint8Array, crc: number): Uint8Array {
  let [one, two, three] = [0x12345678, 0x23456789, 0x34567890];
  const feed = (byte: number) => {
    one = addByte(one, byte);
    two = (Math.imul((two + (one & 255)) >>> 0, 134775813) + 1) >>> 0;
    three = addByte(three, two >>> 24);
  };
  for (const byte of new TextEncoder().encode(password)) feed(byte);

  const out = new Uint8Array(HEADER + bytes.length);
  crypto.getRandomValues(out.subarray(0, HEADER - 1));
  out[HEADER - 1] = crc >>> 24;
  out.set(bytes, HEADER);
  for (let at = 0; at < out.length; at++) {
    const plain = out[at] ?? 0;
    const mask = (three | 2) & 0xffff;
    out[at] = plain ^ ((Math.imul(mask, mask ^ 1) >>> 8) & 255);
    feed(plain);
  }
  return out;
}
