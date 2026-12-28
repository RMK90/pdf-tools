import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Makes the encoder for JPG files from its source, with clang and its linker for WebAssembly. Only after a
 * change of the source: the result is in the repository, and a test says when it is of another source.
 */
const folder = new URL('../../apps/tool-frame/src/pictures/jpeg/', import.meta.url);
const source = new URL('encoder.c', folder);
const at = (name: string) => fileURLToPath(new URL(name, folder));

const { status, stderr, error } = spawnSync(
  'clang',
  [
    ...['--target=wasm32', '-O3', '-ffreestanding', '-nostdlib', '-fno-builtin'],
    ...['-Wall', '-Wextra', '-Werror', '-Wl,--no-entry', '-Wl,--strip-all'],
    ...['-o', at('encoder.wasm'), fileURLToPath(source)],
  ],
  { encoding: 'utf8' },
);
if (status !== 0) {
  console.error(error?.message ?? stderr);
  process.exit(1);
}
const text = readFileSync(source, 'utf8').replaceAll('\r\n', '\n');
writeFileSync(at('encoder.wasm.sha256'), `${createHash('sha256').update(text).digest('hex')}\n`);
console.log(`encoder.wasm: ${String(readFileSync(at('encoder.wasm')).length)} bytes`);
