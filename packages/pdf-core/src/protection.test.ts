import * as mupdf from 'mupdf';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { bytesSource, type DocumentId, type Engine } from './engine.ts';
import { createMupdfEngine } from './mupdf-engine.ts';
import { protectionOptions } from './protection.ts';

// Saving with AES-256 derives keys slowly by design.
vi.setConfig({ testTimeout: 30_000 });

let engine: Engine;
beforeEach(() => {
  engine = createMupdfEngine();
});
afterEach(() => {
  engine.closeAll();
});

const PERMISSIONS = ['print', 'copy', 'edit', 'annotate', 'form', 'accessibility', 'assemble'];

/** What a result asks of whoever opens it. */
async function protectionOf(blob: Blob, password: string | undefined) {
  const document = mupdf.Document.openDocument(await blob.arrayBuffer(), 'application/pdf');
  const pdf = document.asPDF();
  if (pdf === null) throw new Error('Not a PDF');
  const needsPassword = pdf.needsPassword();
  const opens =
    !needsPassword || (password !== undefined && pdf.authenticatePassword(password) > 0);
  const refusesOthers = !needsPassword || pdf.authenticatePassword(`${password ?? ''}x`) === 0;
  const encrypt = pdf.getTrailer().get('Encrypt');
  return {
    needsPassword,
    opens,
    refusesOthers,
    // V 5 is AES with 256-bit keys.
    version: encrypt.isNull() ? undefined : encrypt.get('V').asNumber(),
    allows: PERMISSIONS.filter((permission) =>
      document.hasPermission(permission as mupdf.DocumentPermission),
    ),
  };
}

const openFixture = (name: Parameters<typeof fixture>[0]) => {
  const { make, password } = fixture(name);
  return { id: engine.open(bytesSource(make()), password), password };
};
const firstPageOf = (id: DocumentId) => engine.assemble([{ document: id, page: 0 }]);

describe('a result made from one file that needed a password', () => {
  test.each(['encrypted-aes-256', 'encrypted-rc4-40', 'encrypted-awkward-password'] as const)(
    'from %s is AES-256 with the same password, and restricts nothing',
    async (name) => {
      const { id, password } = openFixture(name);
      const result = engine.save(firstPageOf(id), { protectLike: id });
      expect(await protectionOf(result, password)).toEqual({
        needsPassword: true,
        opens: true,
        refusesOthers: true,
        version: 5,
        allows: PERMISSIONS,
      });
    },
  );

  test('also when compressed', async () => {
    const { id, password } = openFixture('encrypted-aes-256');
    const { file, unchanged } = engine.compress(id, { preset: 'balanced' });
    expect(unchanged).toBe(false);
    expect(await protectionOf(file, password)).toMatchObject({
      opens: true,
      refusesOthers: true,
      version: 5,
      allows: PERMISSIONS,
    });
  });

  test('unless compressing cannot make it smaller: then it is the file as it was', async () => {
    const { make, password } = fixture('encrypted-rc4-128');
    const bytes = make();
    const id = engine.open(bytesSource(bytes), password);
    const { file, unchanged } = engine.compress(id, { preset: 'balanced' });
    expect(unchanged).toBe(true);
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(bytes);
  });
});

describe('a result made from a file that opens without a password', () => {
  test.each(['encrypted-owner-only', 'plain'] as const)('from %s has no password', async (name) => {
    const { id } = openFixture(name);
    const saved = engine.save(firstPageOf(id), { protectLike: id });
    const compressed = engine.compress(id, { preset: 'balanced' }).file;
    for (const result of [saved, compressed]) {
      expect(await protectionOf(result, undefined)).toMatchObject({
        needsPassword: false,
        version: undefined,
      });
    }
  });
});

test('a result saved without protectLike has no password, whatever its pages came from', async () => {
  const { id } = openFixture('encrypted-aes-256');
  const result = engine.save(firstPageOf(id));
  expect((await protectionOf(result, undefined)).needsPassword).toBe(false);
});

test('a result without a password is saved with the current option, not the deprecated one', () => {
  // MuPDF warns that "decrypt" is deprecated, and names "encrypt=none" in its place.
  expect(protectionOptions(undefined)).toBe('encrypt=none');
});
