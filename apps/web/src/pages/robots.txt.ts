import { absoluteUrl } from '../lib/site.ts';

/** Pages marked "noindex" stay crawlable, because crawlers must read the mark to obey it. */
export function GET(): Response {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`);
}
