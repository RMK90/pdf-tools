/** The checks of playwright.config.ts for the public site. Run "pnpm build:production" first. */
process.env.LIVE_SITE = 'production';
const { default: config } = await import('./playwright.config.ts');
export default config;
