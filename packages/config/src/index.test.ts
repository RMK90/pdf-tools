import { describe, expect, test } from 'vitest';
import { loadSiteConfig } from './index.ts';

describe('defaults', () => {
  test('an empty environment gives the default config', () => {
    expect(loadSiteConfig({})).toEqual({
      SITE_NAME: 'PDF Tools',
      locales: ['en', 'ar'],
      defaultLocale: 'en',
      origins: {
        shell: 'http://localhost:4321',
        tool: 'http://localhost:4322',
        api: 'http://localhost:8080',
      },
      features: { ads: false },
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
    expect(loadSiteConfig({ FEATURE_ADS: value }).features).toEqual({ ads: expected });
  });

  test('reads the source repository and revision', () => {
    const revision = '0123456789abcdef0123456789abcdef01234567';
    expect(
      loadSiteConfig({ SOURCE_REPOSITORY: 'https://example.org/repo', SOURCE_REVISION: revision })
        .source,
    ).toEqual({ repository: 'https://example.org/repo', revision });
  });

  test('ignores unrelated variables', () => {
    expect(loadSiteConfig({ PATH: '/bin' })).toEqual(loadSiteConfig({}));
  });
});

describe('invalid input is rejected', () => {
  test.each([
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
    ['flag that is not true or false', { FEATURE_ADS: 'yes' }, /features\.ads/],
  ])('%s', (_name, env, message) => {
    expect(() => loadSiteConfig(env)).toThrow(message);
  });
});
