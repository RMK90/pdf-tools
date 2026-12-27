/** The checks of smoke.config.ts for the public site. */
process.env.LIVE_SITE = 'production';
const { default: config } = await import('./smoke.config.ts');
export default config;
