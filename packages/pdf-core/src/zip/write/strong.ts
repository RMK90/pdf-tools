import { encryptInPlace } from './aes.ts';

/** AES-256 as WinZip describes it (AE-2): salt, two bytes to tell a wrong password, the file, its seal. */
export const STRENGTH = 3;
const [SALT, KEY, CHECK, SEAL] = [16, 32, 2, 10];
const ROUNDS = 1000;

/** The pieces of the encrypted file, in order. It takes over the bytes. */
export async function encryptStrongly(
  password: string,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>[]> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT));
  const typed = new TextEncoder().encode(password);
  const secret = await crypto.subtle.importKey('raw', typed, 'PBKDF2', false, ['deriveBits']);
  const derived = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-1', salt, iterations: ROUNDS },
      secret,
      (KEY + KEY + CHECK) * 8,
    ),
  );
  encryptInPlace(derived.subarray(0, KEY), bytes);
  const sealing = await crypto.subtle.importKey(
    'raw',
    derived.subarray(KEY, KEY + KEY),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const seal = new Uint8Array(await crypto.subtle.sign('HMAC', sealing, bytes));
  return [salt, derived.slice(KEY + KEY), bytes, seal.slice(0, SEAL)];
}
