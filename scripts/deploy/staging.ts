import {
  buildSites,
  checkEverything,
  checkLogin,
  checkSource,
  keepOldFiles,
  upload,
} from './steps.ts';
import { STAGING_FOLDER, stagingEnv, stagingTargets } from './targets.ts';

/**
 * Checks everything, builds both sites for staging and uploads them to Cloudflare.
 * Needs a session of "pnpm exec wrangler login" on this computer. Nothing secret is stored here.
 */
await checkLogin();
checkSource({ mainOnly: false });
await checkEverything();
await buildSites(stagingTargets, stagingEnv(process.env), STAGING_FOLDER);
await keepOldFiles(stagingTargets, STAGING_FOLDER);
await upload(stagingTargets, STAGING_FOLDER);
console.log(
  `\nStaging is up:\n  ${stagingTargets.shell.origin}/\n  ${stagingTargets.tool.origin}/\nCheck it with "pnpm test:smoke".`,
);
