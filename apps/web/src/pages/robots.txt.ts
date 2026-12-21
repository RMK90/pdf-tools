import { robotsTxt } from '@pdf-tools/config';
import { absoluteUrl, config } from '../lib/site.ts';

export function GET(): Response {
  return new Response(robotsTxt(config, absoluteUrl('/sitemap.xml')));
}
