/** False in builds for production: measurements are for testing. */
declare const __DIAGNOSTICS__: boolean;
/** The ad account, and whether ads are asked for as a test. */
declare const __ADS__: { readonly publisher: string; readonly isTest: boolean };
/** What to say when something failed, by language. It is never in the file of a page, see "failure-words.ts". */
declare const __FAILURE_WORDS__: import('./lib/failure-words.ts').AllFailureWords;
declare module 'virtual:failure-words.css';
/** The home page that this build has: PublicHome.astro or home/NewHome.astro. */
declare module 'virtual:home' {
  const Home: (props: { readonly page: import('@pdf-tools/tools').Page }) => unknown;
  export default Home;
}
