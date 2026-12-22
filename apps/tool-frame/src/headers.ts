import { isHiddenFromSearch, type SiteConfig } from '@pdf-tools/config';

type Headers = Readonly<Record<string, string>>;

/** Response headers of the tool origin (SPECS.md 7.1). Apply to every response. */
export function documentHeaders(origins: SiteConfig['origins']): Headers {
  return {
    'Content-Security-Policy': [
      "default-src 'none'",
      // WebAssembly needs its own permission. It does not allow eval of JavaScript.
      "script-src 'self' 'wasm-unsafe-eval'",
      "worker-src 'self' blob:",
      "style-src 'self'",
      "img-src 'self' blob: data:",
      "font-src 'self'",
      ['connect-src', "'self'", ...(origins.api === undefined ? [] : [origins.api])].join(' '),
      `frame-ancestors ${origins.shell}`,
      "base-uri 'none'",
      "form-action 'none'",
    ].join('; '),
    // The tool also opens as a page of its own. No page that opened it keeps a hold of its window.
    'Cross-Origin-Opener-Policy': 'same-origin',
    // Asks the browser not to share a process or document.domain with other origins of the site.
    'Origin-Agent-Cluster': '?1',
    'Permissions-Policy':
      'camera=(), display-capture=(), geolocation=(), microphone=(), payment=(), usb=()',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
}

/** Extra headers for files under /assets/. No other origin has a reason to load them. */
export const assetHeaders: Headers = { 'Cross-Origin-Resource-Policy': 'same-origin' };

/** The same rules in the "_headers" format that static hosts read. */
export function headersFile(config: Pick<SiteConfig, 'origins' | 'siteEnv'>): string {
  const rule = (path: string, headers: Headers) =>
    [path, ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`), ''].join('\n');
  const all = {
    ...documentHeaders(config.origins),
    ...(isHiddenFromSearch(config) ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
  };
  return `${rule('/*', all)}\n${rule('/assets/*', assetHeaders)}`;
}
