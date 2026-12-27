import {
  buildLiveVersion,
  buildSites,
  checkDeployed,
  checkEverything,
  checkLogin,
  checkSource,
  publish,
} from './steps.ts';
import { STAGING_FOLDER, stagingEnv, stagingTargets } from './targets.ts';

/**
 * Checks everything, builds both sites for staging and uploads them to Cloudflare.
 * Needs a session of "pnpm exec wrangler login" on this computer. Nothing secret is stored here.
 */
await checkLogin();
checkSource({ mainOnly: false });
await checkEverything();
const live = await buildLiveVersion(stagingTargets, 'staging');
await buildSites(stagingTargets, stagingEnv(process.env), STAGING_FOLDER);
await publish(stagingTargets, STAGING_FOLDER, live);
console.log(
  `\nStaging is up:\n  ${stagingTargets.shell.origin}/\n  ${stagingTargets.tool.origin}/`,
);
await checkDeployed('staging');
