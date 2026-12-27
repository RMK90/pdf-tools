import { describe, expect, test } from 'vitest';
import { exampleProduction } from './example.ts';
import {
  isAdTest,
  isHiddenFromSearch,
  loadSiteConfig,
  tooManyOnPhones,
  placeholdersIn,
  privacyFacts,
  robotsTxt,
  strictTransport,
  type Env,
} from './index.ts';

/** What a production build needs besides its origins. */
const real = {
  SITE_NAME: 'Example',
  OPERATOR_NAME: 'Example Operator',
  CONTACT_EMAIL: 'contact@pdf-tools.example',
  GOVERNING_LAW_EN: 'the law of Examplia',
  GOVERNING_LAW_AR: 'قانون إكزامبليا',
};

const on = <Sizes extends object>(sizes: Sizes) => ({ enabled: true, ...sizes });

describe('defaults', () => {
  test('an empty environment gives the default config', () => {
    expect(loadSiteConfig({})).toEqual({
      siteEnv: 'development',
      SITE_NAME: 'PDF Tools',
      locales: ['en', 'ar', 'es', 'pt', 'fr', 'de', 'it'],
      defaultLocale: 'en',
      origins: {
        shell: 'http://localhost:4321',
        tool: 'http://localhost:4322',
        api: 'http://localhost:8080',
      },
      flags: { ads: false, analytics: false },
      ads: {
        provider: { name: 'Google AdSense', publisher: 'pub-8148155136735662' },
        units: {},
        adMinDistancePx: 120,
        slots: {
          'home-top': on({ mobile: [320, 100], tablet: [728, 90], desktop: [970, 90] }),
          'home-side': on({ desktop: [300, 600] }),
          'home-side-lower': on({ desktop: [300, 250] }),
          'home-feed': on({ mobile: [300, 250], tablet: [728, 90], desktop: [728, 90] }),
          'home-end': on({ mobile: [300, 250], tablet: [728, 90], desktop: [970, 250] }),
          // Off for the start, by decision of the owner (D-074, D-107).
          'tool-top': { enabled: false, tablet: [728, 90], desktop: [970, 90] },
          'tool-beside': { enabled: false, desktop: [300, 600] },
          'tool-below': on({ mobile: [300, 250], tablet: [728, 90], desktop: [728, 90] }),
          'tool-content': on({ mobile: [300, 250], tablet: [336, 280], desktop: [336, 280] }),
          'tool-side': on({ desktop: [300, 250] }),
          'tool-side-lower': { enabled: false, desktop: [300, 600] },
          'tool-end': on({ mobile: [300, 250], tablet: [728, 90], desktop: [970, 250] }),
        },
      },
      hosting: { provider: 'Cloudflare' },
      operator: {
        name: '[OPERATOR NAME]',
        contactEmail: 'contact@placeholder.invalid',
        governingLaw: { en: '[GOVERNING LAW]', ar: '[القانون الواجب التطبيق]' },
      },
      legal: { privacyUpdated: '2026-12-26', termsUpdated: '2026-12-23' },
      verification: {},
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
    expect(loadSiteConfig({ FEATURE_ADS: value }).flags.ads).toBe(expected);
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

  test('AD_SLOTS names the places that are used', () => {
    const enabled = (value: string) =>
      Object.entries(loadSiteConfig({ AD_SLOTS: value }).ads.slots)
        .filter(([, slot]) => slot.enabled)
        .map(([name]) => name);
    expect(enabled('home-end, tool-top')).toEqual(['home-end', 'tool-top']);
    expect(enabled('all')).toHaveLength(12);
    expect(enabled('')).toEqual([]);
    expect(() => enabled('home-end,sidebar')).toThrow(/AD_SLOTS.*sidebar/s);
  });

  test('AD_UNITS names the ad unit of each place', () => {
    expect(
      loadSiteConfig({ AD_UNITS: 'home-top=1234567890, tool-end=0987654321' }).ads.units,
    ).toEqual({ 'home-top': '1234567890', 'tool-end': '0987654321' });
    expect(() => loadSiteConfig({ AD_UNITS: 'sidebar=1234567890' })).toThrow(/AD_UNITS.*sidebar/s);
    expect(() => loadSiteConfig({ AD_UNITS: 'home-top=12"><' })).toThrow(/ads\.units/);
    expect(() => loadSiteConfig({ AD_UNITS: 'home-top' })).toThrow(/ads\.units/);
  });

  test('the privacy page changes its date with the text, when ads start', () => {
    const updated = (env: Env) => loadSiteConfig(env).legal.privacyUpdated;
    expect(updated({ ADS_SINCE: '2027-02-01' })).toBe('2026-12-26');
    expect(updated({ FEATURE_ADS: 'true', ADS_SINCE: '2027-02-01' })).toBe('2027-02-01');
    expect(updated({ FEATURE_ADS: 'true' })).toBe('2026-12-26');
    expect(() => updated({ FEATURE_ADS: 'true', ADS_SINCE: 'soon' })).toThrow(/privacyUpdated/);
    expect(() => updated({ FEATURE_ADS: 'true', ADS_SINCE: '2026-01-01' })).toThrow(/ADS_SINCE/);
  });

  test('ads are real in production only', () => {
    expect(isAdTest(loadSiteConfig({}))).toBe(true);
    expect(isAdTest(loadSiteConfig(exampleProduction))).toBe(false);
  });

  test('ads in production need their units, and the day they start', () => {
    const ads = { ...exampleProduction, FEATURE_ADS: 'true' };
    expect(() => loadSiteConfig(ads)).toThrow(/ADS_SINCE, AD_UNITS/);
    const given = { ADS_SINCE: '2027-02-01', AD_UNITS: 'home-top=1234567890' };
    expect(loadSiteConfig({ ...ads, ...given }).flags.ads).toBe(true);
  });

  test('AD_SLOTS of one config leaves the next one alone', () => {
    const { slots } = loadSiteConfig({}).ads;
    const before = structuredClone(slots);
    loadSiteConfig({ AD_SLOTS: 'tool-top' });
    expect(loadSiteConfig({}).ads.slots).toEqual(before);
    expect(slots).toEqual(before);
  });

  test('no page can show more than three ads on a phone', () => {
    const [size] = [[300, 250] as [number, number]];
    const slot = (name: string) => [name, { enabled: true, mobile: size }] as const;
    const four = ['home-a', 'home-b', 'home-c', 'home-d'].map(slot);
    expect(tooManyOnPhones(Object.fromEntries(four))).toEqual(['home']);
    expect(tooManyOnPhones(Object.fromEntries([...four.slice(1), slot('tool-a')]))).toEqual([]);
    expect(tooManyOnPhones(loadSiteConfig({ AD_SLOTS: 'all' }).ads.slots)).toEqual([]);
  });

  // An ad provider needs a recorded decision (D-026), so a build setting must not be enough.
  test('the company behind the ads cannot be changed from outside', () => {
    const env = { AD_PROVIDER: 'Other', AD_PUBLISHER: 'pub-1', THIRD_PARTY: 'https://ads.example' };
    expect(loadSiteConfig(env).ads.provider).toEqual(loadSiteConfig({}).ads.provider);
  });

  test('reads who runs the site, with a governing law in each language', () => {
    expect(loadSiteConfig(real).operator).toEqual({
      name: 'Example Operator',
      contactEmail: 'contact@pdf-tools.example',
      governingLaw: { en: 'the law of Examplia', ar: 'قانون إكزامبليا' },
    });
  });

  test('reads the values that prove the site to search engines', () => {
    const env = { GOOGLE_SITE_VERIFICATION: 'abc-DEF_123', BING_SITE_VERIFICATION: '0A1B' };
    expect(loadSiteConfig(env).verification).toEqual({ google: 'abc-DEF_123', bing: '0A1B' });
  });

  // The privacy page says that there is none. Turning it on is a change of the code and the page.
  test('analytics cannot be turned on from outside', () => {
    expect(loadSiteConfig({ FEATURE_ANALYTICS: 'true' }).flags.analytics).toBe(false);
  });

  test('ignores unrelated variables', () => {
    expect(loadSiteConfig({ PATH: '/bin' })).toEqual(loadSiteConfig({}));
  });
});

describe('environments', () => {
  const hosts = { SHELL_ORIGIN: 'https://shell.example', TOOL_ORIGIN: 'https://tool.example' };

  test.each(['development', 'staging', 'production'])('reads SITE_ENV=%s', (siteEnv) => {
    expect(loadSiteConfig({ SITE_ENV: siteEnv, ...hosts, ...real }).siteEnv).toBe(siteEnv);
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
        isHiddenFromSearch(loadSiteConfig({ SITE_ENV: siteEnv, ...hosts, ...real })),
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
    expect(() => loadSiteConfig({ SITE_ENV: 'production', ...env, ...real })).toThrow(message);
  });

  test.each(Object.keys(real))('production is refused without %s', (name) => {
    const env = { SITE_ENV: 'production', ...hosts, ...real, [name]: undefined };
    expect(() => loadSiteConfig(env)).toThrow(new RegExp(`real values.*${name}`));
  });

  test('production is refused while a placeholder is given as the value', () => {
    const env = { SITE_ENV: 'production', ...hosts, ...real, OPERATOR_NAME: '[OPERATOR NAME]' };
    expect(() => loadSiteConfig(env)).toThrow(/OPERATOR_NAME/);
  });

  test('elsewhere placeholders are allowed, and listed', () => {
    const staging = loadSiteConfig({ SITE_ENV: 'staging', ...hosts });
    expect(placeholdersIn(staging)).toEqual([
      'OPERATOR_NAME',
      'CONTACT_EMAIL',
      'GOVERNING_LAW_EN',
      'GOVERNING_LAW_AR',
    ]);
    expect(placeholdersIn(loadSiteConfig(real))).toEqual([]);
  });

  test('only production tells browsers to stay on https', () => {
    const headerOf = (siteEnv: string) =>
      strictTransport(loadSiteConfig({ SITE_ENV: siteEnv, ...hosts, ...real }));
    expect(headerOf('production')).toEqual({ 'Strict-Transport-Security': 'max-age=31536000' });
    expect(headerOf('staging')).toEqual({});
    expect(headerOf('development')).toEqual({});
  });
});

describe('invalid input is rejected', () => {
  test.each([
    ['unknown environment', { SITE_ENV: 'test' }, /siteEnv/],
    ['blank site name', { SITE_NAME: '  ' }, /SITE_NAME/],
    ['empty locale list', { SITE_LOCALES: '' }, /locales/],
    ['malformed locale', { SITE_LOCALES: 'en,not a locale' }, /locales/],
    ['repeated locale', { SITE_LOCALES: 'en,en' }, /locales/],
    ['default locale outside the list', { SITE_DEFAULT_LOCALE: 'ja' }, /defaultLocale/],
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
    ['email that is none', { CONTACT_EMAIL: 'me' }, /operator\.contactEmail/],
    ['verification with markup', { GOOGLE_SITE_VERIFICATION: '"><' }, /verification\.google/],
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

test('the facts that the privacy page states come from the config and the tiers in use', () => {
  const facts = (env: Env) => privacyFacts(loadSiteConfig(env), [2, 1, 1]);
  const off = {
    tiers: [1, 2],
    thirdParties: [],
    analytics: false,
    ads: false,
    hosting: 'Cloudflare',
  };
  expect(facts({})).toEqual(off);
  expect(facts({ FEATURE_ADS: 'true' })).toEqual({
    ...off,
    thirdParties: ['Google AdSense'],
    ads: true,
  });
});
