import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadSiteConfig } from '@pdf-tools/config';
import {
  STAGING_FOLDER,
  stagingEnv,
  stagingTargets,
  withoutSiteSettings,
  type Target,
} from './targets.ts';

/**
 * Checks everything, builds both sites for staging and uploads them to Cloudflare.
 * Needs a session of "pnpm exec wrangler login" on this computer. Nothing secret is stored here.
 */
// Wrangler would otherwise report how it is used.
const noMetrics = { WRANGLER_SEND_METRICS: 'false' };
/** The checks and the browser tests run on a development build, as in CI. */
const local = { ...withoutSiteSettings(process.env), ...noMetrics };
const env = { ...stagingEnv(process.env), ...noMetrics };

const run = (command: string, options: { quiet?: boolean; local?: boolean } = {}) =>
  new Promise<{ code: number; output: string }>((resolve) => {
    const child = spawn(command, {
      shell: true,
      env: options.local === true ? local : env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk: Buffer) => {
        output += chunk.toString();
        if (options.quiet !== true) process.stdout.write(chunk);
      });
    }
    child.on('close', (code) => {
      resolve({ code: code ?? 1, output });
    });
  });

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

async function step(name: string, commands: readonly string[], local = false): Promise<void> {
  console.log(`\n== ${name}`);
  // Independent checks run side by side; their output is shown only when one fails.
  const results = await Promise.all(
    commands.map((command) => run(command, { quiet: true, local })),
  );
  for (const [index, { code, output }] of results.entries()) {
    if (code !== 0) fail(`${commands[index] ?? ''} failed:\n${output}`);
    console.log(`ok  ${commands[index] ?? ''}`);
  }
}

function git(...args: string[]): string {
  return spawnSync('git', args, { encoding: 'utf8' }).stdout.trim();
}

/** A Worker that serves only the files of a build, with its "_headers" and "_redirects". */
function wranglerConfig(target: Target, folder: string): object {
  return {
    name: target.worker,
    compatibility_date: '2026-12-01',
    assets: {
      directory: path.resolve(folder),
      // A plain 404 for anything that is not a file. No page stands in for a missing one.
      not_found_handling: 'none',
      html_handling: 'auto-trailing-slash',
    },
    workers_dev: true,
    // One address per site. Previews would publish more copies under other names.
    preview_urls: false,
    // No logs of requests are kept on Cloudflare's side.
    observability: { enabled: false },
  };
}

// 1. Things that need the person at the keyboard come first.
const whoami = await run('pnpm exec wrangler whoami', { quiet: true });
if (whoami.code !== 0 || /not authenticated/i.test(whoami.output)) {
  fail('Not logged in to Cloudflare. Run "pnpm exec wrangler login" and try again.');
}
if (git('status', '--porcelain') !== '') {
  fail('The working tree has changes. Commit them first: the site links to the exact source.');
}
const revision = git('rev-parse', 'HEAD');
if (git('branch', '-r', '--contains', revision) === '') {
  fail('This commit is not on GitHub yet. Push it first: the site links to the exact source.');
}
loadSiteConfig(env);

// 2. The same checks as CI. The browser tests use the development build in "dist".
await step(
  'Checks',
  ['pnpm lint', 'pnpm typecheck', 'pnpm test', 'pnpm i18n:check', 'pnpm licences:check'],
  true,
);
await step('Development build', ['pnpm build'], true);
await step('Browser tests and budget', ['pnpm test:e2e', 'pnpm budget:check'], true);

// 3. Build for staging, in folders of their own, and check what came out.
await step('Staging build', ['pnpm build:staging']);

// 4. Upload: the tool first, so that the shell never embeds an older one.
const configs = mkdtempSync(path.join(tmpdir(), 'pdf-tools-deploy-'));
try {
  for (const site of ['tool', 'shell'] as const) {
    const target = stagingTargets[site];
    const file = path.join(configs, `${site}.json`);
    writeFileSync(
      file,
      JSON.stringify(wranglerConfig(target, target.folder(STAGING_FOLDER)), null, 2),
    );
    console.log(`\n== Upload ${site} to ${target.origin}`);
    const { code } = await run(`pnpm exec wrangler deploy --config "${file}"`);
    if (code !== 0) fail(`Uploading the ${site} site failed.`);
  }
} finally {
  rmSync(configs, { recursive: true, force: true });
}
console.log(
  `\nStaging is up:\n  ${stagingTargets.shell.origin}/\n  ${stagingTargets.tool.origin}/\nCheck it with "pnpm test:live".`,
);
