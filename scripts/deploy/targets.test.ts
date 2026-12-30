import { readFileSync } from 'node:fs';
import { isAdTest, loadSiteConfig, placeholdersIn, siteSettings } from '@pdf-tools/config';
import { exampleProduction, exampleSettings as example } from '@pdf-tools/config/example';
import { createTranslator } from '@pdf-tools/i18n';
import { describe, expect, test } from 'vitest';
import {
  PRODUCTION_SETTINGS,
  productionEnv,
  productionTargets,
  readSettings,
  stagingEnv,
  stagingTargets,
} from './targets.ts';
import { workerConfig } from './worker-config.ts';

describe('settings of a production site', () => {
  test('the file of the repository offers every setting that a launch needs', () => {
    const names = readFileSync(PRODUCTION_SETTINGS, 'utf8').matchAll(/^(\w+)=/gm);
    expect([...names].map(([, name]) => name).sort()).toEqual(
      [
        ...Object.keys(example),
        'GOOGLE_SITE_VERIFICATION',
        'BING_SITE_VERIFICATION',
        'FEATURE_ADS',
        'AD_UNITS',
        'ADS_SINCE',
      ].sort(),
    );
  });

  test('a blank line in the file is a setting that is not given', () => {
    expect(readSettings('# note\nSITE_NAME="My Site"\nCONTACT_EMAIL=\n')).toEqual({
      SITE_NAME: 'My Site',
    });
  });

  test('a name that the site does not know is a typing error', () => {
    expect(() => readSettings('SITENAME=x')).toThrow(/SITENAME/);
  });

  test('only the file counts, not what this computer happens to have set', () => {
    const base = { PATH: '/bin', FEATURE_ADS: 'true', SITE_ENV: 'staging', OPERATOR_NAME: 'X' };
    expect(productionEnv(base, example)).toEqual({ PATH: '/bin', ...exampleProduction });
    const staging = stagingEnv(base, {});
    expect(staging).toMatchObject({ PATH: '/bin', SITE_ENV: 'staging' });
    expect(staging).not.toHaveProperty('OPERATOR_NAME');
  });

  test('staging shows the name, operator, address and law of the public site, at its own addresses', () => {
    expect(stagingEnv({}, { ...example, GOOGLE_SITE_VERIFICATION: 'abc' })).toEqual({
      SITE_ENV: 'staging',
      SITE_LOCALES: 'en,ar,es,pt,fr,de,it',
      SITE_NAME: example.SITE_NAME,
      OPERATOR_NAME: example.OPERATOR_NAME,
      CONTACT_EMAIL: example.CONTACT_EMAIL,
      GOVERNING_LAW_EN: example.GOVERNING_LAW_EN,
      GOVERNING_LAW_AR: example.GOVERNING_LAW_AR,
      SHELL_ORIGIN: stagingTargets.shell.origin,
      TOOL_ORIGIN: stagingTargets.tool.origin,
      FEATURE_ADS: 'true',
      AD_UNITS: expect.any(String) as string,
    });
  });

  test('staging shows ads as a test, in every place that the public site would use', () => {
    const staging = loadSiteConfig(stagingEnv({}));
    expect([staging.flags.ads, isAdTest(staging)]).toEqual([true, true]);
    const used = Object.entries(staging.ads.slots).filter(([, { enabled }]) => enabled);
    expect(Object.keys(staging.ads.units)).toEqual(used.map(([name]) => name));
    // Once the owner has made the units, staging uses those.
    const given = { AD_UNITS: 'home-top=1234567890', ADS_SINCE: '2027-02-01' };
    expect(stagingEnv({}, given)).toMatchObject(given);
  });

  test('the home page names as many languages as both sites have', () => {
    expect(createTranslator('en')('home.pointLanguagesMany')).toBe(
      'Most tools in all seven languages.',
    );
    const sites = [stagingEnv({}), productionEnv({}, readSettings())];
    expect(sites.map((env) => loadSiteConfig(env).locales.length)).toEqual([7, 7]);
  });

  test('the public site has no ads until the owner turns them on', () => {
    expect(loadSiteConfig(productionEnv({}, readSettings())).flags.ads).toBe(false);
  });

  test('the settings of the repository are complete, so nothing on staging is left open', () => {
    expect(() => loadSiteConfig(productionEnv({}, readSettings()))).not.toThrow();
    expect(placeholdersIn(loadSiteConfig(stagingEnv({})))).toEqual([]);
  });

  test('the config reads no setting that the list leaves out', () => {
    const seen = new Set<string>();
    loadSiteConfig(
      new Proxy(
        {},
        {
          get: (_target, name) => {
            seen.add(String(name));
            return undefined;
          },
        },
      ),
    );
    expect([...seen].sort()).toEqual([...siteSettings].sort());
  });
});

describe('the Workers', () => {
  const targets = productionTargets(example);

  test('production answers at its own names only', () => {
    expect(workerConfig('shell', targets.shell, 'out')).toMatchObject({
      name: 'pdf-tools-shell',
      routes: [{ pattern: 'shell.pdf-tools.example', custom_domain: true }],
      workers_dev: false,
      preview_urls: false,
      observability: { enabled: false },
    });
    expect(targets.tool.origin).toBe('https://tool.pdf-tools.example');
  });

  test('staging stays at workers.dev', () => {
    const config = workerConfig('shell', stagingTargets.shell, 'out');
    expect(config).toMatchObject({ workers_dev: true, preview_urls: false });
    expect(config).not.toHaveProperty('routes');
  });

  test('the shell has pages for unknown addresses, the tool origin plain answers', () => {
    expect(workerConfig('shell', targets.shell, 'out').assets.not_found_handling).toBe('404-page');
    expect(workerConfig('tool', targets.tool, 'out').assets.not_found_handling).toBe('none');
  });
});
