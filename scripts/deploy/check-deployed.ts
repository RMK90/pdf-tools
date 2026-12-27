import { checkOnGitHub, type LiveSite } from './github-check.ts';
import { fail, liveCommit, refOnGitHub } from './steps.ts';
import { liveSites } from './targets.ts';

/**
 * The short checks of a site that is already deployed, again. Each deployment starts them by itself.
 *
 *   pnpm check:deployed staging
 *   pnpm check:deployed production
 */
const site = process.argv[2];
if (site !== 'staging' && site !== 'production') fail('Say which site: staging or production');
const { targets } = liveSites({ LIVE_SITE: site satisfies LiveSite });
const problem = await checkOnGitHub(site, await liveCommit(targets), refOnGitHub());
if (problem !== undefined) fail(problem);
