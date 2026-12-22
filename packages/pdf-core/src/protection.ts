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
  const value = optionValue(password);
  return `encrypt=aes-256,user-password=${value},owner-password=${value},permissions=-1`;
}
