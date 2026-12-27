import { readFileSync } from 'node:fs';
import path from 'node:path';
import { waitUntilServed } from '../scripts/deploy/answers.ts';
import { liveSites } from '../scripts/deploy/targets.ts';
import { pagesAndSample, servedFiles } from './served.ts';

/**
 * Checks that began right after a deployment would report faults that are gone when somebody looks, so
 * they wait for the new version. Every page is compared later, by the check itself.
 */
export default async function waitForNewVersion(): Promise<void> {
  const { targets, folder } = liveSites(process.env);
  await waitUntilServed(
    (['shell', 'tool'] as const).map((site) => {
      const root = path.resolve(targets[site].folder(folder));
      return pagesAndSample(servedFiles(root))
        .filter(({ file }) => file.endsWith('.html'))
        .map(({ file, url }) => ({
          url: targets[site].origin + encodeURI(url),
          built: readFileSync(path.join(root, file)),
        }));
    }),
  );
}
