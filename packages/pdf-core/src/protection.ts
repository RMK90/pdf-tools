/**
 * The password rule for results (D-043): a result made from one file that needed a password is
 * saved with AES-256 and that same password, as user and owner password, restricting nothing.
 * Any other result has no password.
 */

/**
 * A value in MuPDF's option string, which a comma would otherwise end. MuPDF reads it as CSV does:
 * in double quotes, with each double quote inside written twice. Backslashes stay as they are.
 */
export function optionValue(text: string): string {
  return `"${text.replaceAll('"', '""')}"`;
}

/** Save options for a result, from the password its file needed, if it needed one. */
export function protectionOptions(password: string | undefined): string {
  if (password === undefined) return 'encrypt=none';
  return encryptionOptions({ user: password, owner: password, permissions: -1 });
}

function encryptionOptions(values: { user: string; owner: string; permissions: number }): string {
  const [user, owner] = [optionValue(values.user), optionValue(values.owner)];
  const permissions = String(values.permissions);
  return `encrypt=aes-256,user-password=${user},owner-password=${owner},permissions=${permissions}`;
}

/** What a protected file asks programs not to allow. */
export interface Forbidden {
  readonly print: boolean;
  readonly copy: boolean;
  readonly edit: boolean;
}

/**
 * The bits of ISO 32000-2, table 22. Reading aloud for people who cannot see (bit 10) is never
 * forbidden. Editing is also adding notes, filling in fields and moving pages.
 */
const BITS: Readonly<Record<keyof Forbidden, number>> = {
  print: (1 << 2) | (1 << 11),
  copy: 1 << 4,
  edit: (1 << 3) | (1 << 5) | (1 << 8) | (1 << 10),
};

/** The longest password that AES-256 takes, in bytes of UTF-8. */
const MAX_PASSWORD_BYTES = 127;

/** Table B.1 of RFC 3454: soft hyphens, joiners and marks that choose between shapes. */
const INVISIBLE =
  /\u00AD|\u034F|\u1806|[\u180B-\u180D]|[\u200B-\u200D]|\u2060|[\uFE00-\uFE0F]|\uFEFF/g;

/**
 * A password as the standard has it prepared before use (SASLprep, RFC 4013): one form for letters
 * that can be written in several ways, plain spaces, and nothing that cannot be seen. Programs that
 * follow the standard do this to what is typed, so the file has to be locked with the same.
 */
export function preparedPassword(password: string): string {
  return password
    .replace(INVISIBLE, '')
    .replace(/\p{Zs}/gu, ' ')
    .normalize('NFKC');
}

/** Save options that lock a file with a password a person chose. */
export function lockOptions(chosen: string, forbid: Forbidden): string {
  const user = preparedPassword(chosen);
  const { length } = new TextEncoder().encode(user);
  if (length === 0 || length > MAX_PASSWORD_BYTES) throw new Error('Not a usable password');
  const forbidden = (Object.keys(BITS) as (keyof Forbidden)[]).reduce(
    (sum, name) => (forbid[name] ? sum | BITS[name] : sum),
    0,
  );
  // Whoever has the owner password has no limits. With limits it is random, and nobody learns it.
  const owner = forbidden === 0 ? user : randomPassword();
  return encryptionOptions({ user, owner, permissions: ~forbidden });
}

function randomPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
