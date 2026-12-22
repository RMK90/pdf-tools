import { spawn } from 'node:child_process';
import { loadSiteConfig } from '@pdf-tools/config';
import { checkBuild, readBuild } from './check-build.ts';
import { STAGING_FOLDER, stagingEnv, stagingTargets } from './targets.ts';

/**
 * Builds both sites for staging into "dist-staging" and checks that they are fit to publish. Used by
 * "pnpm deploy:staging", and by the live checks on GitHub, which compare these files with the site.
 */
const env = stagingEnv(process.env);

const run = (command: string) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(command, { shell: true, env, stdio: 'inherit' });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed`));
    });
  });

await run('pnpm notices:build');
await Promise.all([
  run(`pnpm --filter @pdf-tools/web exec astro build --outDir ${STAGING_FOLDER}`),
  run(
    `pnpm --filter @pdf-tools/tool-frame exec vite build --outDir ${STAGING_FOLDER} --logLevel error`,
  ),
]);
const config = loadSiteConfig(env);
const problems = (['shell', 'tool'] as const).flatMap((site) =>
  checkBuild(site, readBuild(stagingTargets[site].folder(STAGING_FOLDER)), config),
);
if (problems.length > 0) {
  console.error(`The staging build must not be published:\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('Both staging builds are fit to publish.');
