/** The few minutes of checks after every deployment, on staging. Run it from the deployed commit. */
process.env.LIVE_SUITE = 'smoke';
const { default: config } = await import('./playwright.config.ts');
export default config;
