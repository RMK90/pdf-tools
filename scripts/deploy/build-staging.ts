import { buildSites } from './steps.ts';
import { STAGING_FOLDER, stagingEnv, stagingTargets } from './targets.ts';

/** Used alone by the live checks on GitHub, which compare these files with the site. */
await buildSites(stagingTargets, stagingEnv(process.env), STAGING_FOLDER);
