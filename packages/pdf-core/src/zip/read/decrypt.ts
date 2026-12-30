import { CounterMode } from './aes.ts';
import { step } from './crc.ts';
import { ZipError, type Locked } from './report.ts';

const SEAL = 10;
const HEADER = 12;

/** The bytes of one encrypted file as they were packed. Fails as "password", or as "damaged". */
export async function decrypt(
  bytes: Uint8Array<ArrayBuffer>,
  { kind, strength, check }: Locked,
  password: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const typed = new TextEncoder().encode(password);
  return kind === 'aes' ? aes(bytes, strength, typed) : zipCrypto(bytes, check, typed);
}

async function aes(
  bytes: Uint8Array<ArrayBuffer>,
  strength: number,
  typed: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  const keyBytes = 8 + strength * 8;
  const saltBytes = keyBytes / 2;
  const start = saltBytes + 2;
  if (bytes.length < start + SEAL) throw new ZipError('damaged');
  const secret = await crypto.subtle.importKey('raw', typed, 'PBKDF2', false, ['deriveBits']);
  const derived = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-1', salt: bytes.subarray(0, saltBytes), iterations: 1000 },
      secret,
      keyBytes * 16 + 16,
    ),
  );
  const isRight = [0, 1].every((at) => derived[keyBytes * 2 + at] === bytes[saltBytes + at]);
  if (!isRight) throw new ZipError('password');
  const packed = bytes.subarray(start, bytes.length - SEAL);
  const sealing = await crypto.subtle.importKey(
    'raw',
    derived.subarray(keyBytes, keyBytes * 2),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const seal = new Uint8Array(await crypto.subtle.sign('HMAC', sealing, packed));
  // Before anything of it is used.
  if (!bytes.subarray(-SEAL).every((byte, at) => byte === seal[at])) throw new ZipError('damaged');
  return new CounterMode(derived.subarray(0, keyBytes)).decrypt(packed);
}

function zipCrypto(bytes: Uint8Array, check: number, typed: Uint8Array): Uint8Array<ArrayBuffer> {
  if (bytes.length < HEADER) throw new ZipError('damaged');
  const keys = Uint32Array.of(305419896, 591751049, 878082192);
  const feed = (byte: number) => {
    keys[0] = step(keys[0] ?? 0, byte);
    keys[1] = Math.imul((keys[1] ?? 0) + (keys[0] & 255), 0x08088405) + 1;
    keys[2] = step(keys[2] ?? 0, keys[1] >>> 24);
  };
  typed.forEach(feed);
  const out = new Uint8Array(bytes.length);
  for (const [at, byte] of bytes.entries()) {
    const half = ((keys[2] ?? 0) & 0xfffd) | 2;
    out[at] = byte ^ (((half * (half ^ 1)) >>> 8) & 255);
    feed(out[at] ?? 0);
  }
  if (out[HEADER - 1] !== check) throw new ZipError('password');
  return out.subarray(HEADER);
}
