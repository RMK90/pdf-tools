# Protect and unlock: what changes and what is kept

Code: `packages/pdf-core/src/protection.ts`, `protect` and `unlock` in
`packages/pdf-core/src/mupdf-engine.ts`, and `packages/ui/src/new-password.tsx`. Proof:
`packages/pdf-core/src/protect.test.ts`, the `protect-*` and `unlock-*` golden cases, and
`e2e/protection.spec.ts`.

## Protect

- AES-256 (revision 6), whatever the file had before. A file that needs a password is opened with it
  first; the new password takes its place.
- The password is prepared as ISO 32000-2 asks (SASLprep): one form for letters that can be written in
  several ways, plain spaces, and no invisible characters. Programs that follow the standard do the
  same to what people type. When this site opens a file, it tries what was typed, then the prepared
  form. At most 127 bytes of UTF-8.
- Limits: no printing (bits 3 and 12), no copying (bit 5), no changes (bits 4, 6, 9 and 11: contents,
  notes, form fields, pages). Reading aloud for people who cannot see is never forbidden.
- With limits, the owner password is 24 random bytes that are thrown away. With the same password for
  both, everyone who can open the file would be its owner, and no limit would apply. Without limits the
  two are the same.
- Limits are requests to programs. The page says so.

## Unlock

- One step: the password and "Unlock PDF", or Enter. A wrong password keeps the field, with its text chosen.
- A file that needs a password to open is unlocked only with the password the person enters. Nothing
  guesses (hard rule 12).
- Limits on a file that opens freely are removed without asking (D-030).
- A file without protection comes back byte for byte, and the tool says so.

## Both

Everything else in the file stays: the document is saved again, not rebuilt. A certificate-based
signature is no longer valid afterwards, which the page says.

## Where the password is

In the two fields, then in the call to the worker, which ends when the file is saved. It is never in
the state of the tool, and the fields are gone once the work starts.
