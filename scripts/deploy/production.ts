import { loadSiteConfig } from '@pdf-tools/config';
import { productionPlan } from './production-plan.ts';
import {
  buildLiveVersion,
  buildSites,
  checkCi,
  checkDeployed,
  checkEverything,
  checkLogin,
  checkSource,
  checkStaging,
  checkUnsteady,
  fail,
  publish,
  upload,
} from './steps.ts';
import { PRODUCTION_FOLDER, productionEnv, productionTargets, readSettings } from './targets.ts';

/**
 * Checks everything, builds both sites for the public and uploads them. See docs/LAUNCH.md.
 *
 *   pnpm deploy:production --dry-run              everything except the upload
 *   pnpm deploy:production --confirm=<host name>  goes live
 *   pnpm deploy:production --dry-run --example    CI: a made-up site, and only the steps that no
 *                                                 other job of CI runs
 */
function prepare() {
  try {
    const plan = productionPlan(process.argv.slice(2), readSettings());
    const env = productionEnv(process.env, plan.settings);
    // Refuses missing and placeholder values before anything runs.
    loadSiteConfig(env);
    return { ...plan, env, targets: productionTargets(plan.settings) };
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
}
const { dryRun, example, env, targets } = prepare();

if (!example) {
  if (!dryRun) await checkLogin();
  checkSource({ mainOnly: true });
  if (!dryRun) {
    checkCi();
    checkStaging();
    await checkUnsteady();
  }
  await checkEverything();
}
const live = dryRun ? undefined : await buildLiveVersion(targets, 'production');
await buildSites(targets, env, PRODUCTION_FOLDER);
if (live === undefined) await upload(targets, PRODUCTION_FOLDER, { dryRun });
else await publish(targets, PRODUCTION_FOLDER, live);
console.log(
  dryRun
    ? '\nThe dry run passed. Nothing was uploaded.'
    : `\nThe site is live:\n  ${targets.shell.origin}/\n  ${targets.tool.origin}/`,
);
if (!dryRun) await checkDeployed('production');
