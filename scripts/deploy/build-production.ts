import { buildSites } from './steps.ts';
import { PRODUCTION_FOLDER, productionEnv, productionTargets, readSettings } from './targets.ts';

/** The build of the public site, for the live checks to compare the site with. */
const settings = readSettings();
await buildSites(
  productionTargets(settings),
  productionEnv(process.env, settings),
  PRODUCTION_FOLDER,
);
