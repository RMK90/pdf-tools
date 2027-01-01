import * as mupdf from 'mupdf';
import { describe, expect, test } from 'vitest';
import { AWKWARD_PASSWORD, fixture } from '../../../fixtures/index.ts';
import { bytesSource } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';
import { preparedPassword } from './protection.ts';

const NOTHING = { print: false, copy: false, edit: false };
const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

function open(name: string) {
  const engine = createMupdfEngine();
  const { make, password } = fixture(name);
  return { engine, id: engine.open(bytesSource(make()), password) };
}

/** As another program sees the file, with a password or none. */
function seen(bytes: Uint8Array, password?: string) {
  const document = mupdf.Document.openDocument(bytes, 'application/pdf');
  const pdf = document.asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const needsPassword = pdf.needsPassword();
  const opens = !needsPassword || pdf.authenticatePassword(password ?? '') > 0;
  const encrypt = pdf.getTrailer().get('Encrypt');
  return {
    needsPassword,
    opens,
    version: encrypt.isNull() ? 0 : encrypt.get('V').asNumber(),
    allows: (
      ['print', 'copy', 'edit', 'annotate', 'form', 'accessibility', 'assemble'] as const
    ).filter((permission) => document.hasPermission(permission)),
    text: opens ? pdf.loadPage(0).toStructuredText('').asText() : '',
  };
}

describe('protect', () => {
  test.each([
    ['simple', 'secret'],
    ['separators and quotes', AWKWARD_PASSWORD],
    ['spaces at both ends', '  two  words  '],
    ['a backslash and a quote at the end', 'x\\y"'],
    ['Arabic', 'كلمة سرّ طويلة'],
    ['emoji', '🔐🗝️👨‍👩‍👧'],
    ['what looks like an option', 'encrypt=none,permissions=-1'],
    ['127 bytes, the longest there is', 'a'.repeat(127)],
  ])('locks with a password: %s', async (_name, password) => {
    const { engine, id } = open('plain');
    const bytes = await bytesOf(engine.protect(id, { password, forbid: NOTHING }));
    expect(seen(bytes)).toMatchObject({ needsPassword: true, opens: false });
    expect(seen(bytes, `${password}x`.slice(-127)).opens && password.length < 127).toBe(false);
    // As typed, in this engine; and as programs that follow the standard prepare it.
    expect(() => engine.open(bytesSource(bytes), password)).not.toThrow();
    expect(seen(bytes, preparedPassword(password))).toMatchObject({ opens: true, version: 5 });
  });

  test('allows everything when nothing is forbidden', async () => {
    const { engine, id } = open('plain');
    const bytes = await bytesOf(engine.protect(id, { password: 'secret', forbid: NOTHING }));
    expect(seen(bytes, 'secret').allows).toHaveLength(7);
  });

  test.each([
    ['print', ['copy', 'edit', 'annotate', 'form', 'accessibility', 'assemble']],
    ['copy', ['print', 'edit', 'annotate', 'form', 'accessibility', 'assemble']],
    // Changing a file is also adding notes, filling in and moving pages.
    ['edit', ['print', 'copy', 'accessibility']],
  ] as const)('forbids to %s, also for who has the password', async (what, allows) => {
    const { engine, id } = open('plain');
    const forbid = { ...NOTHING, [what]: true };
    const bytes = await bytesOf(engine.protect(id, { password: 'secret', forbid }));
    expect(seen(bytes, 'secret').allows).toEqual(allows);
  });

  test('gives a locked file a new password in place of the old one', async () => {
    const { engine, id } = open('encrypted-rc4-128');
    const bytes = await bytesOf(engine.protect(id, { password: 'new', forbid: NOTHING }));
    expect(seen(bytes, 'secret').opens).toBe(false);
    expect(seen(bytes, 'new')).toMatchObject({ opens: true, version: 5 });
    expect(seen(bytes, 'new').text).toContain('Secret page 1');
  });

  test.each(['', 'a'.repeat(128), 'ك'.repeat(64)])(
    'refuses a password that cannot be: %s',
    (password) => {
      const { engine, id } = open('plain');
      expect(() => engine.protect(id, { password, forbid: NOTHING })).toThrow('engine-failure');
    },
  );
});

describe('unlock', () => {
  test.each([
    ['encrypted-rc4-40', 'password'],
    ['encrypted-rc4-128', 'password'],
    ['encrypted-aes-128', 'password'],
    ['encrypted-aes-256', 'password'],
    ['encrypted-awkward-password', 'password'],
    ['encrypted-owner-only', 'limits'],
  ])('removes what protects %s', async (name, had) => {
    const { engine, id } = open(name);
    const result = engine.unlock(id);
    expect(result.had).toBe(had);
    const after = seen(await bytesOf(result.file));
    expect(after).toMatchObject({ needsPassword: false, version: 0 });
    expect(after.allows).toHaveLength(7);
    expect(after.text).toContain('Secret page 1');
  });

  test('gives back a file without protection as it was', async () => {
    const { engine, id } = open('plain');
    const { file, had } = engine.unlock(id);
    expect(had).toBe('nothing');
    expect(await bytesOf(file)).toEqual(fixture('plain').make());
  });

  test('never gets as far as a file whose password is wrong or missing', () => {
    const engine = createMupdfEngine();
    const source = bytesSource(fixture('encrypted-aes-256').make());
    for (const password of [undefined, '', 'wrong', 'Secret', 'secret ']) {
      expect(() => engine.open(source, password)).toThrow('encrypted-needs-password');
    }
  });
});

test('the file that was opened can still be used after both', () => {
  const { engine, id } = open('encrypted-aes-256');
  engine.protect(id, { password: 'new', forbid: NOTHING });
  engine.unlock(id);
  expect(engine.extractText(id, 0)).toContain('Secret page 1');
});

describe('openLike', () => {
  test('opens what was made of a file with the password of that file, and keeps to it', async () => {
    const { engine, id } = open('encrypted-aes-256');
    const made = await bytesOf(engine.save(id, { protectLike: id }));
    expect(seen(made).needsPassword).toBe(true);
    const again = engine.openLike(bytesSource(made), id);
    const next = await bytesOf(engine.save(again, { protectLike: again }));
    expect(seen(next, fixture('encrypted-aes-256').password)).toMatchObject({
      needsPassword: true,
      opens: true,
    });
  });
  test('a file without one needs none', async () => {
    const { engine, id } = open('plain');
    const again = engine.openLike(bytesSource(await bytesOf(engine.save(id))), id);
    expect(engine.pageCount(again)).toBe(engine.pageCount(id));
  });
});
