import { isHiddenFromSearch, strictTransport, type SiteConfig } from '@pdf-tools/config';

/**
 * What shell pages may load (D-026). Scripts and frames of third parties come from a list in
 * packages/config, which is empty until an ad provider is chosen.
 */
export function shellPolicy({
  origins,
  thirdParty,
}: Pick<SiteConfig, 'origins' | 'thirdParty'>): string {
  return [
    ["script-src 'self'", ...thirdParty.scriptOrigins],
    // Firefox and Safari treat saving a result as the frame going to its blob: address, and apply
    // the policy of this page. Such an address can only be made by a script that already runs.
    [`frame-src ${origins.tool} blob:`, ...thirdParty.frameOrigins],
    ["object-src 'none'"],
    ["base-uri 'self'"],
  ]
    .map((directive) => directive.join(' '))
    .join('; ');
}

/** The headers of every page, in the "_headers" format that static hosts read. */
export function headersFile(
  config: Pick<SiteConfig, 'origins' | 'thirdParty' | 'siteEnv'>,
): string {
  return [
    '/*',
    `  Content-Security-Policy: ${shellPolicy(config)}`,
    '  X-Content-Type-Options: nosniff',
    ...Object.entries(strictTransport(config)).map(([name, value]) => `  ${name}: ${value}`),
    ...(isHiddenFromSearch(config) ? ['  X-Robots-Tag: noindex, nofollow'] : []),
    '',
    // The names of these files change with their content, so browsers never have to ask again.
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
  ].join('\n');
}

/**
 * Redirects in the "_redirects" format of static hosts. 302, because a later choice of language
 * by the browser would change it.
 */
export function redirectsFile({ defaultLocale }: Pick<SiteConfig, 'defaultLocale'>): string {
  return `/ /${defaultLocale}/ 302\n`;
}
