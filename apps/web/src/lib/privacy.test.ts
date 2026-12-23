import { loadSiteConfig, privacyFacts } from '@pdf-tools/config';
import { statedPrivacyFacts } from '@pdf-tools/i18n';
import { tools } from '@pdf-tools/tools';
import { expect, test } from 'vitest';
import { privacyDrift } from './privacy.ts';

const tiers = tools.map(({ tier }) => tier);
const actual = privacyFacts(loadSiteConfig({}), tiers);

test('the privacy page is true of the site as it is configured', () => {
  expect(privacyDrift(statedPrivacyFacts, actual, 'production')).toEqual([]);
});

test.each([
  ['a server tool', { tiers: [1, 2] }, 'tiers: the page says [1], the site has [1,2]'],
  [
    'an advertiser',
    { thirdParties: ['https://a.example'] },
    'thirdParties: the page says [], the site has ["https://a.example"]',
  ],
  ['analytics', { analytics: true }, 'analytics: the page says false, the site has true'],
  ['ads', { ads: true }, 'ads: the page says false, the site has true'],
  [
    'another host',
    { hosting: 'Other' },
    'hosting: the page says "Cloudflare", the site has "Other"',
  ],
])('%s that the page does not know about is found', (_name, change, line) => {
  for (const siteEnv of ['staging', 'production'] as const) {
    expect(privacyDrift(statedPrivacyFacts, { ...actual, ...change }, siteEnv)).toEqual([line]);
  }
});

test('ads may be tried out on this computer, and nothing else', () => {
  const changed = { ...actual, ads: true, analytics: true };
  expect(privacyDrift(statedPrivacyFacts, changed, 'development')).toEqual([
    'analytics: the page says false, the site has true',
  ]);
});
