import { loadSiteConfig } from '@pdf-tools/config';
import { checkBuild, readBuild, type Site } from './check-build.ts';

/**
 * Fails if a build that will be published is not fit for it. A development build stays on this
 * computer and is not checked. Usage: node check.ts <output folder name, e.g. dist>
 */
const [folder = 'dist'] = process.argv.slice(2);
const config = loadSiteConfig(process.env);

if (config.siteEnv !== 'development') {
  const apps: Record<Site, string> = { shell: 'apps/web', tool: 'apps/tool-frame' };
  const problems = Object.entries(apps).flatMap(([site, app]) =>
    checkBuild(site as Site, readBuild(`${app}/${folder}`), config).map(
      (problem) => `${app}/${folder}/${problem}`,
    ),
  );
  if (problems.length > 0) {
    console.error(`This ${config.siteEnv} build must not be published:\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log(`Both ${config.siteEnv} builds in ${folder} are fit to publish.`);
}
