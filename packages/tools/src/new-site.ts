/**
 * THE ONE SWITCH of the new home page (S47). As long as it is true, the editor, the home page with "Open a file",
 * the groups by task and the page "How we test" are on staging alone, and the public site keeps the home page
 * that it has. Set it to false to publish all of them together.
 */
export const NEW_SITE_WAITS = true as boolean;

/** For tools and guides that go public together with the new home page. */
export const waitsWithNewSite: { readonly stagingOnly?: true } = NEW_SITE_WAITS
  ? { stagingOnly: true }
  : {};

/** Whether a build has the new home page. */
export const hasNewHome = (siteEnv: 'development' | 'staging' | 'production'): boolean =>
  siteEnv !== 'production' || !NEW_SITE_WAITS;
