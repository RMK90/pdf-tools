import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { fixture } from '../../../fixtures/index.ts';
import { createMupdfEngine, openFile } from './node.ts';

const folder = mkdtempSync(path.join(tmpdir(), 'pdf-core-'));
afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

test('reads a file from disk in pieces', () => {
  const file = path.join(folder, 'plain.pdf');
  const bytes = fixture('plain').make();
  writeFileSync(file, bytes);
  const { source, close } = openFile(file);
  expect(source.size).toBe(bytes.length);
  expect([...source.read(1, 3)]).toEqual([...bytes.slice(1, 4)]);
  expect(source.read(bytes.length - 2, 10)).toHaveLength(2);

  const engine = createMupdfEngine();
  expect(engine.pageCount(engine.open(source))).toBe(3);
  engine.closeAll();
  close();
});
