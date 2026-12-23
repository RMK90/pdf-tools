import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Apart from "pnpm test", as it keeps every processor busy for about a minute. */
export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: { include: ['scripts/sizes/**/*.slow.ts'], testTimeout: 600_000 },
});
