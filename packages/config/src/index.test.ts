import { describe, expect, test } from 'vitest';
import { isHiddenFromSearch, loadSiteConfig, robotsTxt } from './index.ts';

describe('defaults', () => {
  test('an empty environment gives the default config', () => {
    expect(loadSiteConfig({})).toEqual({
      siteEnv: 'development',
      SITE_NAME: 'PDF Tools',
      locales: ['en', 'ar'],
      defaultLocale: 'en',
      origins: {
        shell: 'http://localhost:4321',
        tool: 'http://localhost:4322',
        api: 'http://localhost:8080',
      },
      flags: { ads: false },
      ads: {
        adMinDistancePx: 120,
        slots: {
          'tool-middle': { mobile: [250, 250], tablet: [728, 90], desktop: [728, 90] },
          'tool-end': { mobile: [250, 250], tablet: [300, 250], desktop: [300, 250] },
        },
      },
      thirdParty: { scriptOrigins: [], frameOrigins: [] },
      limits: {
        desktop: { bytes: 200_000_000, pages: 4000 },
        mobile: { bytes: 60_000_000 },
        refuseAboveBytes: 500_000_000,
      },
      source: { repository: 'https://github.com/RMK90/pdf-tools' },
    });
  });
});

describe('overrides', () => {
  test('reads the site name', () => {
    expect(loadSiteConfig({ SITE_NAME: 'Example' }).SITE_NAME).toBe('Example');
  });

  test('reads a comma-separated locale list and a default locale', () => {
    const config = loadSiteConfig({ SITE_LOCALES: 'ar, en,ur', SITE_DEFAULT_LOCALE: 'ar' });
    expect(config.locales).toEqual(['ar', 'en', 'ur']);
    expect(config.defaultLocale).toBe('ar');
  });

  test('reads origins', () => {
    expect(
      loadSiteConfig({
        SHELL_ORIGIN: 'https://example.org',
        TOOL_ORIGIN: 'https://tool.example.org',
        API_ORIGIN: 'https://api.example.org',
      }).origins,
    ).toEqual({
      shell: 'https://example.org',
      tool: 'https://tool.example.org',
      api: 'https://api.example.org',
    });
  });

  test.each([
    ['true', true],
    ['false', false],
  ])('reads FEATURE_ADS=%s', (value, expected) => {
    expect(loadSiteConfig({ FEATURE_ADS: value }).flags).toEqual({ ads: expected });
  });

  test('reads the source repository and revision', () => {
    const revision = '0123456789abcdef0123456789abcdef01234567';
    expect(
      loadSiteConfig({ SOURCE_REPOSITORY: 'https://example.org/repo', SOURCE_REVISION: revision })
        .source,
    ).toEqual({ repository: 'https://example.org/repo', revision });
  });

  test('reads the distance between ads and the tool', () => {
    expect(loadSiteConfig({ AD_MIN_DISTANCE_PX: '200' }).ads.adMinDistancePx).toBe(200);
  });

  // An ad provider needs a recorded decision (D-026), so a build setting must not be enough.
  test('the allow-list of third parties cannot be changed from outside', () => {
    const env = { THIRD_PARTY: 'https://ads.example', SCRIPT_ORIGINS: 'https://ads.example' };
    expect(loadSiteConfig(env).thirdParty).toEqual({ scriptOrigins: [], frameOrigins: [] });
  });

  test('ignores unrelated variables', () => {
    expect(loadSiteConfig({ PATH: '/bin' })).toEqual(loadSiteConfig({}));
  });
});

describe('environments', () => {
  const hosts = { SHELL_ORIGIN: 'https://shell.example', TOOL_ORIGIN: 'https://tool.example' };

  test.each(['development', 'staging', 'production'])('reads SITE_ENV=%s', (siteEnv) => {
    expect(loadSiteConfig({ SITE_ENV: siteEnv, ...hosts }).siteEnv).toBe(siteEnv);
  });

  test('a published site has no API origin until one is given', () => {
    expect(loadSiteConfig({ SITE_ENV: 'staging', ...hosts }).origins).toEqual({
      shell: 'https://shell.example',
      tool: 'https://tool.example',
    });
  });

  test('only staging is hidden from search engines', () => {
    expect(
      ['development', 'staging', 'production'].map((siteEnv) =>
        isHiddenFromSearch(loadSiteConfig({ SITE_ENV: siteEnv, ...hosts })),
      ),
    ).toEqual([false, true, false]);
  });

  test.each([
    ['without origins', {}, /origins\.shell/],
    [
      'with an origin on this computer',
      { ...hosts, TOOL_ORIGIN: 'https://localhost:4322' },
      /origins\.tool/,
    ],
    [
      'with an address of this computer',
      { ...hosts, SHELL_ORIGIN: 'https://127.0.0.1' },
      /origins\.shell/,
    ],
    ['without https', { ...hosts, SHELL_ORIGIN: 'http://shell.example' }, /origins\.shell/],
  ])('a published site is refused %s', (_name, env, message) => {
    expect(() => loadSiteConfig({ SITE_ENV: 'staging', ...env })).toThrow(message);
    expect(() => loadSiteConfig({ SITE_ENV: 'production', ...env })).toThrow(message);
  });
});

describe('invalid input is rejected', () => {
  test.each([
    ['unknown environment', { SITE_ENV: 'test' }, /siteEnv/],
    ['blank site name', { SITE_NAME: '  ' }, /SITE_NAME/],
    ['empty locale list', { SITE_LOCALES: '' }, /locales/],
    ['malformed locale', { SITE_LOCALES: 'en,not a locale' }, /locales/],
    ['repeated locale', { SITE_LOCALES: 'en,en' }, /locales/],
    ['default locale outside the list', { SITE_DEFAULT_LOCALE: 'fr' }, /defaultLocale/],
    ['origin that is not a URL', { TOOL_ORIGIN: 'tool' }, /origins\.tool/],
    ['origin with a path', { SHELL_ORIGIN: 'https://example.org/app' }, /origins\.shell/],
    ['origin that is not http', { API_ORIGIN: 'ftp://example.org' }, /origins\.api/],
    [
      'tool origin equal to shell origin',
      { SHELL_ORIGIN: 'https://example.org', TOOL_ORIGIN: 'https://example.org' },
      /origins\.tool/,
    ],
    ['repository that is not https', { SOURCE_REPOSITORY: 'http://a.b/c' }, /source\.repository/],
    ['shortened revision', { SOURCE_REVISION: '0123abc' }, /source\.revision/],
    ['flag that is not true or false', { FEATURE_ADS: 'yes' }, /flags\.ads/],
    ['negative ad distance', { AD_MIN_DISTANCE_PX: '-1' }, /ads\.adMinDistancePx/],
    ['blank ad distance', { AD_MIN_DISTANCE_PX: '' }, /ads\.adMinDistancePx/],
  ])('%s', (_name, env, message) => {
    expect(() => loadSiteConfig(env)).toThrow(message);
  });
});

describe('robots.txt', () => {
  const staging = loadSiteConfig({
    SITE_ENV: 'staging',
    SHELL_ORIGIN: 'https://shell.example',
    TOOL_ORIGIN: 'https://tool.example',
  });

  test('keeps every crawler out of staging, and names no sitemap', () => {
    expect(robotsTxt(staging, 'https://shell.example/sitemap.xml')).toBe(
      'User-agent: *\nDisallow: /\n',
    );
  });

  test('lets crawlers in elsewhere, and names the sitemap', () => {
    expect(robotsTxt(loadSiteConfig({}), 'https://a.example/sitemap.xml')).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://a.example/sitemap.xml\n',
    );
  });
});
