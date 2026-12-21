import { config, defaultLocale, pages } from '../lib/site.ts';
import { buildSitemap } from '../lib/sitemap.ts';

export function GET(): Response {
  return new Response(buildSitemap(pages, config.origins.shell, defaultLocale), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
