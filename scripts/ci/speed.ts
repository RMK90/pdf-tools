/**
 * What can change the speed of a tool: the engine and its workers, the work of the tools, the grid of
 * pages, the viewer, and the versions of all packages. Only these make a pull request run the
 * benchmark of the engine, see docs/TESTING.md. All benchmarks run once a week.
 */
export const speedPaths: readonly string[] = [
  'packages/pdf-core/',
  'packages/reading/',
  'apps/tool-frame/src/',
  'packages/ui/src/page-grid.tsx',
  'packages/ui/src/pages.ts',
  'packages/ui/src/page-stage.tsx',
  'packages/ui/src/scroll-box.ts',
  'packages/ui/src/use-reorder.ts',
  'packages/ui/src/split-parts.ts',
  'packages/ui/src/viewer.tsx',
  'packages/ui/src/viewer-zoom.ts',
  'scripts/bench/',
  'pnpm-lock.yaml',
];

/** An empty list is a mistake in asking for it, never a reason to leave something out. */
export const canChangeSpeed = (files: readonly string[]): boolean =>
  files.length === 0 || files.some((file) => speedPaths.some((place) => file.startsWith(place)));
