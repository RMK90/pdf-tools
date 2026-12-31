import { readdirSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';
import { HANGS, NEVER_COMES } from './scripts/unit/limits.ts';

/** A project takes the limits only when it says that it extends this file. */
const project = (name: string, include: string, setupFiles: readonly string[] = []) => ({
  extends: true as const,
  test: { name, include: [`${include}/**/*.test.ts`], setupFiles: [...setupFiles] },
});

export default defineConfig({
  test: {
    // Limits in time stand here alone, never in a test: scripts/unit/no-clock.test.ts.
    testTimeout: HANGS,
    hookTimeout: HANGS,
    expect: { poll: { timeout: NEVER_COMES } },
    setupFiles: [path.join(import.meta.dirname, 'scripts/unit/patience.ts')],
    projects: [
      ...readdirSync('packages')
        .filter((name) => name !== 'ui')
        .map((name) => project(`@pdf-tools/${name}`, `packages/${name}`)),
      // In the frame, the words of one language are loaded. The tests ask for all of them.
      project('ui', 'packages/ui/src', ['packages/i18n/src/index.ts']),
      project('web', 'apps/web/src'),
      project('tool-frame', 'apps/tool-frame/src'),
      project('fixtures', 'fixtures'),
      project('scripts', 'scripts'),
    ],
  },
});
