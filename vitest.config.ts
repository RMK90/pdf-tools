import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'packages/!(ui)',
      {
        test: {
          name: 'ui',
          include: ['packages/ui/src/**/*.test.ts'],
          // In the frame, the words of one language are loaded. The tests ask for all of them.
          setupFiles: ['packages/i18n/src/index.ts'],
        },
      },
      { test: { name: 'web', include: ['apps/web/src/**/*.test.ts'] } },
      { test: { name: 'tool-frame', include: ['apps/tool-frame/src/**/*.test.ts'] } },
      { test: { name: 'fixtures', include: ['fixtures/**/*.test.ts'] } },
      { test: { name: 'scripts', include: ['scripts/**/*.test.ts'] } },
    ],
  },
});
