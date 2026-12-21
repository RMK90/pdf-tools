import type { Page } from '@pdf-tools/tools';

/** Builds sitemap XML for the indexable pages. "x-default" is the default locale. */
export function buildSitemap(
  pages: readonly Page[],
  origin: string,
  defaultLocale: string,
): string {
  // URL encoding leaves no character that XML would need escaped: paths hold only checked slugs.
  const absolute = (path: string) => new URL(path, origin).href;

  const entries = pages
    .filter((page) => page.indexable)
    .map((page) => {
      const alternates = Object.entries(page.alternates);
      const links = [
        ...alternates,
        ...alternates
          .filter(([locale]) => locale === defaultLocale)
          .map(([, path]) => ['x-default', path] as const),
      ].map(
        ([lang, path]) =>
          `    <xhtml:link rel="alternate" hreflang="${lang}" href="${absolute(path)}"/>`,
      );
      return ['  <url>', `    <loc>${absolute(page.path)}</loc>`, ...links, '  </url>'].join('\n');
    });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}
