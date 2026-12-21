import { expect, test } from 'vitest';
import { expectedPackages } from './coverage.ts';

const lockfile = `---
lockfileVersion: '9.0'
packages:
  'pnpm@1.0.0':
    resolution: {integrity: x}
---
lockfileVersion: '9.0'
importers:
  .:
    devDependencies:
      node:
        specifier: runtime:26.0.0
        version: runtime:26.0.0
      local:
        specifier: workspace:*
        version: link:packages/local
  packages/local:
    dependencies:
      '@scope/plain':
        specifier: 1.0.0
        version: 1.0.0(peer@2.0.0)
packages:
  '@scope/plain@1.0.0':
    resolution: {integrity: x}
  linux-glibc@1.0.0:
    cpu: [x64]
    os: [linux]
    libc: [glibc]
  linux-musl@1.0.0:
    cpu: [x64]
    os: [linux]
    libc: [musl]
  mac@1.0.0:
    cpu: [arm64]
    os: [darwin]
  not-windows@1.0.0:
    os: ['!win32']
  wasm@1.0.0:
    cpu: [wasm32]
  only-for-wasm@1.0.0:
    resolution: {integrity: x}
  node@runtime:26.0.0:
    resolution: {type: variations}
snapshots:
  '@scope/plain@1.0.0(peer@2.0.0)':
    dependencies:
      not-windows: 1.0.0
    optionalDependencies:
      linux-glibc: 1.0.0
      linux-musl: 1.0.0
      mac: 1.0.0
      wasm: 1.0.0
  linux-glibc@1.0.0: {}
  linux-musl@1.0.0: {}
  mac@1.0.0: {}
  not-windows@1.0.0:
    dependencies:
      '@scope/plain': 1.0.0(peer@2.0.0)
  wasm@1.0.0:
    dependencies:
      only-for-wasm: 1.0.0
  only-for-wasm@1.0.0: {}
  node@runtime:26.0.0: {}
`;

test('lists project packages that install on one platform', () => {
  const platforms = { os: ['linux'], cpu: ['x64'], libc: ['glibc'] };
  expect(expectedPackages(lockfile, platforms)).toEqual([
    '@scope/plain@1.0.0',
    'linux-glibc@1.0.0',
    'node@26.0.0',
    'not-windows@1.0.0',
  ]);
});

test('covers several platforms at once', () => {
  const platforms = { os: ['win32', 'darwin'], cpu: ['x64', 'arm64'], libc: ['glibc', 'musl'] };
  expect(expectedPackages(lockfile, platforms)).toEqual([
    '@scope/plain@1.0.0',
    'mac@1.0.0',
    'node@26.0.0',
    'not-windows@1.0.0',
  ]);
});

test('can leave out development tools and packages tied to a platform', () => {
  const platforms = { os: [], cpu: [], libc: [] };
  expect(expectedPackages(lockfile, platforms, { production: true })).toEqual([
    '@scope/plain@1.0.0',
  ]);
});
