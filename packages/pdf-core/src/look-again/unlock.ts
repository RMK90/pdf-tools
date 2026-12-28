import type { Dict } from './values.ts';

type Bytes = Uint8Array<ArrayBuffer>;
const NOTHING = new Uint8Array(16);

/**
 * The key of a file that we locked with AES-256 (ISO 32000-2, 7.6.4.3.3 and 7.6.4.3.4), from the
 * password. With the cryptography of the browser, not that of the engine.
 */
export async function keyOf(lock: Dict, password: string): Promise<CryptoKey> {
  const [user, wrapped] = [lock.get('U'), lock.get('UE')];
  if (lock.get('R') !== 6 || !(user instanceof Uint8Array) || !(wrapped instanceof Uint8Array))
    throw new Error('Locked in another way');
  const word = new TextEncoder().encode(password).slice(0, 127);
  if (!isSame(await mixed(word, user.slice(32, 40)), user.subarray(0, 32)))
    throw new Error('Another password');
  const key = await aes(await mixed(word, user.slice(40, 48)), ['encrypt', 'decrypt']);
  // The browser wants to find padding at the end. This is what it looks like here.
  const last = await crypto.subtle.encrypt(
    { name: 'AES-CBC', iv: wrapped.slice(-16) },
    key,
    new Uint8Array(),
  );
  const whole = joined([wrapped, new Uint8Array(last)]);
  const plain = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: NOTHING }, key, whole);
  return aes(new Uint8Array(plain), ['decrypt']);
}

/** The first 16 bytes only start the chain. */
export async function unlocked(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
  if (data.length < 32) return new Uint8Array();
  const iv = data.slice(0, 16);
  const plain = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, data.slice(16));
  return new Uint8Array(plain);
}

/** Algorithm 2.B for the user password. */
async function mixed(word: Bytes, salt: Bytes): Promise<Bytes> {
  let key = await hash('SHA-256', joined([word, salt]));
  for (let round = 0; ; round++) {
    const once = joined([word, key]);
    const many = joined(Array.from({ length: 64 }, () => once));
    const with16 = await aes(key.slice(0, 16), ['encrypt']);
    const code = await crypto.subtle.encrypt(
      { name: 'AES-CBC', iv: key.slice(16, 32) },
      with16,
      many,
    );
    // Without the padding that the browser adds.
    const mix = new Uint8Array(code, 0, many.length);
    const sum = mix.subarray(0, 16).reduce((all, byte) => all + byte, 0) % 3;
    key = await hash((['SHA-256', 'SHA-384', 'SHA-512'] as const)[sum] ?? 'SHA-256', mix);
    if (round >= 63 && (mix.at(-1) ?? 0) <= round + 1 - 32) return key.slice(0, 32);
  }
}

const hash = async (name: string, data: Bytes): Promise<Bytes> =>
  new Uint8Array(await crypto.subtle.digest(name, data));
const aes = (key: Bytes, uses: KeyUsage[]) =>
  crypto.subtle.importKey('raw', key, 'AES-CBC', false, uses);
const isSame = (one: Uint8Array, other: Uint8Array) =>
  one.length === other.length && one.every((byte, at) => byte === other[at]);

function joined(parts: readonly Uint8Array[]): Bytes {
  const all = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}
