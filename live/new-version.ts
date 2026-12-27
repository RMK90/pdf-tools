import { readFileSync } from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { liveSites } from '../scripts/deploy/targets.ts';
import { eightAtATime, pagesAndSample, servedFiles } from './served.ts';

/** Rounds in a row in which every page is the new one. */
const ROUNDS = 2;
const PAUSE = 2_000;
const LIMIT = 180_000;

/**
 * After a deployment Cloudflare gives some requests the version before for a while, half a minute in
 * S29. A check that began then would report faults that are gone when somebody looks. So this asks for
 * every page of both sites, each time over a new connection, until all are of the new version twice in
 * a row. It sees the servers that answer this computer, and no others.
 */
export default async function waitForNewVersion(): Promise<void> {
  const { targets, folder } = liveSites(process.env);
  const expected = (['shell', 'tool'] as const).flatMap((site) => {
    const root = path.resolve(targets[site].folder(folder));
    return pagesAndSample(servedFiles(root)).map(({ file, url }) => ({
      url: targets[site].origin + encodeURI(url),
      built: readFileSync(path.join(root, file)),
    }));
  });
  const start = Date.now();
  const seconds = () => ((Date.now() - start) / 1000).toFixed(0);
  let inARow = 0;
  while (inARow < ROUNDS) {
    let old = 0;
    await eightAtATime(expected, async ({ url, built }) => {
      if (!built.equals(await answerOf(url))) old++;
    });
    inARow = old === 0 ? inARow + 1 : 0;
    if (old > 0) console.log(`${seconds()} s: ${String(old)} answers are not of this version yet`);
    if (Date.now() - start > LIMIT) {
      throw new Error(`After ${seconds()} s this version does not answer everywhere`);
    }
    if (inARow < ROUNDS) await new Promise((resolve) => setTimeout(resolve, PAUSE));
  }
  console.log(`This version answers everywhere, seen after ${seconds()} s`);
}

/** Over a connection of its own, which may lead to another server than the last. */
const answerOf = (url: string): Promise<Buffer> =>
  new Promise((resolve) => {
    https
      .get(
        url,
        { agent: false, headers: { 'user-agent': 'Mozilla/5.0 (live check)' } },
        (answer) => {
          const parts: Buffer[] = [];
          answer.on('data', (part: Buffer) => parts.push(part));
          answer.on('end', () => {
            resolve(Buffer.concat(parts));
          });
          answer.on('error', () => {
            resolve(Buffer.alloc(0));
          });
        },
      )
      .on('error', () => {
        resolve(Buffer.alloc(0));
      });
  });
