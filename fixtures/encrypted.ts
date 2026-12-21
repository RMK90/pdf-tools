import { createCipheriv, createHash } from 'node:crypto';
import { hexString, PdfBuilder, type Encryption } from './builder.ts';

export type EncryptionMethod = 'rc4-40' | 'rc4-128' | 'aes-128' | 'aes-256';

export interface EncryptedOptions {
  readonly method: EncryptionMethod;
  /** Empty means that anyone can open the file. */
  readonly user: string;
  readonly owner: string;
  readonly allow?: readonly (keyof typeof permissionBits)[];
}

const permissionBits = { print: 1 << 2, edit: 1 << 3, copy: 1 << 4, annotate: 1 << 5 };

export function encryptedPdf(options: EncryptedOptions): Uint8Array<ArrayBuffer> {
  const { method, user, owner, allow = ['print', 'copy'] } = options;
  const pdf = new PdfBuilder();
  for (const page of [1, 2]) pdf.addPage({ text: [`Secret page ${String(page)}`] });
  pdf.setInfo({ Title: 'Encrypted عنوان' });

  // All bits that are not permissions must be 1, except the lowest two.
  const all = Object.values(permissionBits).reduce((sum, bit) => sum | bit, 0);
  const allowed = allow.reduce((sum, name) => sum | permissionBits[name], 0);
  const permissions = ~(all | 0b11) | allowed;
  return pdf.build(
    method === 'aes-256'
      ? revision6(user, owner, permissions)
      : revision2To4(method, user, owner, permissions),
  );
}

type Bytes = Uint8Array;

const hash = (name: 'md5' | 'sha256' | 'sha384' | 'sha512', ...parts: Bytes[]): Bytes =>
  createHash(name).update(Buffer.concat(parts)).digest();

/** Fixtures must not change between runs, so "random" values come from a hash of their purpose. */
const fixed = (purpose: string, length: number): Bytes =>
  hash('sha512', Buffer.from(purpose)).subarray(0, length);

const int32 = (value: number): Bytes => {
  const bytes = Buffer.alloc(4);
  bytes.writeInt32LE(value);
  return bytes;
};

const ID = fixed('id', 16);

function aes(key: Bytes, iv: Bytes | null, data: Bytes, padding: boolean): Bytes {
  const mode = iv === null ? 'ecb' : 'cbc';
  const cipher = createCipheriv(`aes-${String(key.length * 8)}-${mode}`, key, iv);
  cipher.setAutoPadding(padding);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

/** Strings and streams start with their initialisation vector. */
function aesWithIv(key: Bytes, object: number, data: Bytes): Bytes {
  const iv = fixed(`iv ${String(object)} ${String(data.length)}`, 16);
  return Buffer.concat([iv, aes(key, iv, data, true)]);
}

/** Written out here because current OpenSSL no longer offers it by default. */
function rc4(key: Bytes, data: Bytes): Bytes {
  const state = Uint8Array.from({ length: 256 }, (_, index) => index);
  const at = (index: number) => state[index & 255] ?? 0;
  const swap = (a: number, b: number) => {
    [state[a], state[b]] = [at(b), at(a)];
  };
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + at(i) + (key[i % key.length] ?? 0)) & 255;
    swap(i, j);
  }
  let [i, j] = [0, 0];
  return Uint8Array.from(data, (byte) => {
    i = (i + 1) & 255;
    j = (j + at(i)) & 255;
    swap(i, j);
    return byte ^ at(at(i) + at(j));
  });
}

const PADDING = Buffer.from(
  '28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A',
  'hex',
);

/** ISO 32000-1, 7.6.3: the older methods, based on MD5. */
function revision2To4(
  method: Exclude<EncryptionMethod, 'aes-256'>,
  user: string,
  owner: string,
  permissions: number,
): Encryption {
  const { version, revision, keyLength } = {
    'rc4-40': { version: 1, revision: 2, keyLength: 5 },
    'rc4-128': { version: 2, revision: 3, keyLength: 16 },
    'aes-128': { version: 4, revision: 4, keyLength: 16 },
  }[method];
  const pad = (password: string) =>
    Buffer.concat([Buffer.from(password, 'latin1'), PADDING]).subarray(0, 32);
  const stretch = (digest: Bytes) => {
    let result = digest;
    const rounds = revision >= 3 ? 50 : 0;
    for (let round = 0; round < rounds; round++) {
      result = hash('md5', result.subarray(0, keyLength));
    }
    return result.subarray(0, keyLength);
  };
  const repeatedRc4 = (key: Bytes, data: Bytes) => {
    let result = data;
    const rounds = revision >= 3 ? 20 : 1;
    for (let round = 0; round < rounds; round++) {
      const roundKey = Uint8Array.from(key, (byte) => byte ^ round);
      result = rc4(roundKey, result);
    }
    return result;
  };

  const O = repeatedRc4(stretch(hash('md5', pad(owner || user))), pad(user));
  const key = stretch(hash('md5', pad(user), O, int32(permissions), ID));
  const U =
    revision === 2
      ? rc4(key, PADDING)
      : Buffer.concat([repeatedRc4(key, hash('md5', PADDING, ID)), Buffer.alloc(16)]);

  const isAes = method === 'aes-128';
  const filters = isAes
    ? '/CF << /StdCF << /CFM /AESV2 /Length 16 /AuthEvent /DocOpen >> >> /StmF /StdCF /StrF /StdCF '
    : '';
  return {
    id: Buffer.from(ID).toString('hex'),
    dictionary:
      `<< /Filter /Standard /V ${String(version)} /R ${String(revision)} /Length ${String(keyLength * 8)} ` +
      `/P ${String(permissions)} /O ${hexString(O)} /U ${hexString(U)} ${filters}>>`,
    encrypt(object, data) {
      const salt = Buffer.from(isAes ? 'sAlT' : '');
      // Three bytes of object number, two of generation, which is always 0 here.
      const number = Buffer.concat([int32(object).subarray(0, 3), Buffer.alloc(2)]);
      const objectKey = hash('md5', key, number, salt).subarray(0, Math.min(keyLength + 5, 16));
      return isAes ? aesWithIv(objectKey, object, data) : rc4(objectKey, data);
    },
  };
}

/** ISO 32000-2, 7.6.4: AES-256. */
function revision6(user: string, owner: string, permissions: number): Encryption {
  const key = fixed('file key', 32);
  const entry = (name: string, password: string, userEntry: Bytes) => {
    const secret = Buffer.from(password, 'utf8');
    const [check, wrap] = [fixed(`${name} check`, 8), fixed(`${name} wrap`, 8)];
    const verifier = hash2B(secret, check, userEntry);
    const wrapped = aes(hash2B(secret, wrap, userEntry), Buffer.alloc(16), key, false);
    return { verifier: Buffer.concat([verifier, check, wrap]), wrapped };
  };
  const u = entry('user', user, Buffer.alloc(0));
  const o = entry('owner', owner, u.verifier);
  const marks = Buffer.from('Tadb');
  const perms = Buffer.concat([int32(permissions), int32(-1), marks, fixed('perms', 4)]);
  return {
    id: Buffer.from(ID).toString('hex'),
    dictionary:
      `<< /Filter /Standard /V 5 /R 6 /Length 256 /P ${String(permissions)} ` +
      `/U ${hexString(u.verifier)} /UE ${hexString(u.wrapped)} ` +
      `/O ${hexString(o.verifier)} /OE ${hexString(o.wrapped)} ` +
      `/Perms ${hexString(aes(key, null, perms, false))} ` +
      '/CF << /StdCF << /CFM /AESV3 /Length 32 /AuthEvent /DocOpen >> >> /StmF /StdCF /StrF /StdCF >>',
    encrypt: (object, data) => aesWithIv(key, object, data),
  };
}

const HASHES = ['sha256', 'sha384', 'sha512'] as const;

/** ISO 32000-2, algorithm 2.B. */
function hash2B(password: Bytes, salt: Bytes, userEntry: Bytes): Bytes {
  let key = hash('sha256', password, salt, userEntry);
  for (let round = 1; ; round++) {
    const once = Buffer.concat([password, key, userEntry]);
    const repeated = Buffer.concat(Array.from({ length: 64 }, () => once));
    const encrypted = aes(key.subarray(0, 16), key.subarray(16, 32), repeated, false);
    const remainder = encrypted.subarray(0, 16).reduce((sum, byte) => sum + byte, 0) % 3;
    key = hash(HASHES[remainder] ?? 'sha256', encrypted);
    if (round >= 64 && (encrypted.at(-1) ?? 0) <= round - 32) return key.subarray(0, 32);
  }
}
