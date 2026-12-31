import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';
import { needsOf } from '../ci/needs.ts';
import { NEVER_COMES } from './limits.ts';

/** Before every file of unit tests. Vitest gives up on "vi.waitFor" after a second, and has no setting for it. */
const { waitFor } = vi;
vi.waitFor = (callback, options) =>
  waitFor(callback, {
    timeout: NEVER_COMES,
    ...(typeof options === 'number' ? { timeout: options } : options),
  });

/**
 * A change of a document that no test reads runs no test. So a test may not read one: it would then fail after the
 * merge, in the work of someone else.
 */
const root = path.join(import.meta.dirname, '../..');
function refuse(file: unknown): void {
  if (typeof file !== 'string' && !(file instanceof URL)) return;
  const name = path.relative(root, path.resolve(file instanceof URL ? fileURLToPath(file) : file));
  if (name.startsWith('..') || path.isAbsolute(name)) return;
  if (needsOf(name.replaceAll('\\', '/'), 'here') === 'nothing')
    throw new Error(
      `${name} is of the kind that no test reads. Change that in scripts/ci/needs.ts.`,
    );
}
const guarded = (owner: object, name: string) => {
  const original = Reflect.get(owner, name) as (...values: unknown[]) => unknown;
  Reflect.set(owner, name, (...values: unknown[]) => {
    refuse(values[0]);
    return Reflect.apply(original, owner, values);
  });
};
if (!Reflect.has(fs, 'isGuarded')) {
  for (const name of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream'])
    guarded(fs, name);
  for (const name of ['readFile', 'open']) guarded(fs.promises, name);
  Reflect.set(fs, 'isGuarded', true);
  syncBuiltinESMExports();
}
