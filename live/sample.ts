import type { Page } from '@pdf-tools/tools';

/**
 * What the weekly run opens in Firefox and WebKit, while Chromium opens every page: each tool once, the
 * languages in turn, and the pages that are no tool in every language. Always the same ones.
 */
export function samplePaths(pages: readonly Page[]): ReadonlySet<string> {
  const languages = [...new Set(pages.map(({ locale }) => locale))];
  const tools = [...new Set(pages.flatMap(({ tool }) => (tool ? [tool.id] : [])))];
  return new Set(
    pages
      .filter(({ tool, variant, locale }) => {
        if (tool === undefined) return true;
        if (variant) return false;
        // A tool can be there in some languages alone.
        const own = languages.filter((one) =>
          pages.some((page) => page.tool?.id === tool.id && page.locale === one),
        );
        return own[tools.indexOf(tool.id) % own.length] === locale;
      })
      .map(({ path }) => path),
  );
}

/** Matches the tests of every other page. Their titles hold its path, with a space on each side. */
export function outsideSample(pages: readonly Page[]): RegExp {
  const sample = samplePaths(pages);
  const others = pages.map(({ path }) => path).filter((path) => !sample.has(path));
  // A build with one page for each tool leaves nothing out.
  if (others.length === 0) return /(?!)/;
  return new RegExp(`(?:^|\\s)(?:${others.join('|')})(?:\\s|$)`);
}
