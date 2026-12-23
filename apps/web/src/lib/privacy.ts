import type { PrivacyFacts, SiteConfig } from '@pdf-tools/config';

/**
 * Where the site differs from what the privacy page says. A build with any difference fails, so
 * that the page changes together with the site. A build that stays on this computer may show ad
 * slots, which the tests of their places need.
 */
export function privacyDrift(
  stated: PrivacyFacts,
  actual: PrivacyFacts,
  siteEnv: SiteConfig['siteEnv'],
): string[] {
  return (Object.keys(actual) as (keyof PrivacyFacts)[])
    .filter((name) => !(name === 'ads' && siteEnv === 'development'))
    .filter((name) => JSON.stringify(stated[name]) !== JSON.stringify(actual[name]))
    .map(
      (name) =>
        `${name}: the page says ${JSON.stringify(stated[name])}, the site has ${JSON.stringify(actual[name])}`,
    );
}
