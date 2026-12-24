/** False in builds for production: measurements are for testing. */
declare const __DIAGNOSTICS__: boolean;
/** The ad account, and whether ads are asked for as a test. */
declare const __ADS__: { readonly publisher: string; readonly isTest: boolean };
