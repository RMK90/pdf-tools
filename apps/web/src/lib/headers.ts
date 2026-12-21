import type { SiteConfig } from '@pdf-tools/config';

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
export function headersFile(config: Pick<SiteConfig, 'origins' | 'thirdParty'>): string {
  return [
    '/*',
    `  Content-Security-Policy: ${shellPolicy(config)}`,
    '  X-Content-Type-Options: nosniff',
    '',
  ].join('\n');
}
