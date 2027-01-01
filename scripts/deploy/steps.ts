import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadSiteConfig } from '@pdf-tools/config';
import { publishedTools, tools } from '@pdf-tools/tools';
import { readList, withoutCause } from '../e2e/unsteady-list.ts';
import { lastReport, LIST, sightingsSince } from '../e2e/unsteady-seen.ts';
import { isAboutPublic } from '../e2e/unsteady-tool.ts';
import { waitUntilServed } from './answers.ts';
import { checkBuild, readBuild } from './check-build.ts';
import { ciProblem, skipsBrowserTests, testedCommit, type WorkflowRun } from './ci-state.ts';
import { checkOnGitHub, checkRuns, refFor, stagingProblem, type LiveSite } from './github-check.ts';
import { KEPT_DAYS, keepPreviousFiles, type KeptFile } from './kept-files.ts';
import { liveRevision } from './live-revision.ts';
import { addNewFiles } from './new-files.ts';
import { withoutSiteSettings, type Target } from './targets.ts';
import { workerConfig } from './worker-config.ts';

/** The steps that deployments to staging and to production share. */

export type Targets = Readonly<Record<'shell' | 'tool', Target>>;
type Env = NodeJS.ProcessEnv;

// Wrangler would otherwise report how it is used.
const noMetrics = { WRANGLER_SEND_METRICS: 'false' };

export function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

export function run(command: string, env: Env, quiet = false, cwd = process.cwd()) {
  return new Promise<{ code: number; output: string }>((resolve) => {
    const child = spawn(command, {
      shell: true,
      cwd,
      env: { ...env, ...noMetrics },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk: Buffer) => {
        output += chunk.toString();
        if (!quiet) process.stdout.write(chunk);
      });
    }
    child.on('close', (code) => {
      resolve({ code: code ?? 1, output });
    });
  });
}

/** Independent commands run side by side. Their output is shown only when one fails. */
async function step(name: string, commands: readonly string[], env: Env): Promise<void> {
  console.log(`\n== ${name}`);
  const results = await Promise.all(commands.map((command) => run(command, env, true)));
  for (const [index, { code, output }] of results.entries()) {
    if (code !== 0) fail(`${commands[index] ?? ''} failed:\n${output}`);
    console.log(`ok  ${commands[index] ?? ''}`);
  }
}

/** Needs the person at the keyboard, so it comes first. */
export async function checkLogin(): Promise<void> {
  const whoami = await run('pnpm exec wrangler whoami', process.env, true);
  if (whoami.code !== 0 || /not authenticated/i.test(whoami.output)) {
    fail('Not logged in to Cloudflare. Run "pnpm exec wrangler login" and try again.');
  }
}

function git(...args: string[]): { ok: boolean; output: string } {
  const { status, stdout } = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: status === 0, output: stdout.trim() };
}

/** The site links to its exact source, so that must be on GitHub, unchanged. */
export function checkSource({ mainOnly }: { mainOnly: boolean }): void {
  if (git('status', '--porcelain').output !== '') {
    fail('The working tree has changes. Commit them first: the site links to the exact source.');
  }
  if (mainOnly) {
    if (!git('fetch', '--quiet', 'origin', 'main').ok) fail('GitHub could not be reached.');
    if (!git('merge-base', '--is-ancestor', 'HEAD', 'origin/main').ok) {
      fail('This commit is not on "main" on GitHub. Only merged work goes live.');
    }
  } else if (git('branch', '-r', '--contains', 'HEAD').output === '') {
    fail('This commit is not on GitHub yet. Push it first: the site links to the exact source.');
  }
}

/** The last commit of the pull request that this commit merged, if both hold the same files. */
function headOfPullRequest(): string {
  const at = (name: string) => {
    const { ok, output } = git('rev-parse', '--verify', '--quiet', name);
    return ok ? output : undefined;
  };
  // The first parent of a merge is "main" before it, the second the end of the pull request.
  const [commit, tree] = [at('HEAD^2'), at('HEAD^2^{tree}')];
  return testedCommit({
    tree: at('HEAD^{tree}') ?? '',
    head: commit === undefined || tree === undefined ? undefined : { commit, tree },
  });
}

/** The runs for the pull request that this commit merged, if both hold the same files (D-145). */
function runsOfCi(): readonly WorkflowRun[] {
  const tested = headOfPullRequest();
  const { status, stdout } = spawnSync(
    'gh',
    ['run', 'list', '--event=pull_request', `--commit=${tested}`, '--json=name,status,conclusion'],
    { encoding: 'utf8' },
  );
  if (status !== 0) fail('GitHub did not say how CI went. Run "gh auth status" and try again.');
  return JSON.parse(stdout) as WorkflowRun[];
}

function orFail<Answer>(ask: () => Answer): Answer {
  try {
    return ask();
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
}

/** Production takes only a commit that CI found good (D-124, D-145). */
export function checkCi(): void {
  const problem = orFail(() => ciProblem(runsOfCi()));
  if (problem !== undefined) fail(`${problem} Nothing was uploaded.`);
  console.log('CI is green for the pull request of this commit, and both hold the same files.');
}

/** What goes public was on staging before, and GitHub found it good there (S31). */
export function checkStaging(): void {
  const commits = [git('rev-parse', 'HEAD').output, orFail(headOfPullRequest)];
  const problem = orFail(() => stagingProblem(checkRuns(), commits));
  if (problem !== undefined) {
    fail(`${problem} Run "pnpm deploy:staging" first. Nothing was uploaded.`);
  }
  console.log('The check of staging passed on GitHub for this version.');
}

/**
 * Nothing goes public while a test of a public tool has failed and then passed, and nobody knows why (owner, S46).
 * The causes are in the list on "main", which may be newer than the version that is published: to name one takes a pull
 * request with that document alone. What was seen since the last report counts too.
 */
export async function checkUnsteady(): Promise<void> {
  const shown = git('show', `origin/main:${LIST}`);
  if (!shown.ok) fail(`There is no ${LIST} on "main". Nothing was uploaded.`);
  const open = await (async () => {
    try {
      return withoutCause(readList(shown.output), await sightingsSince(lastReport()));
    } catch (error) {
      return fail(`The unsteady tests could not be read: ${String(error)}. Nothing was uploaded.`);
    }
  })();
  const published = publishedTools(tools, 'production');
  const names = open.filter((test) => isAboutPublic(test, tools, published));
  if (names.length > 0) {
    fail(
      `These tests failed and then passed, and have no cause yet:\n${names.join('\n')}\nRun "pnpm test:unsteady S<NN>", write their causes into ${LIST} and merge it. Nothing was uploaded.`,
    );
  }
  const others = open.length > 0 ? `, but for ${String(open.length)} of tools on staging` : '';
  console.log(`Every unsteady test has a cause${others}.`);
}

/** The same checks as CI, on a development build. The browser tests may be those of CI (D-144). */
export async function checkEverything(): Promise<void> {
  const isTestedByCi = orFail(() => skipsBrowserTests(process.argv.slice(2), runsOfCi));
  const local = withoutSiteSettings(process.env);
  await step(
    'Checks',
    ['pnpm lint', 'pnpm typecheck', 'pnpm test', 'pnpm i18n:check', 'pnpm licences:check'],
    local,
  );
  await step('Development build', ['pnpm build'], local);
  if (isTestedByCi) {
    console.log('\nBrowser tests: passed in CI for the pull request of this commit.');
    await step('Budget', ['pnpm budget:check'], local);
  } else {
    await step('Browser tests and budget', ['pnpm test:e2e', 'pnpm budget:check'], local);
  }
}

/** Builds both sites into a folder of their own and checks that they are fit to publish. */
export async function buildSites(targets: Targets, env: Env, folder: string): Promise<void> {
  const config = loadSiteConfig(env);
  await step('Notices', ['pnpm notices:build'], env);
  await step(
    `Build for ${config.siteEnv}`,
    [
      `pnpm --filter @pdf-tools/web exec astro build --outDir ${folder}`,
      `pnpm --filter @pdf-tools/tool-frame exec vite build --outDir ${folder} --logLevel error`,
    ],
    env,
  );
  const problems = (['shell', 'tool'] as const).flatMap((site) =>
    checkBuild(site, readBuild(targets[site].folder(folder)), config).map(
      (problem) => `${site}: ${problem}`,
    ),
  );
  if (problems.length > 0) fail(`This build must not be published:\n${problems.join('\n')}`);
  console.log('Both builds are fit to publish.');
}

type LiveLists = Record<'shell' | 'tool', readonly KeptFile[] | undefined>;

/** Pages from before a publication still find their files after it, see kept-files.ts. */
async function keepOldFiles(targets: Targets, folder: string): Promise<LiveLists> {
  console.log('\n== Files of the version before');
  const lists: LiveLists = { shell: undefined, tool: undefined };
  for (const site of ['tool', 'shell'] as const) {
    const { origin, folder: at } = targets[site];
    try {
      const { count, live } = await keepPreviousFiles({ root: at(folder), origin });
      lists[site] = live;
      console.log(`ok  ${site}: ${String(count)} kept, for ${String(KEPT_DAYS)} days`);
    } catch (error) {
      fail(`${error instanceof Error ? error.message : String(error)}. Nothing was uploaded.`);
    }
  }
  return lists;
}

/** The tool goes first, so that the shell never embeds an older one. */
export async function upload(
  targets: Targets,
  folder: string,
  { dryRun = false, base = '.' } = {},
): Promise<void> {
  const configs = mkdtempSync(path.join(tmpdir(), 'pdf-tools-deploy-'));
  try {
    for (const site of ['tool', 'shell'] as const) {
      const target = targets[site];
      const file = path.join(configs, `${site}.json`);
      writeFileSync(
        file,
        JSON.stringify(workerConfig(site, target, path.join(base, target.folder(folder)))),
      );
      console.log(`\n== ${dryRun ? 'Check the upload of' : 'Upload'} ${site} to ${target.origin}`);
      const { code } = await run(
        `pnpm exec wrangler deploy --config "${file}"${dryRun ? ' --dry-run' : ''}`,
        process.env,
      );
      if (code !== 0) fail(`Uploading the ${site} site failed.`);
    }
  } finally {
    rmSync(configs, { recursive: true, force: true });
  }
}

/** The commit that a site was built from. */
export const liveCommit = (targets: Targets): Promise<string> =>
  liveRevision(targets.shell.origin, {});

/** The branch whose workflow GitHub runs. */
export const refOnGitHub = (): string => refFor(git('rev-parse', '--abbrev-ref', 'HEAD').output);

/** The version that a site has now, built again from its commit, in a folder of its own. */
export interface LiveBuild {
  readonly base: string;
  readonly remove: () => void;
}

export async function buildLiveVersion(targets: Targets, site: LiveSite): Promise<LiveBuild> {
  const commit = await liveCommit(targets);
  if (!git('cat-file', '-e', commit).ok && !git('fetch', '--quiet', 'origin', commit).ok) {
    fail(`The live version, ${commit}, is not on GitHub.`);
  }
  const base = mkdtempSync(path.join(tmpdir(), 'pt-'));
  let isThere = true;
  const remove = () => {
    if (!isThere) return;
    isThere = false;
    // Only a copy: git forgets it even when Windows still holds one of its files.
    try {
      rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    } catch (error) {
      console.log(`Left behind: ${base} (${String(error)})`);
    }
    git('worktree', 'prune');
  };
  // Also when a later step fails and ends the command.
  process.once('exit', remove);
  const env = { ...withoutSiteSettings(process.env), SKIP_INSTALL_SIMPLE_GIT_HOOKS: '1' };
  for (const command of [
    `git worktree add --quiet --force --detach "${base}" ${commit}`,
    'pnpm install --frozen-lockfile --prefer-offline',
    `pnpm build:${site}`,
  ]) {
    const { code, output } = await run(
      command,
      env,
      true,
      command.startsWith('git') ? undefined : base,
    );
    if (code !== 0) {
      fail(`Building the live version again failed:\n${output}\nNothing was uploaded.`);
    }
  }
  return { base, remove };
}

/** How long the new scripts are given to reach every server, also those that this computer never meets. */
const SPREAD = 150_000;

/**
 * Two uploads: first the version that is live, with the scripts of the new one beside it, and when those
 * answer everywhere the new version. So no page meets a server without its scripts, see new-files.ts.
 */
export async function publish(targets: Targets, folder: string, live: LiveBuild): Promise<void> {
  const lists = await keepOldFiles(targets, folder);
  const added = orFail(() =>
    (['tool', 'shell'] as const).map((site) => {
      const { origin, folder: at } = targets[site];
      const list = lists[site];
      // A site that has no list yet is published in one step.
      if (list === undefined) return [];
      const [old, next] = [path.join(live.base, at(folder)), at(folder)];
      return addNewFiles({ site, old, next, live: list }).map((name) => ({
        url: `${origin}/${encodeURI(name.replace(/(^|\/)index\.html$/, '$1'))}`,
        built: readFileSync(path.join(next, name)),
      }));
    }),
  );
  const count = added.flat().length;
  if (count > 0) {
    console.log(`\n== First ${String(count)} new files, beside the version that is live`);
    await upload(targets, folder, { base: live.base });
    try {
      await waitUntilServed(added, { atLeast: SPREAD });
    } catch (error) {
      fail(`${String(error)}. The pages are still those of the version before.`);
    }
  }
  live.remove();
  await upload(targets, folder);
}

/** The check after a deployment. Red ends the command with an error, and nothing follows it. */
export async function checkDeployed(site: LiveSite): Promise<void> {
  console.log(`\n== Check ${site} on GitHub`);
  const problem = await checkOnGitHub(site, git('rev-parse', 'HEAD').output, refOnGitHub());
  if (problem === undefined) return;
  fail(
    site === 'staging'
      ? `${problem} The public site must wait.`
      : `${problem} To bring back the version before: pnpm exec wrangler rollback --name pdf-tools-shell, and pdf-tools-tool.`,
  );
}
