import { Resolver } from 'node:dns/promises';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get as getPlain, type IncomingMessage } from 'node:http';
import { get as getSecure } from 'node:https';
import type { LookupFunction } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { loadSiteConfig } from '@pdf-tools/config';
import { checkLogin, fail, run } from './steps.ts';
import { productionEnv, readSettings } from './targets.ts';
import { workerConfig } from './worker-config.ts';
import { judgeZone, probeFiles, probeTarget, worst, type Answer, type Line } from './zone-check.ts';

/**
 * Checks the settings of the domain at Cloudflare before anything public is on it: puts a small page
 * at probe.<domain>, looks at what is served, and always takes it down again. Changes no setting.
 *
 *   pnpm check:zone
 *
 * Needs a session of "pnpm exec wrangler login" on this computer, and nothing else.
 */
const CERTIFICATE_WITHIN = 10 * 60_000;
const PLAIN_WITHIN = 2 * 60_000;
const GONE_WITHIN = 5 * 60_000;
const BETWEEN_TRIES = 5_000;
/** A setting may reach the servers of Cloudflare one after another. */
const LOOKS = 3;

const settings = readSettings();
const config = loadSiteConfig(productionEnv({}, settings));
const target = probeTarget(settings);
const files = probeFiles(config);
const removal = `pnpm exec wrangler delete --name ${target.worker}`;

/**
 * Asks the name servers of the domain themselves. Any other would remember for a while that the name
 * did not exist, or that it did.
 */
async function nameServers(): Promise<Resolver> {
  const zone = target.host.replace(/^probe\./, '');
  const general = new Resolver();
  const names = await general.resolveNs(zone);
  const addresses = await Promise.all(names.map((name) => general.resolve4(name)));
  const own = new Resolver();
  own.setServers(addresses.flat());
  return own;
}

async function addressesOf(host: string, servers: Resolver): Promise<string[]> {
  try {
    return await servers.resolve4(host);
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    if (code === 'ENOTFOUND' || code === 'ENODATA') return [];
    throw error;
  }
}

/** Asks one address of the host, and follows no redirect. */
async function ask(url: string, servers: Resolver): Promise<Answer> {
  const [address] = await addressesOf(target.host, servers);
  if (address === undefined) throw new Error(`${target.host} has no address yet`);
  const lookup: LookupFunction = (_host, { all }, done) => {
    if (all === true) done(null, [{ address, family: 4 }]);
    else done(null, address, 4);
  };
  const get = url.startsWith('https:') ? getSecure : getPlain;
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    const headers = { 'user-agent': 'Mozilla/5.0 (zone check)', accept: 'text/html,*/*' };
    get(url, { lookup, headers, agent: false, timeout: 15_000 }, resolve)
      .on('error', reject)
      .on('timeout', function (this: { destroy: (error: Error) => void }) {
        this.destroy(new Error('no answer within 15 seconds'));
      });
  });
  const chunks: Buffer[] = [];
  for await (const chunk of response) chunks.push(chunk as Buffer);
  const given = Object.entries(response.headers).map(([name, value]) => [name, String(value)]);
  return {
    status: response.statusCode ?? 0,
    headers: Object.fromEntries(given) as Answer['headers'],
    body: Buffer.concat(chunks).toString('utf8'),
  };
}

/** Repeats until something is true, or throws the last reason why it is not. */
async function until(limit: number, what: string, isDone: () => Promise<boolean>): Promise<void> {
  const end = Date.now() + limit;
  let reason = '';
  while (Date.now() < end) {
    try {
      if (await isDone()) return;
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
    }
    await wait(BETWEEN_TRIES);
  }
  throw new Error(`${what} within ${String(limit / 60_000)} minutes. Last answer: ${reason}`);
}

async function look(servers: Resolver): Promise<Line[]> {
  const looks: Line[][] = [];
  for (let count = 0; count < LOOKS; count++) {
    const [plain, page, script] = await Promise.all([
      ask(`http://${target.host}/`, servers),
      ask(`${target.origin}/`, servers),
      ask(`${target.origin}/probe.js`, servers),
    ]);
    const lines = judgeZone({ plain, page, script }, files, target, config);
    if (lines.some(({ result }) => result !== 'right')) {
      const served = JSON.stringify({ plain, page, script }, null, 2);
      console.log(`\nWhat is served, look ${String(count + 1)} of ${String(LOOKS)}:\n${served}`);
    }
    looks.push(lines);
    await wait(BETWEEN_TRIES);
  }
  const [first = [], ...others] = looks;
  return first.map((line, at) => ({
    ...line,
    result: worst([line.result, ...others.map((lines) => lines[at]?.result ?? 'unclear')]),
  }));
}

await checkLogin();
const servers = await nameServers();
if ((await addressesOf(target.host, servers)).length > 0) {
  fail(`${target.host} exists already. If an earlier check left it: ${removal}`);
}

const folder = mkdtempSync(path.join(tmpdir(), 'pdf-tools-probe-'));
const configFile = path.join(folder, 'worker.json');
const site = path.join(folder, 'site');

/** Takes the probe down, and looks whether it is gone. */
async function remove(): Promise<void> {
  console.log(`\n== Remove ${target.host}`);
  const { code, output } = await run(
    `pnpm exec wrangler delete --config "${configFile}" --force`,
    process.env,
    true,
  );
  if (code !== 0) console.error(output);
  await until(GONE_WITHIN, `${target.host} is not gone`, async () => {
    const addresses = await addressesOf(target.host, servers);
    if (addresses.length > 0) throw new Error(`it still has the address ${addresses.join(', ')}`);
    return true;
  });
  rmSync(folder, { recursive: true, force: true });
  console.log(`${target.host} no longer exists.`);
}

let lines: Line[] | undefined;
let problem: unknown;
// Ctrl+C reaches wrangler as well. This process goes on, and so removes the probe.
process.on('SIGINT', () => {
  console.error('\nStopping. The probe is removed first.');
});
try {
  mkdirSync(site);
  for (const [name, text] of Object.entries(files)) writeFileSync(path.join(site, name), text);
  writeFileSync(configFile, JSON.stringify(workerConfig('tool', target, site)));
  console.log(`== Put a page at ${target.host}`);
  const { code, output } = await run(
    `pnpm exec wrangler deploy --config "${configFile}"`,
    process.env,
    true,
  );
  if (code !== 0) throw new Error(`wrangler could not put the page up:\n${output}`);
  console.log('Waiting for its certificate.');
  await until(CERTIFICATE_WITHIN, `${target.origin} did not answer`, async () => {
    const { status } = await ask(`${target.origin}/`, servers);
    if (status !== 200) throw new Error(`status ${String(status)}`);
    return true;
  });
  // Plain http can answer with an error of the host for a while after https works.
  try {
    await until(PLAIN_WITHIN, 'Plain http gave no real answer', async () => {
      const { status, body } = await ask(`http://${target.host}/`, servers);
      if (status >= 500) throw new Error(`status ${String(status)}, ${body.trim()}`);
      return true;
    });
  } catch (error) {
    console.log(error instanceof Error ? error.message : error);
  }
  lines = await look(servers);
} catch (error) {
  problem = error;
}

try {
  await remove();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error(`\nThe probe may still be up. Remove it by hand: ${removal}`);
  process.exitCode = 1;
}

if (lines === undefined) {
  fail(problem instanceof Error ? problem.message : String(problem));
}
console.log('');
for (const { setting, result, menu, change } of lines) {
  console.log(
    result === 'right'
      ? `right    ${setting}`
      : `${result === 'wrong' ? 'WRONG  ' : 'UNCLEAR'}  ${setting}: ${change} (${menu})`,
  );
}
if (lines.some(({ result }) => result !== 'right')) {
  console.log('\nSee step 3 of docs/LAUNCH.md. Then run this check again.');
  process.exitCode = 1;
}
