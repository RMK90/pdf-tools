import { isHiddenFromSearch, loadSiteConfig } from '@pdf-tools/config';
import { isLocale } from '@pdf-tools/i18n';
import { buildPages, guides, publishedGuides, publishedTools, tools } from '@pdf-tools/tools';
import { checkBuild, readBuild, type Site } from './check-build.ts';
import { checkPages } from './check-pages.ts';

/**
 * Fails if a build that will be published is not fit for it. A development build stays on this
 * computer and is not checked. Usage: node check.ts <output folder name, e.g. dist>
 */
const [folder = 'dist'] = process.argv.slice(2);
const config = loadSiteConfig(process.env);

if (config.siteEnv !== 'development') {
  const apps: Record<Site, string> = { shell: 'apps/web', tool: 'apps/tool-frame' };
  const pages = buildPages(
    publishedTools(tools, config.siteEnv),
    config.locales.filter(isLocale),
    publishedGuides(guides, config.siteEnv),
  );
  const problems = Object.entries(apps).flatMap(([site, app]) => {
    const files = readBuild(`${app}/${folder}`);
    const found = [
      ...checkBuild(site as Site, files, config),
      ...(site === 'shell'
        ? checkPages(files, pages, {
            origin: config.origins.shell,
            defaultLocale: config.defaultLocale,
            siteName: config.SITE_NAME,
            hasSitemap: !isHiddenFromSearch(config),
          })
        : []),
    ];
    return found.map((problem) => `${app}/${folder}/${problem}`);
  });
  if (problems.length > 0) {
    console.error(`This ${config.siteEnv} build must not be published:\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log(`Both ${config.siteEnv} builds in ${folder} are fit to publish.`);
}
