import { config } from '../lib/site.ts';

/**
 * Names the account that may sell ads on this site, which is how Google AdSense verifies the site.
 * It turns no ads on. Only the pages have this file: the tool origin never carries ads.
 */
const SELLERS = [`google.com, ${config.ads.provider.publisher}, DIRECT, f08c47fec0942fa0`];

export function GET(): Response {
  return new Response(SELLERS.map((line) => `${line}\n`).join(''));
}
