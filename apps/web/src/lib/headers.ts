import { isHiddenFromSearch, strictTransport, type SiteConfig } from '@pdf-tools/config';

/**
 * What shell pages may load (D-026). Without ads, scripts of this site only.
 *
 * With ads, the strict policy that Google documents for AdSense, with hashes in place of a nonce,
 * since the pages are static files (D-103). Browsers that know "strict-dynamic" ignore
 * 'unsafe-inline', https: and http:, which are there for older ones. Google uses eval. It names no
 * hosts for its frames, because they change, so a frame may be of any https address.
 */
export function shellPolicy(
  { origins, flags }: Pick<SiteConfig, 'origins' | 'flags'>,
  hashes: readonly string[] = [],
): string {
  if (flags.ads && hashes.length === 0) throw new Error('The policy with ads needs a hash');
  const trusted = hashes.map((hash) => `'${hash}'`).join(' ');
  return [
    flags.ads
      ? `script-src ${trusted} 'unsafe-inline' 'unsafe-eval' 'strict-dynamic' https: http:`
      : "script-src 'self'",
    // Firefox and Safari treat saving a result as the frame going to its blob: address, and apply
    // the policy of this page. Such an address can only be made by a script that already runs.
    `frame-src ${origins.tool} blob:${flags.ads ? ' https:' : ''}`,
    "object-src 'none'",
    `base-uri ${flags.ads ? "'none'" : "'self'"}`,
  ].join('; ');
}

/** The headers of every page, in the "_headers" format that static hosts read. */
export function headersFile(
  config: Pick<SiteConfig, 'origins' | 'flags' | 'siteEnv'>,
  hashes?: readonly string[],
): string {
  return [
    '/*',
    `  Content-Security-Policy: ${shellPolicy(config, hashes)}`,
    '  X-Content-Type-Options: nosniff',
    ...Object.entries(strictTransport(config)).map(([name, value]) => `  ${name}: ${value}`),
    ...(isHiddenFromSearch(config) ? ['  X-Robots-Tag: noindex, nofollow'] : []),
    '',
    // The names of these files change with their content, so browsers never have to ask again.
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    // It has to be published, but nobody looks for it. Where every response says so already, a second
    // rule would send the header twice.
    ...(isHiddenFromSearch(config)
      ? []
      : ['/THIRD_PARTY_NOTICES.txt', '  X-Robots-Tag: noindex', '']),
  ].join('\n');
}

/**
 * Redirects in the "_redirects" format of static hosts. 302, because a later choice of language
 * by the browser would change it.
 */
export function redirectsFile({ defaultLocale }: Pick<SiteConfig, 'defaultLocale'>): string {
  return `/ /${defaultLocale}/ 302\n`;
}
