import { readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { liveSites } from '../scripts/deploy/targets.ts';
import { eightAtATime, pagesAndSample, servedFiles } from './served.ts';

/** Rounds in a row in which every answer is the new version. */
const ROUNDS = 4;
/** Pages of each site in a round. Each round takes other ones. */
const PAGES = 12;
const PAUSE = 2_000;
/** A connection that takes longer is given up, and its page is asked for again over a new one. */
const PATIENCE = 5_000;
const TRIES = 4;
const LIMIT = 180_000;

/**
 * After a deployment Cloudflare gives some requests the version before for a while, half a minute in
 * S29. A check that began then would report faults that are gone when somebody looks. So this asks for
 * pages of both sites, each time over a new connection, until all are of the new version four times in
 * a row. It sees the servers that answer this computer, and no others. Every page is compared later, by
 * the check itself.
 */
export default async function waitForNewVersion(): Promise<void> {
  const { targets, folder } = liveSites(process.env);
  const sites = (['shell', 'tool'] as const).map((site) => {
    const root = path.resolve(targets[site].folder(folder));
    return pagesAndSample(servedFiles(root))
      .filter(({ file }) => file.endsWith('.html'))
      .map(({ file, url }) => ({
        url: targets[site].origin + encodeURI(url),
        built: readFileSync(path.join(root, file)),
      }));
  });
  const start = Date.now();
  const seconds = () => ((Date.now() - start) / 1000).toFixed(0);
  let inARow = 0;
  for (let round = 0; inARow < ROUNDS; round++) {
    const asked = sites.flatMap((pages) =>
      Array.from({ length: PAGES }, (_, at) => pages[(round * PAGES + at) % pages.length]),
    );
    let [old, silent] = [0, 0];
    await eightAtATime(asked, async (page) => {
      if (page === undefined) return;
      let answer: Buffer | undefined;
      for (let left = TRIES; answer === undefined && left > 0; left--) {
        answer = await answerOf(page.url);
      }
      if (answer === undefined) silent++;
      else if (!page.built.equals(answer)) old++;
    });
    inARow = old + silent === 0 ? inARow + 1 : 0;
    if (inARow === 0) {
      console.log(
        `${seconds()} s: ${String(old)} of ${String(asked.length)} answers are not of this version, ${String(silent)} did not come`,
      );
    }
    if (inARow < ROUNDS && Date.now() - start > LIMIT) {
      throw new Error(`After ${seconds()} s this version does not answer everywhere`);
    }
    if (inARow < ROUNDS) await new Promise((resolve) => setTimeout(resolve, PAUSE));
  }
  console.log(`This version answers everywhere, seen after ${seconds()} s`);
}

/** Over a connection of its own, which may lead to another server than the last. */
const answerOf = (url: string): Promise<Buffer | undefined> =>
  new Promise((resolve) => {
    const giveUp = () => {
      resolve(undefined);
    };
    https
      .get(
        url,
        {
          agent: false,
          headers: { 'user-agent': 'Mozilla/5.0 (live check)' },
          signal: AbortSignal.timeout(PATIENCE),
        },
        (answer) => {
          const parts: Buffer[] = [];
          answer.on('data', (part: Buffer) => parts.push(part));
          answer.on('end', () => {
            resolve(Buffer.concat(parts));
          });
          answer.on('error', giveUp);
        },
      )
      .on('error', giveUp);
  });
